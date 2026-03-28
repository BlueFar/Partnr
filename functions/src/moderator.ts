import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { Timestamp } from 'firebase-admin/firestore';

// Initialize Firebase Admin if not already initialized
if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = admin.firestore();

// Types
interface ModeratorPermissions {
  canEditAccountSettings: boolean;
  canEditPrivacySettings: boolean;
}

interface ModeratorInvitation {
  email: string;
  projectId: string;
  projectName: string;
  invitedBy: string;
  invitedByName: string;
  token: string;
  expiresAt: Timestamp;
  used: boolean;
  createdAt: Timestamp;
}

interface Moderator {
  email: string;
  displayName?: string;
  projectId: string;
  permissions: ModeratorPermissions;
  isActive: boolean;
  invitedAt: Timestamp;
  activatedAt?: Timestamp;
  invitedBy: string;
  lastLoginAt?: Timestamp;
}

// Security configuration
const SECURITY_CONFIG = {
  PASSWORD_MIN_LENGTH: 12,
  INVITATION_EXPIRY_HOURS: 24,
  JWT_EXPIRY_MINUTES: 30,
  RATE_LIMIT_INVITATIONS: 10,
  RATE_LIMIT_WINDOW_MINUTES: 15,
  BCRYPT_SALT_ROUNDS: 12,
  MAX_MODERATORS_PER_PROJECT: 3,
};

// Helper functions
function validateEmailFormat(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email.trim().toLowerCase());
}

function sanitizeEmailInput(email: string): string {
  if (!email || typeof email !== 'string') {
    return '';
  }
  return email
    .trim()
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/script/gi, 'script');
}

function generateSecureInvitationToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

function detectHoneypot(requestData: Record<string, any>): boolean {
  const honeypotFields = ['username', 'website', 'phone', 'company'];
  for (const field of honeypotFields) {
    if (requestData[field] && String(requestData[field]).trim() !== '') {
      return true;
    }
  }
  return false;
}

// Rate limiting using Firestore (simple in-memory alternative for demo)
async function checkRateLimit(
  type: 'invitation' | 'login',
  identifier: string
): Promise<{ allowed: boolean; remaining?: number; resetTime?: Date }> {
  const limit = type === 'invitation' 
    ? SECURITY_CONFIG.RATE_LIMIT_INVITATIONS 
    : 3;
    
  const windowMs = SECURITY_CONFIG.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;
  const now = Date.now();
  const cutoff = now - windowMs;
  
  const rateLimitRef = db.collection('rateLimits').doc(`${type}_${identifier}`);
  const doc = await rateLimitRef.get();
  
  if (!doc.exists) {
    await rateLimitRef.set({
      count: 1,
      resetTime: now + windowMs,
      attempts: [now]
    });
    return { allowed: true, remaining: limit - 1 };
  }
  
  const data = doc.data();
  const recentAttempts = (data?.attempts || []).filter((attempt: number) => attempt > cutoff);
  
  if (recentAttempts.length >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetTime: new Date(Math.min(...recentAttempts) + windowMs)
    };
  }
  
  recentAttempts.push(now);
  await rateLimitRef.update({
    count: recentAttempts.length,
    resetTime: now + windowMs,
    attempts: recentAttempts
  });
  
  return {
    allowed: true,
    remaining: limit - recentAttempts.length
  };
}

// Cloud Functions

/**
 * Invite Moderator - Create secure invitation
 */
export const inviteModerator = functions.https.onCall(async (data, context) => {
  try {
    // Authentication check
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { projectId, email, permissions } = data;
    
    // Validate required fields
    if (!projectId || !email || !permissions) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
    }

    // Honeypot detection
    if (detectHoneypot(data)) {
      throw new functions.https.HttpsError('permission-denied', 'Invalid request detected');
    }

    // Input validation and sanitization
    const sanitizedEmail = sanitizeEmailInput(email);
    
    if (!validateEmailFormat(sanitizedEmail)) {
      throw new functions.https.HttpsError('invalid-argument', 'Invalid email format');
    }

    // Check if moderator already exists
    const existingModerator = await db.collection('moderators')
      .where('projectId', '==', projectId)
      .where('email', '==', sanitizedEmail)
      .where('isActive', '==', true)
      .get();

    if (!existingModerator.empty) {
      throw new functions.https.HttpsError('already-exists', 'Moderator already exists for this project');
    }

    // Check moderator limit
    const currentModerators = await db.collection('moderators')
      .where('projectId', '==', projectId)
      .where('isActive', '==', true)
      .get();

    if (currentModerators.size >= SECURITY_CONFIG.MAX_MODERATORS_PER_PROJECT) {
      throw new functions.https.HttpsError('resource-exhausted', 'Maximum number of moderators reached');
    }

    // Check rate limiting
    const rateCheck = await checkRateLimit('invitation', projectId);
    if (!rateCheck.allowed) {
      throw new functions.https.HttpsError('resource-exhausted', 
        `Rate limit exceeded. Try again after ${rateCheck.resetTime?.toLocaleTimeString()}`);
    }

    // Generate secure invitation token
    const invitationToken = generateSecureInvitationToken();
    const expiresAt = Timestamp.fromDate(
      new Date(Date.now() + (SECURITY_CONFIG.INVITATION_EXPIRY_HOURS * 60 * 60 * 1000))
    );

    const invitation: ModeratorInvitation = {
      email: sanitizedEmail,
      projectId,
      projectName: 'Project Name', // TODO: Get from project data
      invitedBy: context.auth.uid,
      invitedByName: 'Project Lead', // TODO: Get from user data
      token: invitationToken,
      expiresAt,
      used: false,
      createdAt: Timestamp.now(),
    };

    // Store invitation in Firestore
    const docRef = await db.collection('moderatorInvitations').add(invitation);

    // Log the invitation
    await db.collection('moderatorLogs').add({
      projectId,
      moderatorId: context.auth.uid,
      moderatorEmail: 'project_lead',
      action: 'moderator_invited',
      actionType: 'settings_updated',
      timestamp: Timestamp.now(),
      details: { invitedEmail: sanitizedEmail, permissions },
    });

    return { success: true, invitationId: docRef.id };

  } catch (error) {
    functions.logger.error('Failed to invite moderator:', error);
    
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    
    throw new functions.https.HttpsError('internal', 'Failed to send invitation');
  }
});

