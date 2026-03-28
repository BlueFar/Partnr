"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupModeratorAccount = void 0;
// Secure moderator account setup endpoint
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const crypto = __importStar(require("crypto"));
const bcrypt = __importStar(require("bcryptjs"));
const moderatorSecurity_1 = require("../../middleware/moderatorSecurity");
const db = admin.firestore();
// Validation schema for setup request
const setupSchema = {
    invitationToken: { required: true, type: 'string', maxLength: 200 },
    password: { required: true, type: 'string', minLength: 12, maxLength: 128 },
    displayName: { required: true, type: 'string', maxLength: 50 },
};
/**
 * Setup moderator account endpoint with comprehensive security
 * Addresses SEC-001: Secure password setup with validation
 */
exports.setupModeratorAccount = functions.https.onRequest(async (req, res) => {
    // Apply security middleware
    (0, moderatorSecurity_1.securityHeaders)()(req, res, () => { });
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    try {
        // Rate limiting check (3 setup attempts per 15 minutes per IP)
        await new Promise((resolve, reject) => {
            (0, moderatorSecurity_1.rateLimitMiddleware)(3)(req, res, (error) => {
                if (error || res.headersSent)
                    reject(new Error('Rate limited'));
                else
                    resolve();
            });
        });
        // Input validation and sanitization
        await new Promise((resolve, reject) => {
            (0, moderatorSecurity_1.validateAndSanitize)(setupSchema)(req, res, (error) => {
                if (error || res.headersSent)
                    reject(new Error('Validation failed'));
                else
                    resolve();
            });
        });
        const { invitationToken, password, displayName } = req.body;
        // Validate password strength server-side
        const passwordValidation = validatePasswordStrength(password);
        if (!passwordValidation.isValid) {
            return res.status(400).json({
                error: 'Password does not meet security requirements',
                details: passwordValidation.errors,
            });
        }
        // Find and validate invitation
        const invitationQuery = await db
            .collection('moderator_invitations')
            .where('invitationToken', '==', invitationToken)
            .where('isUsed', '==', false)
            .get();
        if (invitationQuery.empty) {
            await logSecurityEvent({
                type: 'invalid_invitation_token',
                ip: getClientIP(req),
                userAgent: req.get('User-Agent'),
                token: invitationToken,
            });
            return res.status(400).json({ error: 'Invalid or expired invitation token' });
        }
        const invitationDoc = invitationQuery.docs[0];
        const invitation = invitationDoc.data();
        // Check if invitation is expired
        const now = new Date();
        const expiresAt = invitation.expiresAt.toDate();
        if (expiresAt < now) {
            // Mark as expired
            await invitationDoc.ref.update({
                isUsed: true,
                expiredAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            return res.status(400).json({ error: 'Invitation has expired' });
        }
        // Check if moderator already exists (prevent duplicate accounts)
        const existingModerator = await db
            .collection('project_moderators')
            .where('projectId', '==', invitation.projectId)
            .where('email', '==', invitation.email)
            .get();
        if (!existingModerator.empty) {
            // Mark invitation as used
            await invitationDoc.ref.update({
                isUsed: true,
                usedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
            return res.status(409).json({ error: 'Moderator account already exists' });
        }
        // Hash password securely
        const passwordHash = await bcrypt.hash(password, 12); // High cost factor
        // Create moderator account with transaction for consistency
        const moderatorId = crypto.randomUUID();
        await db.runTransaction(async (transaction) => {
            // Create moderator record
            const moderatorRef = db.collection('project_moderators').doc(moderatorId);
            transaction.set(moderatorRef, {
                id: moderatorId,
                projectId: invitation.projectId,
                email: invitation.email,
                displayName: sanitizeDisplayName(displayName),
                userType: 'moderator',
                passwordHash,
                permissions: {
                    canEditAccountSettings: false,
                    canEditPrivacySettings: false,
                },
                invitedAt: invitation.createdAt,
                activatedAt: admin.firestore.FieldValue.serverTimestamp(),
                isActive: true,
                securityMetadata: {
                    setupIP: getClientIP(req),
                    setupUserAgent: req.get('User-Agent'),
                    setupTimestamp: admin.firestore.FieldValue.serverTimestamp(),
                },
                loginAttempts: {
                    count: 0,
                    lastAttempt: null,
                    lockedUntil: null,
                },
            });
            // Mark invitation as used
            transaction.update(invitationDoc.ref, {
                isUsed: true,
                usedAt: admin.firestore.FieldValue.serverTimestamp(),
                moderatorId,
            });
            // Update project's moderators list
            const projectRef = db.collection('projects').doc(invitation.projectId);
            transaction.update(projectRef, {
                [`moderators.${moderatorId}`]: {
                    moderatorId,
                    email: invitation.email,
                    displayName: sanitizeDisplayName(displayName),
                    addedAt: admin.firestore.FieldValue.serverTimestamp(),
                    permissions: {
                        account: false,
                        privacy: false,
                    },
                },
            });
        });
        // Log the successful setup
        await logModeratorAction({
            projectId: invitation.projectId,
            moderatorId,
            moderatorEmail: invitation.email,
            action: 'account_setup_completed',
            actionType: 'account_modified',
            details: {
                displayName: sanitizeDisplayName(displayName),
                invitationId: invitationDoc.id,
            },
            metadata: {
                setupIP: getClientIP(req),
                setupUserAgent: req.get('User-Agent'),
            },
        });
        // Generate welcome notification (optional)
        await sendWelcomeNotification({
            email: invitation.email,
            displayName: sanitizeDisplayName(displayName),
            projectId: invitation.projectId,
        });
        res.status(200).json({
            success: true,
            moderatorId,
            message: 'Account setup completed successfully',
            loginUrl: `${process.env.FRONTEND_URL}/login`,
        });
    }
    catch (error) {
        console.error('Error setting up moderator account:', error);
        await logSecurityEvent({
            type: 'setup_error',
            ip: getClientIP(req),
            userAgent: req.get('User-Agent'),
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        res.status(500).json({ error: 'Failed to setup account. Please try again.' });
    }
});
// Helper functions
function validatePasswordStrength(password) {
    const errors = [];
    if (password.length < 12) {
        errors.push('Password must be at least 12 characters long');
    }
    if (!/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter');
    }
    if (!/[a-z]/.test(password)) {
        errors.push('Password must contain at least one lowercase letter');
    }
    if (!/\d/.test(password)) {
        errors.push('Password must contain at least one number');
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        errors.push('Password must contain at least one special character');
    }
    // Check for common weak passwords
    const commonWeakPasswords = [
        'password123!', 'Password123!', '123456789012',
        'qwertyuiop12', 'adminadmin12', 'Welcome123!',
    ];
    if (commonWeakPasswords.some(weak => password.toLowerCase().includes(weak.toLowerCase()))) {
        errors.push('Password is too common. Please choose a more unique password');
    }
    return {
        isValid: errors.length === 0,
        errors,
    };
}
function sanitizeDisplayName(displayName) {
    return displayName
        .trim()
        .replace(/[<>\"'&]/g, '') // Remove potentially dangerous characters
        .substring(0, 50); // Limit length
}
function getClientIP(req) {
    var _a;
    return (((_a = req.get('X-Forwarded-For')) === null || _a === void 0 ? void 0 : _a.split(',')[0]) ||
        req.get('X-Real-IP') ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        '127.0.0.1');
}
async function sendWelcomeNotification(params) {
    // In production, implement with your email/notification service
    console.log(`
    WELCOME NOTIFICATION:
    To: ${params.email}
    Subject: Welcome as a Moderator
    
    Hello ${params.displayName},
    
    Your moderator account has been successfully created!
    
    You can now log in at: ${process.env.FRONTEND_URL}/login
    
    Security reminders:
    - Your sessions expire after 30 minutes for security
    - All your actions are logged and auditable
    - Contact your project administrator for any permission questions
  `);
}
async function logModeratorAction(params) {
    try {
        await db.collection('moderator_logs').add(Object.assign(Object.assign({}, params), { id: crypto.randomUUID(), timestamp: admin.firestore.FieldValue.serverTimestamp() }));
    }
    catch (error) {
        console.error('Failed to log moderator action:', error);
    }
}
async function logSecurityEvent(event) {
    try {
        await db.collection('security_events').add(Object.assign(Object.assign({}, event), { timestamp: admin.firestore.FieldValue.serverTimestamp() }));
    }
    catch (error) {
        console.error('Failed to log security event:', error);
    }
}
//# sourceMappingURL=setup.js.map