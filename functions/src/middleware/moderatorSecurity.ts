// Comprehensive security middleware for moderator endpoints
import * as functions from 'firebase-functions';
import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';
import * as crypto from 'crypto';

// Security configuration matching frontend
export const SECURITY_CONFIG = {
  maxLoginAttempts: 3,
  lockoutDuration: 15, // minutes
  invitationExpiryHours: 24,
  jwtExpiryMinutes: 30,
  rateLimitWindow: 15, // minutes
  rateLimitMaxRequests: 10,
};

// Rate limiting store (in production, use Redis or similar)
const rateLimitStore = new Map<string, { attempts: number; resetTime: number }>();
const loginAttemptsStore = new Map<string, Array<{ timestamp: number; success: boolean; userAgent?: string }>>();
const honeypotStore = new Map<string, { attempts: number; firstAttempt: number; lastAttempt: number; blacklisted: boolean }>();

/**
 * Rate limiting middleware for API endpoints
 * Addresses SEC-001: Rate limiting implementation
 */
export function rateLimitMiddleware(maxRequests: number = SECURITY_CONFIG.rateLimitMaxRequests) {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientIP = getClientIP(req);
    const key = `${clientIP}:${req.path}`;
    const now = Date.now();
    const windowMs = SECURITY_CONFIG.rateLimitWindow * 60 * 1000;

    const record = rateLimitStore.get(key);
    
    if (!record || now > record.resetTime) {
      // Reset or create new record
      rateLimitStore.set(key, { attempts: 1, resetTime: now + windowMs });
      next();
    } else if (record.attempts < maxRequests) {
      // Increment attempts
      record.attempts++;
      next();
    } else {
      // Rate limit exceeded
      logSecurityEvent({
        type: 'rate_limit_exceeded',
        ip: clientIP,
        path: req.path,
        userAgent: req.get('User-Agent'),
        timestamp: now,
      });

      res.status(429).json({
        error: 'Rate limit exceeded. Try again later.',
        resetTime: new Date(record.resetTime).toISOString(),
      });
    }
  };
}

/**
 * Login attempt tracking middleware
 * Addresses SEC-001: Login attempt monitoring and honeypot detection
 */
export function loginAttemptMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    const clientIP = getClientIP(req);
    const userAgent = req.get('User-Agent');
    const now = Date.now();
    const windowMs = SECURITY_CONFIG.rateLimitWindow * 60 * 1000;

    // Get or create login attempts record
    let attempts = loginAttemptsStore.get(clientIP) || [];
    
    // Remove old attempts outside the window
    attempts = attempts.filter(attempt => now - attempt.timestamp < windowMs);
    
    // Check if IP is blacklisted
    const honeypotData = honeypotStore.get(clientIP);
    if (honeypotData?.blacklisted) {
      logSecurityEvent({
        type: 'blacklisted_ip_attempt',
        ip: clientIP,
        userAgent,
        timestamp: now,
      });

      return res.status(403).json({
        error: 'Access denied. Contact administrator if this is an error.',
      });
    }

    // Check for rate limiting
    const recentAttempts = attempts.length;
    if (recentAttempts >= SECURITY_CONFIG.maxLoginAttempts) {
      // Check for honeypot behavior
      const honeypotCheck = detectHoneypotBehavior(attempts, userAgent);
      if (honeypotCheck.isSuspicious) {
        blacklistIP(clientIP, honeypotCheck.reasons);
        
        return res.status(403).json({
          error: 'Authentication temporarily unavailable',
        });
      }

      const resetTime = Math.min(...attempts.map(a => a.timestamp)) + windowMs;
      
      return res.status(429).json({
        error: `Too many failed attempts. Try again after ${new Date(resetTime).toLocaleTimeString()}`,
      });
    }

    // Add current attempt tracking to response
    res.locals.trackLoginAttempt = (success: boolean) => {
      attempts.push({
        timestamp: now,
        success,
        userAgent,
      });
      
      loginAttemptsStore.set(clientIP, attempts);

      // Update honeypot data for failed attempts
      if (!success) {
        updateHoneypotDetection(clientIP, userAgent, now);
      }
    };

    next();
  };
}

/**
 * JWT token validation middleware
 * Addresses SEC-001: JWT token with short expiration
 */
export function authenticateModeratorToken() {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing or invalid authorization header' });
      }

      const token = authHeader.substring(7);
      
      // Verify JWT token (in production, use proper JWT library)
      const decoded = await verifyJWTToken(token);
      
      if (!decoded || decoded.exp < Math.floor(Date.now() / 1000)) {
        return res.status(401).json({ error: 'Token expired' });
      }

      if (decoded.userType !== 'moderator') {
        return res.status(403).json({ error: 'Invalid user type' });
      }

      // Add moderator info to request
      req.moderator = {
        id: decoded.sub,
        projectId: decoded.projectId,
        permissions: decoded.permissions,
        userType: decoded.userType,
      };

      next();
    } catch (error) {
      logSecurityEvent({
        type: 'invalid_token',
        ip: getClientIP(req),
        userAgent: req.get('User-Agent'),
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: Date.now(),
      });

      res.status(401).json({ error: 'Invalid token' });
    }
  };
}

