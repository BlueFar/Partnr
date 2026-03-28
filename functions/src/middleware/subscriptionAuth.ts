import { Request, Response, NextFunction } from 'express';
import { auth, firestore } from 'firebase-admin';

export interface AuthenticatedRequest extends Request {
  user?: auth.DecodedIdToken;
  subscription?: {
    status: string;
    planId: string;
    features: string[];
    limits: {
      maxUsers: number;
      maxProjects: number;
      storageLimit: number;
    };
  };
}

/**
 * Middleware to verify Firebase authentication token
 */
export const verifyAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized - Missing or invalid authorization header'
      });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth().verifyIdToken(token);
    req.user = decodedToken;
    
    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    return res.status(401).json({
      success: false,
      error: 'Unauthorized - Invalid token'
    });
  }
};

/**
 * Middleware to verify subscription status and load subscription data
 */
export const verifySubscription = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized - User not authenticated'
      });
    }

    const userId = req.user.uid;
    
    // Get user subscription status
    const userDoc = await firestore().collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'User profile not found'
      });
    }

    const userData = userDoc.data()!;
    const subscriptionStatus = userData.subscription_status || 'expired';

    // Get user's active subscription
    const subscriptionsQuery = await firestore()
      .collection('user_subscriptions')
      .where('userId', '==', userId)
      .limit(1)
      .get();

    if (subscriptionsQuery.empty) {
      // No subscription found - check if user has default trial access
      if (subscriptionStatus === 'trial') {
        req.subscription = {
          status: 'trial',
          planId: 'free_trial',
          features: ['basic_features'],
          limits: {
            maxUsers: 5,
            maxProjects: 10,
            storageLimit: 10
          }
        };
        return next();
      }

      return res.status(403).json({
        success: false,
        error: 'No active subscription found'
      });
    }

    const subscriptionDoc = subscriptionsQuery.docs[0];
    const subscription = subscriptionDoc.data();

    // Validate subscription is active
    const now = new Date();
    let isActive = false;

    switch (subscription.status) {
      case 'active':
        isActive = subscription.currentPeriodEnd.toDate() > now;
        break;
      case 'trial':
        isActive = subscription.trialEnd ? subscription.trialEnd.toDate() > now : false;
        break;
      default:
        isActive = false;
    }

    if (!isActive) {
      // Update user subscription status to expired if needed
      if (subscriptionStatus !== 'expired') {
        await firestore().collection('users').doc(userId).update({
          subscription_status: 'expired',
          updatedAt: firestore.Timestamp.now()
        });
      }

      return res.status(403).json({
        success: false,
        error: 'Subscription expired or inactive'
      });
    }

    // Get plan details
    const planDoc = await firestore().collection('subscription_plans').doc(subscription.planId).get();
    if (!planDoc.exists) {
      return res.status(500).json({
        success: false,
        error: 'Subscription plan not found'
      });
    }

    const plan = planDoc.data()!;

    req.subscription = {
      status: subscription.status,
      planId: subscription.planId,
      features: plan.features || [],
      limits: {
        maxUsers: plan.maxUsers || 1,
        maxProjects: plan.maxProjects || 1,
        storageLimit: plan.storageLimit || 1
      }
    };

    next();
  } catch (error) {
    console.error('Subscription verification error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during subscription verification'
    });
  }
};

/**
 * Middleware to check if user has access to a specific feature
 */
export const requireFeature = (featureName: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.subscription) {
      return res.status(403).json({
        success: false,
        error: 'Subscription not verified'
      });
    }

    if (!req.subscription.features.includes(featureName)) {
      return res.status(403).json({
        success: false,
        error: `Feature '${featureName}' not available in your current plan`
      });
    }

    next();
  };
};

/**
 * Middleware to check project creation limits
 */
export const checkProjectLimit = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.subscription) {
      return res.status(403).json({
        success: false,
        error: 'Authentication or subscription verification required'
      });
    }

    const userId = req.user.uid;
    const maxProjects = req.subscription.limits.maxProjects;

    // If unlimited projects (-1), allow
    if (maxProjects === -1) {
      return next();
    }

    // Count current projects for user
    const projectsQuery = await firestore()
      .collection('projects')
      .where('ownerId', '==', userId)
      .get();

    if (projectsQuery.size >= maxProjects) {
      return res.status(403).json({
        success: false,
        error: `Project limit reached. Your plan allows ${maxProjects} projects. Upgrade to create more.`,
        currentCount: projectsQuery.size,
        limit: maxProjects
      });
    }

    next();
  } catch (error) {
    console.error('Project limit check error:', error);
    return res.status(500).json({
      success: false,
      error: 'Error checking project limits'
    });
  }
};

/**
 * Middleware to check user/team member limits
 */
export const checkUserLimit = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    if (!req.user || !req.subscription) {
      return res.status(403).json({
        success: false,
        error: 'Authentication or subscription verification required'
      });
    }

    const userId = req.user.uid;
    const maxUsers = req.subscription.limits.maxUsers;

    // If unlimited users (-1), allow
    if (maxUsers === -1) {
      return next();
    }

    // Count current team members
    const teamMembersQuery = await firestore()
      .collection('team_members')
      .where('teamOwnerId', '==', userId)
      .get();

    if (teamMembersQuery.size >= maxUsers) {
      return res.status(403).json({
        success: false,
        error: `User limit reached. Your plan allows ${maxUsers} team members. Upgrade to add more.`,
        currentCount: teamMembersQuery.size,
        limit: maxUsers
      });
    }

    next();
  } catch (error) {
    console.error('User limit check error:', error);
    return res.status(500).json({
      success: false,
      error: 'Error checking user limits'
    });
  }
};

/**
 * Middleware to check storage limits
 */
export const checkStorageLimit = (requiredStorageGB: number = 0) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user || !req.subscription) {
        return res.status(403).json({
          success: false,
          error: 'Authentication or subscription verification required'
        });
      }

      const userId = req.user.uid;
      const maxStorage = req.subscription.limits.storageLimit;

      // Get current storage usage
      const userDoc = await firestore().collection('users').doc(userId).get();
      const currentStorageUsed = userDoc.data()?.storageUsedGB || 0;

      if ((currentStorageUsed + requiredStorageGB) > maxStorage) {
        return res.status(403).json({
          success: false,
          error: `Storage limit exceeded. Your plan allows ${maxStorage}GB. Upgrade for more storage.`,
          currentUsage: currentStorageUsed,
          requiredAdditional: requiredStorageGB,
          limit: maxStorage
        });
      }

      next();
    } catch (error) {
      console.error('Storage limit check error:', error);
      return res.status(500).json({
        success: false,
        error: 'Error checking storage limits'
      });
    }
  };
};