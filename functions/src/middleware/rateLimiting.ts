import { Request, Response, NextFunction } from 'express';
import { firestore } from 'firebase-admin';

interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  keyGenerator?: (req: Request) => string;
  onLimitReached?: (req: Request, res: Response) => void;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
  firstRequestTime: number;
}

export class RateLimiter {
  private static readonly RATE_LIMIT_COLLECTION = 'rate_limits';

  /**
   * Create rate limiting middleware
   */
  static createRateLimit(config: RateLimitConfig) {
    return async (req: Request, res: Response, next: NextFunction) => {
      try {
        const key = config.keyGenerator ? config.keyGenerator(req) : this.getDefaultKey(req);
        const now = Date.now();
        const resetTime = now + config.windowMs;

        // Get existing rate limit data
        const rateLimitRef = firestore().collection(this.RATE_LIMIT_COLLECTION).doc(key);
        const rateLimitDoc = await rateLimitRef.get();

        let rateLimitData: RateLimitEntry;

        if (!rateLimitDoc.exists || now > rateLimitDoc.data()!.resetTime) {
          // Create new window
          rateLimitData = {
            count: 1,
            resetTime,
            firstRequestTime: now
          };
        } else {
          // Update existing window
          rateLimitData = rateLimitDoc.data() as RateLimitEntry;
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
          } else {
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
      } catch (error) {
        console.error('Rate limiting error:', error);
        // If rate limiting fails, allow request through but log the error
        next();
      }
    };
  }

  /**
   * Create user-specific rate limiter
   */
  static createUserRateLimit(maxRequests: number = 100, windowMs: number = 60000) {
    return this.createRateLimit({
      windowMs,
      maxRequests,
      keyGenerator: (req: any) => {
        const userId = req.user?.uid;
        return userId ? `user:${userId}` : `ip:${this.getClientIP(req)}`;
      }
    });
  }

  /**
   * Create IP-based rate limiter
   */
  static createIPRateLimit(maxRequests: number = 1000, windowMs: number = 60000) {
    return this.createRateLimit({
      windowMs,
      maxRequests,
      keyGenerator: (req) => `ip:${this.getClientIP(req)}`
    });
  }

  /**
   * Create endpoint-specific rate limiter
   */
  static createEndpointRateLimit(
    endpoint: string, 
    maxRequests: number = 50, 
    windowMs: number = 60000
  ) {
    return this.createRateLimit({
      windowMs,
      maxRequests,
      keyGenerator: (req: any) => {
        const userId = req.user?.uid;
        return userId ? `user:${userId}:${endpoint}` : `ip:${this.getClientIP(req)}:${endpoint}`;
      }
    });
  }

  /**
   * Subscription-specific rate limiters
   */
  static subscriptionStatusCheck = this.createEndpointRateLimit('subscription:status', 30, 60000);
  static subscriptionPlanList = this.createEndpointRateLimit('subscription:plans', 20, 60000);
  static subscriptionUpdate = this.createEndpointRateLimit('subscription:update', 5, 60000);
  static adminActions = this.createEndpointRateLimit('admin:actions', 10, 60000);

  /**
   * Burst protection - stricter limits for rapid requests
   */
  static createBurstProtection(maxRequests: number = 10, windowMs: number = 10000) {
    return this.createRateLimit({
      windowMs,
      maxRequests,
      keyGenerator: (req: any) => {
        const userId = req.user?.uid;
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
  static async cleanupExpiredEntries(): Promise<void> {
    try {
      const now = Date.now();
      const rateLimitRef = firestore().collection(this.RATE_LIMIT_COLLECTION);
      
      const expiredQuery = rateLimitRef.where('resetTime', '<', now);
      const snapshot = await expiredQuery.get();

      const batch = firestore().batch();
      let deleteCount = 0;

      snapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
        deleteCount++;
      });

      if (deleteCount > 0) {
        await batch.commit();
        console.log(`Cleaned up ${deleteCount} expired rate limit entries`);
      }
    } catch (error) {
      console.error('Error cleaning up rate limit entries:', error);
    }
  }

  /**
   * Get rate limit status for a key
   */
  static async getRateLimitStatus(key: string): Promise<{
    requests: number;
    remaining: number;
    resetTime: number;
    isLimited: boolean;
  } | null> {
    try {
      const rateLimitRef = firestore().collection(this.RATE_LIMIT_COLLECTION).doc(key);
      const rateLimitDoc = await rateLimitRef.get();

      if (!rateLimitDoc.exists) {
        return null;
      }

      const data = rateLimitDoc.data() as RateLimitEntry;
      const now = Date.now();

      if (now > data.resetTime) {
        return null; // Expired
      }

      return {
        requests: data.count,
        remaining: Math.max(0, 100 - data.count), // Assuming 100 as default limit
        resetTime: data.resetTime,
        isLimited: data.count >= 100
      };
    } catch (error) {
      console.error('Error getting rate limit status:', error);
      return null;
    }
  }

  /**
   * Reset rate limit for a specific key (admin function)
   */
  static async resetRateLimit(key: string): Promise<void> {
    try {
      const rateLimitRef = firestore().collection(this.RATE_LIMIT_COLLECTION).doc(key);
      await rateLimitRef.delete();
    } catch (error) {
      console.error('Error resetting rate limit:', error);
      throw error;
    }
  }

  /**
   * Get default key for rate limiting
   */
  private static getDefaultKey(req: Request): string {
    const ip = this.getClientIP(req);
    return `ip:${ip}`;
  }

  /**
   * Extract client IP from request
   */
  private static getClientIP(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)
      ?.split(',')[0]
      ?.trim() || 
      req.headers['x-real-ip'] || 
      req.connection?.remoteAddress || 
      req.socket?.remoteAddress ||
      'unknown';
    
    return Array.isArray(ip) ? ip[0] : ip;
  }
}

/**
 * Subscription-specific middleware configurations
 */
export const subscriptionRateLimits = {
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
export function rateLimitMonitoring() {
  return (req: Request, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    
    res.send = function(data: any) {
      // Log rate limit violations
      if (res.statusCode === 429) {
        console.warn('Rate limit exceeded:', {
          ip: RateLimiter['getClientIP'](req),
          userId: (req as any).user?.uid,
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