/**
 * Input validation and sanitization middleware
 * Addresses SEC-001: Input validation and sanitization
 */
export function validateAndSanitize(schema: Record<string, any>) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Basic validation and sanitization
      for (const [field, rules] of Object.entries(schema)) {
        const value = req.body[field];
        
        if (rules.required && (!value || value.trim() === '')) {
          return res.status(400).json({ error: `${field} is required` });
        }
        
        if (value) {
          if (rules.type === 'email') {
            req.body[field] = sanitizeEmail(value);
            if (!isValidEmail(req.body[field])) {
              return res.status(400).json({ error: `Invalid ${field} format` });
            }
          } else if (rules.type === 'string') {
            req.body[field] = sanitizeString(value, rules.maxLength || 1000);
          }
        }
      }
      
      next();
    } catch (error) {
      res.status(400).json({ error: 'Validation failed' });
    }
  };
}

/**
 * CORS middleware with security headers
 * Addresses SEC-001: Security headers and CORS
 */
export function securityHeaders() {
  return (req: Request, res: Response, next: NextFunction) => {
    // Security headers
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Content-Security-Policy': "default-src 'self'",
    });

    // CORS for moderator endpoints
    res.set({
      'Access-Control-Allow-Origin': process.env.FUNCTIONS_EMULATOR ? '*' : 'https://your-domain.com',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    });

    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }

    next();
  };
}

// Helper functions

function getClientIP(req: Request): string {
  return (
    req.get('X-Forwarded-For')?.split(',')[0] ||
    req.get('X-Real-IP') ||
    req.connection.remoteAddress ||
    req.socket.remoteAddress ||
    '127.0.0.1'
  );
}

function sanitizeEmail(email: string): string {
  return email.toLowerCase().trim().replace(/[<>\"']/g, '');
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 320;
}

function sanitizeString(value: string, maxLength: number): string {
  return value
    .trim()
    .replace(/[<>\"'&]/g, '')
    .substring(0, maxLength);
}

function detectHoneypotBehavior(
  attempts: Array<{ timestamp: number; success: boolean; userAgent?: string }>,
  currentUserAgent?: string
): { isSuspicious: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const now = Date.now();
  
  // Check for rapid-fire attempts
  const recentAttempts = attempts.filter(a => now - a.timestamp < 60000); // Last minute
  if (recentAttempts.length > 5) {
    reasons.push('Rapid-fire login attempts');
  }
  
  // Check for multiple failed attempts
  const failedAttempts = attempts.filter(a => !a.success);
  if (failedAttempts.length > 5) {
    reasons.push('Multiple failed login attempts');
  }
  
  // Check for varying user agents (bot behavior)
  const userAgents = [...new Set(attempts.map(a => a.userAgent).filter(Boolean))];
  if (userAgents.length > 3) {
    reasons.push('Multiple user agents detected');
  }
  
  return {
    isSuspicious: reasons.length > 0,
    reasons,
  };
}

function updateHoneypotDetection(ip: string, userAgent: string | undefined, timestamp: number): void {
  const existing = honeypotStore.get(ip);
  
  if (existing) {
    existing.attempts++;
    existing.lastAttempt = timestamp;
  } else {
    honeypotStore.set(ip, {
      attempts: 1,
      firstAttempt: timestamp,
      lastAttempt: timestamp,
      blacklisted: false,
    });
  }
}

function blacklistIP(ip: string, reasons: string[]): void {
  const honeypotData = honeypotStore.get(ip);
  if (honeypotData) {
    honeypotData.blacklisted = true;
  }
  
  logSecurityEvent({
    type: 'ip_blacklisted',
    ip,
    reasons,
    timestamp: Date.now(),
  });
}

async function verifyJWTToken(token: string): Promise<any> {
  // In production, use proper JWT verification
  // For now, basic verification placeholder
  try {
    const decoded = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    return decoded;
  } catch {
    throw new Error('Invalid token format');
  }
}

function logSecurityEvent(event: Record<string, any>): void {
  // In production, send to security monitoring service
  console.warn('Security Event:', event);
  
  // Store in Firestore for audit
  admin.firestore()
    .collection('security_events')
    .add({
      ...event,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    })
    .catch(error => console.error('Failed to log security event:', error));
}

// Extend Request type to include moderator info
declare global {
  namespace Express {
    interface Request {
      moderator?: {
        id: string;
        projectId: string;
        permissions: any;
        userType: string;
      };
    }
  }
}