"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimitMonitoring = exports.subscriptionRateLimits = exports.RateLimiter = void 0;
const firebase_admin_1 = require("firebase-admin");
class RateLimiter {
    /**
     * Create rate limiting middleware
     */
    static createRateLimit(config) {
        return async (req, res, next) => {
            try {
                const key = config.keyGenerator ? config.keyGenerator(req) : this.getDefaultKey(req);
                const now = Date.now();
                const resetTime = now + config.windowMs;
                // Get existing rate limit data
                const rateLimitRef = (0, firebase_admin_1.firestore)().collection(this.RATE_LIMIT_COLLECTION).doc(key);
                const rateLimitDoc = await rateLimitRef.get();
                let rateLimitData;
                if (!rateLimitDoc.exists || now > rateLimitDoc.data().resetTime) {
                    // Create new window
                    rateLimitData = {
                        count: 1,
                        resetTime,
                        firstRequestTime: now
                    };
                }
                else {
                    // Update existing window
                    rateLimitData = rateLimitDoc.data();
                    rateLimitData.count += 1;
                }
                // Check if limit exceeded
                if (rateLimitData.count > config.maxRequests) {
                    // Add rate limit headers
                    res.set({
                        'X-RateLimit-Limit': config.maxRequests.toString(),
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': Math.ceil(rateLimitData.resetTime / 1000).toString(),
                        'X-RateLimit-RetryAfter': Math.ceil((rateLimitData.resetTime - now) / 1000).toString()
                    });
                    if (config.onLimitReached) {
                        config.onLimitReached(req, res);
                    }
                    else {
                        res.status(429).json({
                            success: false,
                            error: 'Too many requests',
                            message: `Rate limit exceeded. Try again in ${Math.ceil((rateLimitData.resetTime - now) / 1000)} seconds.`,
                            retryAfter: Math.ceil((rateLimitData.resetTime - now) / 1000)
                        });
                    }
                    return;
                }
                // Store updated rate limit data
                await rateLimitRef.set(rateLimitData);
                // Add rate limit headers
                res.set({
                    'X-RateLimit-Limit': config.maxRequests.toString(),
                    'X-RateLimit-Remaining': (config.maxRequests - rateLimitData.count).toString(),
                    'X-RateLimit-Reset': Math.ceil(rateLimitData.resetTime / 1000).toString()
                });
                next();
            }
            catch (error) {
                console.error('Rate limiting error:', error);
                // If rate limiting fails, allow request through but log the error
                next();
            }
        };
    }
    /**
     * Create user-specific rate limiter
     */
    static createUserRateLimit(maxRequests = 100, windowMs = 60000) {
        return this.createRateLimit({
            windowMs,
            maxRequests,
            keyGenerator: (req) => {
                var _b;
                const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid;
                return userId ? `user:${userId}` : `ip:${this.getClientIP(req)}`;
            }
        });
    }
    /**
     * Create IP-based rate limiter
     */
    static createIPRateLimit(maxRequests = 1000, windowMs = 60000) {
        return this.createRateLimit({
            windowMs,
            maxRequests,
            keyGenerator: (req) => `ip:${this.getClientIP(req)}`
        });
    }
    /**
     * Create endpoint-specific rate limiter
     */
    static createEndpointRateLimit(endpoint, maxRequests = 50, windowMs = 60000) {
        return this.createRateLimit({
            windowMs,
            maxRequests,
            keyGenerator: (req) => {
                var _b;
                const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid;
                return userId ? `user:${userId}:${endpoint}` : `ip:${this.getClientIP(req)}:${endpoint}`;
            }
        });
    }
    /**
     * Burst protection - stricter limits for rapid requests
     */
    static createBurstProtection(maxRequests = 10, windowMs = 10000) {
        return this.createRateLimit({
            windowMs,
            maxRequests,
            keyGenerator: (req) => {
                var _b;
                const userId = (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid;
                return `burst:${userId ? `user:${userId}` : `ip:${this.getClientIP(req)}`}`;
            },
            onLimitReached: (req, res) => {
                res.status(429).json({
                    success: false,
                    error: 'Request burst detected',
                    message: 'Too many requests in a short time. Please slow down.',
                    retryAfter: Math.ceil(windowMs / 1000)
                });
            }
        });
    }
    /**
     * Clean up expired rate limit entries
     */
    static async cleanupExpiredEntries() {
        try {
            const now = Date.now();
            const rateLimitRef = (0, firebase_admin_1.firestore)().collection(this.RATE_LIMIT_COLLECTION);
            const expiredQuery = rateLimitRef.where('resetTime', '<', now);
            const snapshot = await expiredQuery.get();
            const batch = (0, firebase_admin_1.firestore)().batch();
            let deleteCount = 0;
            snapshot.docs.forEach(doc => {
                batch.delete(doc.ref);
                deleteCount++;
            });
            if (deleteCount > 0) {
                await batch.commit();
                console.log(`Cleaned up ${deleteCount} expired rate limit entries`);
            }
        }
        catch (error) {
            console.error('Error cleaning up rate limit entries:', error);
        }
    }
    /**
     * Get rate limit status for a key
     */
    static async getRateLimitStatus(key) {
        try {
            const rateLimitRef = (0, firebase_admin_1.firestore)().collection(this.RATE_LIMIT_COLLECTION).doc(key);
            const rateLimitDoc = await rateLimitRef.get();
            if (!rateLimitDoc.exists) {
                return null;
            }
            const data = rateLimitDoc.data();
            const now = Date.now();
            if (now > data.resetTime) {
                return null; // Expired
            }
            return {
                requests: data.count,
                remaining: Math.max(0, 100 - data.count),
                resetTime: data.resetTime,
                isLimited: data.count >= 100
            };
        }
        catch (error) {
            console.error('Error getting rate limit status:', error);
            return null;
        }
    }
    /**
     * Reset rate limit for a specific key (admin function)
     */
    static async resetRateLimit(key) {
        try {
            const rateLimitRef = (0, firebase_admin_1.firestore)().collection(this.RATE_LIMIT_COLLECTION).doc(key);
            await rateLimitRef.delete();
        }
        catch (error) {
            console.error('Error resetting rate limit:', error);
            throw error;
        }
    }
    /**
     * Get default key for rate limiting
     */
    static getDefaultKey(req) {
        const ip = this.getClientIP(req);
        return `ip:${ip}`;
    }
    /**
     * Extract client IP from request
     */
    static getClientIP(req) {
        var _b, _c, _d, _e;
        const forwarded = req.headers['x-forwarded-for'];
        const ip = ((_c = (_b = (Array.isArray(forwarded) ? forwarded[0] : forwarded)) === null || _b === void 0 ? void 0 : _b.split(',')[0]) === null || _c === void 0 ? void 0 : _c.trim()) ||
            req.headers['x-real-ip'] ||
            ((_d = req.connection) === null || _d === void 0 ? void 0 : _d.remoteAddress) ||
            ((_e = req.socket) === null || _e === void 0 ? void 0 : _e.remoteAddress) ||
            'unknown';
        return Array.isArray(ip) ? ip[0] : ip;
    }
}
exports.RateLimiter = RateLimiter;
_a = RateLimiter;
RateLimiter.RATE_LIMIT_COLLECTION = 'rate_limits';
/**
 * Subscription-specific rate limiters
 */
RateLimiter.subscriptionStatusCheck = _a.createEndpointRateLimit('subscription:status', 30, 60000);
RateLimiter.subscriptionPlanList = _a.createEndpointRateLimit('subscription:plans', 20, 60000);
RateLimiter.subscriptionUpdate = _a.createEndpointRateLimit('subscription:update', 5, 60000);
RateLimiter.adminActions = _a.createEndpointRateLimit('admin:actions', 10, 60000);
/**
 * Subscription-specific middleware configurations
 */
exports.subscriptionRateLimits = {
    // General subscription operations - 100 requests per minute per user
    general: RateLimiter.createUserRateLimit(100, 60000),
    // Subscription status checks - 30 requests per minute per user
    statusCheck: RateLimiter.subscriptionStatusCheck,
    // Plan listing - 20 requests per minute per user
    planList: RateLimiter.subscriptionPlanList,
    // Subscription updates - 5 requests per minute per user
    update: RateLimiter.subscriptionUpdate,
    // Admin actions - 10 requests per minute per admin
    admin: RateLimiter.adminActions,
    // Burst protection - 10 requests per 10 seconds
    burst: RateLimiter.createBurstProtection()
};
/**
 * Create rate limit monitoring middleware
 */
function rateLimitMonitoring() {
    return (req, res, next) => {
        const originalSend = res.send;
        res.send = function (data) {
            var _b;
            // Log rate limit violations
            if (res.statusCode === 429) {
                console.warn('Rate limit exceeded:', {
                    ip: RateLimiter['getClientIP'](req),
                    userId: (_b = req.user) === null || _b === void 0 ? void 0 : _b.uid,
                    endpoint: req.path,
                    method: req.method,
                    userAgent: req.headers['user-agent'],
                    timestamp: new Date().toISOString()
                });
            }
            return originalSend.call(this, data);
        };
        next();
    };
}
exports.rateLimitMonitoring = rateLimitMonitoring;
//# sourceMappingURL=rateLimiting.js.map