"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkStorageLimit = exports.checkUserLimit = exports.checkProjectLimit = exports.requireFeature = exports.verifySubscription = exports.verifyAuth = void 0;
const firebase_admin_1 = require("firebase-admin");
/**
 * Middleware to verify Firebase authentication token
 */
const verifyAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - Missing or invalid authorization header'
            });
        }
        const token = authHeader.split('Bearer ')[1];
        const decodedToken = await (0, firebase_admin_1.auth)().verifyIdToken(token);
        req.user = decodedToken;
        next();
    }
    catch (error) {
        console.error('Auth verification error:', error);
        return res.status(401).json({
            success: false,
            error: 'Unauthorized - Invalid token'
        });
    }
};
exports.verifyAuth = verifyAuth;
/**
 * Middleware to verify subscription status and load subscription data
 */
const verifySubscription = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'Unauthorized - User not authenticated'
            });
        }
        const userId = req.user.uid;
        // Get user subscription status
        const userDoc = await (0, firebase_admin_1.firestore)().collection('users').doc(userId).get();
        if (!userDoc.exists) {
            return res.status(404).json({
                success: false,
                error: 'User profile not found'
            });
        }
        const userData = userDoc.data();
        const subscriptionStatus = userData.subscription_status || 'expired';
        // Get user's active subscription
        const subscriptionsQuery = await (0, firebase_admin_1.firestore)()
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
                await (0, firebase_admin_1.firestore)().collection('users').doc(userId).update({
                    subscription_status: 'expired',
                    updatedAt: firebase_admin_1.firestore.Timestamp.now()
                });
            }
            return res.status(403).json({
                success: false,
                error: 'Subscription expired or inactive'
            });
        }
        // Get plan details
        const planDoc = await (0, firebase_admin_1.firestore)().collection('subscription_plans').doc(subscription.planId).get();
        if (!planDoc.exists) {
            return res.status(500).json({
                success: false,
                error: 'Subscription plan not found'
            });
        }
        const plan = planDoc.data();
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
    }
    catch (error) {
        console.error('Subscription verification error:', error);
        return res.status(500).json({
            success: false,
            error: 'Internal server error during subscription verification'
        });
    }
};
exports.verifySubscription = verifySubscription;
/**
 * Middleware to check if user has access to a specific feature
 */
const requireFeature = (featureName) => {
    return (req, res, next) => {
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
exports.requireFeature = requireFeature;
/**
 * Middleware to check project creation limits
 */
const checkProjectLimit = async (req, res, next) => {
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
        const projectsQuery = await (0, firebase_admin_1.firestore)()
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
    }
    catch (error) {
        console.error('Project limit check error:', error);
        return res.status(500).json({
            success: false,
            error: 'Error checking project limits'
        });
    }
};
exports.checkProjectLimit = checkProjectLimit;
/**
 * Middleware to check user/team member limits
 */
const checkUserLimit = async (req, res, next) => {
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
        const teamMembersQuery = await (0, firebase_admin_1.firestore)()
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
    }
    catch (error) {
        console.error('User limit check error:', error);
        return res.status(500).json({
            success: false,
            error: 'Error checking user limits'
        });
    }
};
exports.checkUserLimit = checkUserLimit;
/**
 * Middleware to check storage limits
 */
const checkStorageLimit = (requiredStorageGB = 0) => {
    return async (req, res, next) => {
        var _a;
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
            const userDoc = await (0, firebase_admin_1.firestore)().collection('users').doc(userId).get();
            const currentStorageUsed = ((_a = userDoc.data()) === null || _a === void 0 ? void 0 : _a.storageUsedGB) || 0;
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
        }
        catch (error) {
            console.error('Storage limit check error:', error);
            return res.status(500).json({
                success: false,
                error: 'Error checking storage limits'
            });
        }
    };
};
exports.checkStorageLimit = checkStorageLimit;
//# sourceMappingURL=subscriptionAuth.js.map