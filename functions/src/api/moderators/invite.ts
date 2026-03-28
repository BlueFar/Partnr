// Secure moderator invitation endpoint
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { Request, Response } from 'express';
import * as crypto from 'crypto';
import {
  rateLimitMiddleware,
  validateAndSanitize,
  securityHeaders,
  SECURITY_CONFIG,
} from '../../middleware/moderatorSecurity';

const db = admin.firestore();

// Validation schema for invitation request
const invitationSchema = {
  projectId: { required: true, type: 'string', maxLength: 100 },
  email: { required: true, type: 'email' },
  createdBy: { required: true, type: 'string', maxLength: 100 },
};

/**
 * Invite moderator endpoint with comprehensive security
 * Addresses SEC-001: Secure invitation system with rate limiting
 */
export const inviteModerator = functions.https.onRequest(async (req: Request, res: Response) => {
  // Apply security middleware
  securityHeaders()(req, res, () => {});
  
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Rate limiting check (5 invitations per 15 minutes)
    await new Promise<void>((resolve, reject) => {
      rateLimitMiddleware(5)(req, res, (error) => {
        if (error || res.headersSent) reject(new Error('Rate limited'));
        else resolve();
      });
    });

    // Input validation and sanitization
    await new Promise<void>((resolve, reject) => {
      validateAndSanitize(invitationSchema)(req, res, (error) => {
        if (error || res.headersSent) reject(new Error('Validation failed'));
        else resolve();
      });
    });

    const { projectId, email, createdBy } = req.body;

    // Verify project exists and user has permission
    const projectDoc = await db.collection('projects').doc(projectId).get();
    if (!projectDoc.exists) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const projectData = projectDoc.data()!;
    if (projectData.userId !== createdBy) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Check if moderator already exists
    const existingModerator = await db
      .collection('project_moderators')
      .where('projectId', '==', projectId)
      .where('email', '==', email)
      .where('isActive', '==', true)
      .get();

    if (!existingModerator.empty) {
      return res.status(409).json({ error: 'Moderator already exists for this project' });
    }

    // Check moderator limit (max 3 per project)
    const existingModerators = await db
      .collection('project_moderators')
      .where('projectId', '==', projectId)
      .where('isActive', '==', true)
      .get();

    if (existingModerators.size >= 3) {
      return res.status(400).json({ error: 'Maximum number of moderators (3) reached' });
    }

    // Check for pending invitations
    const pendingInvitations = await db
      .collection('moderator_invitations')
      .where('projectId', '==', projectId)
      .where('email', '==', email)
      .where('isUsed', '==', false)
      .get();

    // Clean up expired invitations
    const now = new Date();
    const batch = db.batch();
    let hasValidInvitation = false;

    pendingInvitations.docs.forEach(doc => {
      const data = doc.data();
      const expiresAt = data.expiresAt.toDate();
      
      if (expiresAt < now) {
        // Mark expired invitation as used
        batch.update(doc.ref, { isUsed: true, expiredAt: admin.firestore.FieldValue.serverTimestamp() });
      } else {
        hasValidInvitation = true;
      }
    });

    if (hasValidInvitation) {
      return res.status(409).json({ error: 'Pending invitation already exists for this email' });
    }

    await batch.commit();

    // Generate secure invitation token
    const invitationToken = generateSecureInvitationToken();
    const expiresAt = new Date(now.getTime() + (SECURITY_CONFIG.invitationExpiryHours * 60 * 60 * 1000));

    // Create invitation record
    const invitationData = {
      id: crypto.randomUUID(),
      projectId,
      email,
      invitationToken,
      expiresAt: admin.firestore.Timestamp.fromDate(expiresAt),
      isUsed: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      createdBy,
      securityMetadata: {
        clientIP: getClientIP(req),
        userAgent: req.get('User-Agent'),
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
      },
    };

    const invitationRef = await db.collection('moderator_invitations').add(invitationData);

    // Send invitation email (implement email service)
    try {
      await sendInvitationEmail({
        email,
        invitationToken,
        projectId,
        projectName: projectData.name || 'Unknown Project',
        expiresAt,
      });
    } catch (emailError) {
      console.error('Failed to send invitation email:', emailError);
      
      // Clean up invitation if email fails
      await invitationRef.delete();
      
      return res.status(500).json({ 
        error: 'Failed to send invitation email. Please try again.' 
      });
    }

    // Log the invitation
    await logModeratorAction({
      projectId,
      moderatorId: 'system',
      moderatorEmail: 'system',
      action: 'moderator_invited',
      actionType: 'settings_updated',
      details: {
        invitedEmail: email,
        invitationId: invitationRef.id,
        expiresAt: expiresAt.toISOString(),
      },
      metadata: {
        clientIP: getClientIP(req),
        userAgent: req.get('User-Agent'),
      },
    });

    res.status(200).json({
      success: true,
      invitationId: invitationRef.id,
      message: 'Invitation sent successfully',
      expiresAt: expiresAt.toISOString(),
    });

  } catch (error) {
    console.error('Error inviting moderator:', error);
    
    // Log security event for failed invitations
    await logSecurityEvent({
      type: 'invitation_error',
      ip: getClientIP(req),
      userAgent: req.get('User-Agent'),
      error: error instanceof Error ? error.message : 'Unknown error',
      projectId: req.body?.projectId,
    });

    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper functions

function generateSecureInvitationToken(): string {
  // Generate cryptographically secure token
  const randomBytes = crypto.randomBytes(32);
  const timestamp = Date.now().toString(36);
  return `inv_${randomBytes.toString('hex')}_${timestamp}`;
}

function getClientIP(req: Request): string {
  return (
    req.get('X-Forwarded-For')?.split(',')[0] ||
    req.get('X-Real-IP') ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    '127.0.0.1'
  );
}

async function sendInvitationEmail(params: {
  email: string;
  invitationToken: string;
  projectId: string;
  projectName: string;
  expiresAt: Date;
}): Promise<void> {
  // In production, implement with your email service (SendGrid, etc.)
  const setupUrl = `${process.env.FRONTEND_URL}/moderator-setup?token=${params.invitationToken}`;
  
  console.log(`
    EMAIL INVITATION:
    To: ${params.email}
    Subject: Moderator Invitation for ${params.projectName}
    
    You've been invited to be a moderator for ${params.projectName}.
    
    Complete your setup: ${setupUrl}
    
    This invitation expires on ${params.expiresAt.toLocaleString()}.
    
    For security, this link can only be used once and expires in 24 hours.
  `);

  // TODO: Replace with actual email service implementation
  // await emailService.send({
  //   to: params.email,
  //   template: 'moderator-invitation',
  //   data: {
  //     setupUrl,
  //     projectName: params.projectName,
  //     expiresAt: params.expiresAt,
  //   },
  // });
}

async function logModeratorAction(params: {
  projectId: string;
  moderatorId: string;
  moderatorEmail: string;
  action: string;
  actionType: string;
  details: any;
  metadata?: any;
}): Promise<void> {
  try {
    await db.collection('moderator_logs').add({
      ...params,
      id: crypto.randomUUID(),
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error('Failed to log moderator action:', error);
  }
}

async function logSecurityEvent(event: Record<string, any>): Promise<void> {
  try {
    await db.collection('security_events').add({
      ...event,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error('Failed to log security event:', error);
  }
}