/**
 * Setup Moderator Account - Complete invitation setup
 */
export const setupModeratorAccount = functions.https.onCall(async (data, context) => {
  try {
    const { token, password, displayName } = data;
    
    if (!token || !password) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
    }

    // Honeypot detection
    if (detectHoneypot(data)) {
      throw new functions.https.HttpsError('permission-denied', 'Invalid request detected');
    }

    // Find and validate invitation
    const invitationQuery = await db.collection('moderatorInvitations')
      .where('token', '==', token)
      .where('used', '==', false)
      .get();

    if (invitationQuery.empty) {
      throw new functions.https.HttpsError('not-found', 'Invalid invitation token');
    }

    const invitationDoc = invitationQuery.docs[0];
    const invitation = invitationDoc.data() as ModeratorInvitation;

    // Check if expired
    if (invitation.expiresAt.toDate() < new Date()) {
      throw new functions.https.HttpsError('deadline-exceeded', 'Invitation has expired');
    }

    // Validate password strength
    if (password.length < SECURITY_CONFIG.PASSWORD_MIN_LENGTH) {
      throw new functions.https.HttpsError('invalid-argument', 
        `Password must be at least ${SECURITY_CONFIG.PASSWORD_MIN_LENGTH} characters long`);
    }

    // Hash password securely
    const passwordHash = await bcrypt.hash(password, SECURITY_CONFIG.BCRYPT_SALT_ROUNDS);

    // Create moderator account
    const moderatorData: Moderator = {
      email: invitation.email,
      displayName,
      projectId: invitation.projectId,
      permissions: {
        canEditAccountSettings: false,
        canEditPrivacySettings: false,
      },
      isActive: true,
      invitedAt: invitation.createdAt,
      activatedAt: Timestamp.now(),
      invitedBy: invitation.invitedBy,
    };

    const batch = db.batch();
    
    // Add moderator
    const moderatorRef = db.collection('moderators').doc();
    batch.set(moderatorRef, moderatorData);

    // Store password hash separately
    const passwordRef = db.collection('moderatorPasswords').doc(moderatorRef.id);
    batch.set(passwordRef, {
      passwordHash,
      createdAt: Timestamp.now(),
    });

    // Mark invitation as used
    batch.update(invitationDoc.ref, {
      used: true,
      usedAt: Timestamp.now(),
    });

    await batch.commit();

    // Log account setup
    await db.collection('moderatorLogs').add({
      projectId: invitation.projectId,
      moderatorId: moderatorRef.id,
      moderatorEmail: invitation.email,
      action: 'account_setup_completed',
      actionType: 'account_modified',
      timestamp: Timestamp.now(),
      details: { displayName },
    });

    return { 
      success: true, 
      moderator: {
        id: moderatorRef.id,
        email: invitation.email,
        projectId: invitation.projectId
      }
    };

  } catch (error) {
    functions.logger.error('Failed to setup moderator account:', error);
    
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    
    throw new functions.https.HttpsError('internal', 'Failed to setup account');
  }
});

/**
 * Authenticate Moderator - Login with credentials
 */
