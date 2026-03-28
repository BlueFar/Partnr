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
exports.refreshModeratorToken = exports.authenticateModeratorLogin = void 0;
// Secure moderator authentication endpoint with comprehensive security
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const crypto = __importStar(require("crypto"));
const bcrypt = __importStar(require("bcryptjs"));
const jwt = __importStar(require("jsonwebtoken"));
const moderatorSecurity_1 = require("../../middleware/moderatorSecurity");
const db = admin.firestore();
// Validation schema for login request
const loginSchema = {
    email: { required: true, type: 'email' },
    password: { required: true, type: 'string', maxLength: 128 },
    ipAddress: { required: true, type: 'string', maxLength: 45 },
    userAgent: { required: true, type: 'string', maxLength: 500 },
};
/**
 * Moderator authentication endpoint with comprehensive security controls
 * Addresses SEC-001: Secure authentication with rate limiting and honeypot detection
 */
exports.authenticateModeratorLogin = functions.https.onRequest(async (req, res) => {
    var _a, _b;
    // Apply security middleware
    (0, moderatorSecurity_1.securityHeaders)()(req, res, () => { });
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    try {
        // Apply login attempt middleware (tracks attempts and honeypot detection)
        await new Promise((resolve, reject) => {
            (0, moderatorSecurity_1.loginAttemptMiddleware)()(req, res, (error) => {
                if (error || res.headersSent)
                    reject(new Error('Login blocked'));
                else
                    resolve();
            });
        });
        // Rate limiting check
        await new Promise((resolve, reject) => {
            (0, moderatorSecurity_1.rateLimitMiddleware)(moderatorSecurity_1.SECURITY_CONFIG.maxLoginAttempts)(req, res, (error) => {
                if (error || res.headersSent)
                    reject(new Error('Rate limited'));
                else
                    resolve();
            });
        });
        // Input validation and sanitization
        await new Promise((resolve, reject) => {
            (0, moderatorSecurity_1.validateAndSanitize)(loginSchema)(req, res, (error) => {
                if (error || res.headersSent)
                    reject(new Error('Validation failed'));
                else
                    resolve();
            });
        });
        const { email, password, ipAddress, userAgent } = req.body;
        // Find moderator by email
        const moderatorQuery = await db
            .collection('project_moderators')
            .where('email', '==', email)
            .where('isActive', '==', true)
            .get();
        if (moderatorQuery.empty) {
            // Track failed attempt for non-existent user (prevent user enumeration)
            if (res.locals.trackLoginAttempt) {
                res.locals.trackLoginAttempt(false);
            }
            await logSecurityEvent({
                type: 'login_attempt_invalid_email',
                email,
                ip: ipAddress,
                userAgent,
            });
            // Return generic error to prevent user enumeration
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const moderatorDoc = moderatorQuery.docs[0];
        const moderator = moderatorDoc.data();
        // Check if account is locked
        const now = new Date();
        if ((_a = moderator.loginAttempts) === null || _a === void 0 ? void 0 : _a.lockedUntil) {
            const lockedUntil = moderator.loginAttempts.lockedUntil.toDate();
            if (lockedUntil > now) {
                if (res.locals.trackLoginAttempt) {
                    res.locals.trackLoginAttempt(false);
                }
                await logSecurityEvent({
                    type: 'login_attempt_locked_account',
                    email,
                    ip: ipAddress,
                    userAgent,
                    lockedUntil: lockedUntil.toISOString(),
                });
                return res.status(423).json({
                    error: `Account is locked until ${lockedUntil.toLocaleTimeString()}. Please contact administrator.`
                });
            }
        }
        // Verify password
        const passwordValid = await bcrypt.compare(password, moderator.passwordHash);
        if (!passwordValid) {
            // Track failed attempt
            if (res.locals.trackLoginAttempt) {
                res.locals.trackLoginAttempt(false);
            }
            // Update login attempt counter
            const attemptCount = (((_b = moderator.loginAttempts) === null || _b === void 0 ? void 0 : _b.count) || 0) + 1;
            const shouldLock = attemptCount >= moderatorSecurity_1.SECURITY_CONFIG.maxLoginAttempts;
            const updateData = {
                'loginAttempts.count': attemptCount,
                'loginAttempts.lastAttempt': admin.firestore.FieldValue.serverTimestamp(),
            };
            if (shouldLock) {
                const lockUntil = new Date(now.getTime() + (moderatorSecurity_1.SECURITY_CONFIG.lockoutDuration * 60 * 1000));
                updateData['loginAttempts.lockedUntil'] = admin.firestore.Timestamp.fromDate(lockUntil);
                updateData['loginAttempts.count'] = 0; // Reset counter after lock
            }
            await moderatorDoc.ref.update(updateData);
            await logSecurityEvent({
                type: 'login_attempt_invalid_password',
                email,
                ip: ipAddress,
                userAgent,
                attemptCount,
                accountLocked: shouldLock,
            });
            if (shouldLock) {
                return res.status(423).json({
                    error: `Too many failed attempts. Account locked for ${moderatorSecurity_1.SECURITY_CONFIG.lockoutDuration} minutes.`
                });
            }
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        // Successful authentication
        // Track successful attempt
        if (res.locals.trackLoginAttempt) {
            res.locals.trackLoginAttempt(true);
        }
        // Reset login attempt counter on successful login
        await moderatorDoc.ref.update({
            'loginAttempts.count': 0,
            'loginAttempts.lockedUntil': admin.firestore.FieldValue.delete(),
            'loginAttempts.lastSuccessfulLogin': admin.firestore.FieldValue.serverTimestamp(),
            lastLoginAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        // Generate JWT token with short expiration
        const tokenPayload = {
            sub: moderator.id,
            email: moderator.email,
            userType: 'moderator',
            projectId: moderator.projectId,
            permissions: moderator.permissions,
            displayName: moderator.displayName,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + (moderatorSecurity_1.SECURITY_CONFIG.jwtExpiryMinutes * 60),
        };
        const jwtSecret = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
        const token = jwt.sign(tokenPayload, jwtSecret, { algorithm: 'HS256' });
        // Log successful login
        await logModeratorAction({
            projectId: moderator.projectId,
            moderatorId: moderator.id,
            moderatorEmail: moderator.email,
            action: 'moderator_login',
            actionType: 'account_modified',
            details: {
                loginIP: ipAddress,
                loginUserAgent: userAgent,
                sessionExpiry: new Date(tokenPayload.exp * 1000).toISOString(),
            },
        });
        // Return authentication response
        res.status(200).json({
            success: true,
            token,
            expiresAt: new Date(tokenPayload.exp * 1000).toISOString(),
            moderator: {
                id: moderator.id,
                email: moderator.email,
                displayName: moderator.displayName,
                userType: 'moderator',
                projectId: moderator.projectId,
                permissions: moderator.permissions,
                lastLoginAt: new Date().toISOString(),
            },
        });
    }
    catch (error) {
        console.error('Error authenticating moderator:', error);
        // Track failed attempt if possible
        if (res.locals.trackLoginAttempt) {
            res.locals.trackLoginAttempt(false);
        }
        await logSecurityEvent({
            type: 'authentication_error',
            ip: getClientIP(req),
            userAgent: req.get('User-Agent'),
            error: error instanceof Error ? error.message : 'Unknown error',
        });
        res.status(500).json({ error: 'Authentication failed. Please try again.' });
    }
});
/**
 * Token refresh endpoint for extending sessions
 * Addresses SEC-001: JWT token management with secure refresh
 */
exports.refreshModeratorToken = functions.https.onRequest(async (req, res) => {
    var _a;
    (0, moderatorSecurity_1.securityHeaders)()(req, res, () => { });
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    try {
        const authHeader = req.get('Authorization');
        if (!(authHeader === null || authHeader === void 0 ? void 0 : authHeader.startsWith('Bearer '))) {
            return res.status(401).json({ error: 'Missing or invalid authorization header' });
        }
        const token = authHeader.substring(7);
        const jwtSecret = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
        // Verify existing token (allow expired tokens for refresh)
        let decoded;
        try {
            decoded = jwt.verify(token, jwtSecret, { ignoreExpiration: true });
        }
        catch (error) {
            return res.status(401).json({ error: 'Invalid token' });
        }
        // Check if token is too old to refresh (max 1 hour old)
        const tokenAge = Math.floor(Date.now() / 1000) - decoded.iat;
        if (tokenAge > 3600) { // 1 hour
            return res.status(401).json({ error: 'Token too old to refresh' });
        }
        // Verify moderator still exists and is active
        const moderatorDoc = await db.collection('project_moderators').doc(decoded.sub).get();
        if (!moderatorDoc.exists || !((_a = moderatorDoc.data()) === null || _a === void 0 ? void 0 : _a.isActive)) {
            return res.status(401).json({ error: 'Moderator account not found or inactive' });
        }
        const moderator = moderatorDoc.data();
        // Generate new token
        const newTokenPayload = {
            sub: moderator.id,
            email: moderator.email,
            userType: 'moderator',
            projectId: moderator.projectId,
            permissions: moderator.permissions,
            displayName: moderator.displayName,
            iat: Math.floor(Date.now() / 1000),
            exp: Math.floor(Date.now() / 1000) + (moderatorSecurity_1.SECURITY_CONFIG.jwtExpiryMinutes * 60),
        };
        const newToken = jwt.sign(newTokenPayload, jwtSecret, { algorithm: 'HS256' });
        // Log token refresh
        await logModeratorAction({
            projectId: moderator.projectId,
            moderatorId: moderator.id,
            moderatorEmail: moderator.email,
            action: 'token_refreshed',
            actionType: 'account_modified',
            details: {
                oldTokenExp: new Date(decoded.exp * 1000).toISOString(),
                newTokenExp: new Date(newTokenPayload.exp * 1000).toISOString(),
            },
        });
        res.status(200).json({
            success: true,
            token: newToken,
            expiresAt: new Date(newTokenPayload.exp * 1000).toISOString(),
        });
    }
    catch (error) {
        console.error('Error refreshing token:', error);
        res.status(500).json({ error: 'Failed to refresh token' });
    }
});
// Helper functions
function getClientIP(req) {
    var _a;
    return (((_a = req.get('X-Forwarded-For')) === null || _a === void 0 ? void 0 : _a.split(',')[0]) ||
        req.get('X-Real-IP') ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        '127.0.0.1');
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
//# sourceMappingURL=auth.js.map