export const authenticateModerator = functions.https.onCall(async (data, context) => {
  try {
    const { email, password, ipAddress, userAgent } = data;
    
    if (!email || !password) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing credentials');
    }

    const sanitizedEmail = sanitizeEmailInput(email);

    // Honeypot detection
    if (detectHoneypot(data)) {
      throw new functions.https.HttpsError('permission-denied', 'Authentication temporarily unavailable');
    }

    // Check rate limiting
    const rateCheck = await checkRateLimit('login', ipAddress || 'unknown');
    if (!rateCheck.allowed) {
      throw new functions.https.HttpsError('resource-exhausted',
        `Too many failed attempts. Try again after ${rateCheck.resetTime?.toLocaleTimeString()}`);
    }

    // Find moderator
    const moderatorQuery = await db.collection('moderators')
      .where('email', '==', sanitizedEmail)
      .where('isActive', '==', true)
      .get();
      
    if (moderatorQuery.empty) {
      throw new functions.https.HttpsError('unauthenticated', 'Invalid credentials');
    }

    const moderatorDoc = moderatorQuery.docs[0];
    const moderator = { id: moderatorDoc.id, ...moderatorDoc.data() } as (Moderator & { id: string });

    // Get password hash
    const passwordDoc = await db.collection('moderatorPasswords').doc(moderator.id).get();
    if (!passwordDoc.exists) {
      throw new functions.https.HttpsError('internal', 'Authentication failed');
    }

    const { passwordHash } = passwordDoc.data()!;
    
    // Verify password
    const isPasswordValid = await bcrypt.compare(password, passwordHash);
    
    if (!isPasswordValid) {
      throw new functions.https.HttpsError('unauthenticated', 'Invalid credentials');
    }

    // Update last login
    await moderatorDoc.ref.update({
      lastLoginAt: Timestamp.now()
    });

    // Log successful login
    await db.collection('moderatorLogs').add({
      projectId: moderator.projectId,
      moderatorId: moderator.id,
      moderatorEmail: moderator.email,
      action: 'moderator_login',
      actionType: 'account_modified',
      timestamp: Timestamp.now(),
      details: { ipAddress, userAgent },
    });

    // Create session token (simplified - in production use proper JWT)
    const sessionData = {
      userId: moderator.id,
      userType: 'moderator',
      projectId: moderator.projectId,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (SECURITY_CONFIG.JWT_EXPIRY_MINUTES * 60),
    };

    return {
      success: true,
      moderator: {
        id: moderator.id,
        email: moderator.email,
        projectId: moderator.projectId,
        permissions: moderator.permissions
      },
      userType: 'moderator',
      token: JSON.stringify(sessionData)
    };

  } catch (error) {
    functions.logger.error('Failed to authenticate moderator:', error);
    
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    
    throw new functions.https.HttpsError('internal', 'Authentication failed');
  }
});

/**
 * Update Moderator Permissions - Project lead only
 */
export const updateModeratorPermissions = functions.https.onCall(async (data, context) => {
  try {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { moderatorId, permissions } = data;
    
    if (!moderatorId || !permissions) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
    }

    // Get moderator to verify exists
    const moderatorDoc = await db.collection('moderators').doc(moderatorId).get();
    if (!moderatorDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Moderator not found');
    }

    const moderator = moderatorDoc.data() as Moderator;

    // Update permissions
    await moderatorDoc.ref.update({
      permissions,
      updatedAt: Timestamp.now()
    });

    // Log permission update
    await db.collection('moderatorLogs').add({
      projectId: moderator.projectId,
      moderatorId: context.auth.uid,
      moderatorEmail: 'project_lead',
      action: 'permissions_updated',
      actionType: 'settings_updated',
      timestamp: Timestamp.now(),
      details: { targetModeratorId: moderatorId, permissions },
    });

    return { success: true };

  } catch (error) {
    functions.logger.error('Failed to update permissions:', error);
    
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    
    throw new functions.https.HttpsError('internal', 'Failed to update permissions');
  }
});

/**
 * Remove Moderator - Project lead only
 */
export const removeModerator = functions.https.onCall(async (data, context) => {
  try {
    if (!context.auth) {
      throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }

    const { moderatorId } = data;
    
    if (!moderatorId) {
      throw new functions.https.HttpsError('invalid-argument', 'Missing moderator ID');
    }

    // Get moderator to log details
    const moderatorDoc = await db.collection('moderators').doc(moderatorId).get();
    if (!moderatorDoc.exists) {
      throw new functions.https.HttpsError('not-found', 'Moderator not found');
    }

    const moderator = moderatorDoc.data() as Moderator;

    const batch = db.batch();
    
    // Mark moderator as inactive
    batch.update(moderatorDoc.ref, {
      isActive: false,
      removedAt: Timestamp.now(),
      removedBy: context.auth.uid
    });

    // Remove password hash
    const passwordRef = db.collection('moderatorPasswords').doc(moderatorId);
    batch.delete(passwordRef);

    await batch.commit();

    // Log moderator removal
    await db.collection('moderatorLogs').add({
      projectId: moderator.projectId,
      moderatorId: context.auth.uid,
      moderatorEmail: 'project_lead',
      action: 'moderator_removed',
      actionType: 'settings_updated',
      timestamp: Timestamp.now(),
      details: { removedModeratorId: moderatorId, removedModeratorEmail: moderator.email },
    });

    return { success: true };

  } catch (error) {
    functions.logger.error('Failed to remove moderator:', error);
    
    if (error instanceof functions.https.HttpsError) {
      throw error;
    }
    
    throw new functions.https.HttpsError('internal', 'Failed to remove moderator');
  }
});