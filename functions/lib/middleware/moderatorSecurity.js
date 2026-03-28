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
exports.securityHeaders = exports.validateAndSanitize = exports.authenticateModeratorToken = exports.loginAttemptMiddleware = exports.rateLimitMiddleware = exports.SECURITY_CONFIG = void 0;
const admin = __importStar(require("firebase-admin"));
// Security configuration matching frontend
exports.SECURITY_CONFIG = {
    maxLoginAttempts: 3,
    lockoutDuration: 15,
    invitationExpiryHours: 24,
    jwtExpiryMinutes: 30,
    rateLimitWindow: 15,
    rateLimitMaxRequests: 10,
};
// Rate limiting store (in production, use Redis or similar)
const rateLimitStore = new Map();
const loginAttemptsStore = new Map();
const honeypotStore = new Map();
/**
 * Rate limiting middleware for API endpoints
 * Addresses SEC-001: Rate limiting implementation
 */
function rateLimitMiddleware(maxRequests = exports.SECURITY_CONFIG.rateLimitMaxRequests) {
    return (req, res, next) => {
        const clientIP = getClientIP(req);
        const key = `${clientIP}:${req.path}`;
        const now = Date.now();
        const windowMs = exports.SECURITY_CONFIG.rateLimitWindow * 60 * 1000;
        const record = rateLimitStore.get(key);
        if (!record || now > record.resetTime) {
            // Reset or create new record
            rateLimitStore.set(key, { attempts: 1, resetTime: now + windowMs });
            next();
        }
        else if (record.attempts < maxRequests) {
            // Increment attempts
            record.attempts++;
            next();
        }
        else {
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
exports.rateLimitMiddleware = rateLimitMiddleware;
/**
 * Login attempt tracking middleware
 * Addresses SEC-001: Login attempt monitoring and honeypot detection
 */
function loginAttemptMiddleware() {
    return (req, res, next) => {
        const clientIP = getClientIP(req);
        const userAgent = req.get('User-Agent');
        const now = Date.now();
        const windowMs = exports.SECURITY_CONFIG.rateLimitWindow * 60 * 1000;
        // Get or create login attempts record
        let attempts = loginAttemptsStore.get(clientIP) || [];
        // Remove old attempts outside the window
        attempts = attempts.filter(attempt => now - attempt.timestamp < windowMs);
        // Check if IP is blacklisted
        const honeypotData = honeypotStore.get(clientIP);
        if (honeypotData === null || honeypotData === void 0 ? void 0 : honeypotData.blacklisted) {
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
        if (recentAttempts >= exports.SECURITY_CONFIG.maxLoginAttempts) {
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
        res.locals.trackLoginAttempt = (success) => {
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
exports.loginAttemptMiddleware = loginAttemptMiddleware;
/**
 * JWT token validation middleware
 * Addresses SEC-001: JWT token with short expiration
 */
function authenticateModeratorToken() {
    return async (req, res, next) => {
        try {
            const authHeader = req.get('Authorization');
            if (!(authHeader === null || authHeader === void 0 ? void 0 : authHeader.startsWith('Bearer '))) {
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
        }
        catch (error) {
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
exports.authenticateModeratorToken = authenticateModeratorToken;
/**
 * Input validation and sanitization middleware
 * Addresses SEC-001: Input validation and sanitization
 */
function validateAndSanitize(schema) {
    return (req, res, next) => {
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
                    }
                    else if (rules.type === 'string') {
                        req.body[field] = sanitizeString(value, rules.maxLength || 1000);
                    }
                }
            }
            next();
        }
        catch (error) {
            res.status(400).json({ error: 'Validation failed' });
        }
    };
}
exports.validateAndSanitize = validateAndSanitize;
/**
 * CORS middleware with security headers
 * Addresses SEC-001: Security headers and CORS
 */
function securityHeaders() {
    return (req, res, next) => {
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
exports.securityHeaders = securityHeaders;
// Helper functions
function getClientIP(req) {
    var _a;
    return (((_a = req.get('X-Forwarded-For')) === null || _a === void 0 ? void 0 : _a.split(',')[0]) ||
        req.get('X-Real-IP') ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        '127.0.0.1');
}
function sanitizeEmail(email) {
    return email.toLowerCase().trim().replace(/[<>\"']/g, '');
}
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 320;
}
function sanitizeString(value, maxLength) {
    return value
        .trim()
        .replace(/[<>\"'&]/g, '')
        .substring(0, maxLength);
}
function detectHoneypotBehavior(attempts, currentUserAgent) {
    const reasons = [];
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
function updateHoneypotDetection(ip, userAgent, timestamp) {
    const existing = honeypotStore.get(ip);
    if (existing) {
        existing.attempts++;
        existing.lastAttempt = timestamp;
    }
    else {
        honeypotStore.set(ip, {
            attempts: 1,
            firstAttempt: timestamp,
            lastAttempt: timestamp,
            blacklisted: false,
        });
    }
}
function blacklistIP(ip, reasons) {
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
async function verifyJWTToken(token) {
    // In production, use proper JWT verification
    // For now, basic verification placeholder
    try {
        const decoded = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
        return decoded;
    }
    catch (_a) {
        throw new Error('Invalid token format');
    }
}
function logSecurityEvent(event) {
    // In production, send to security monitoring service
    console.warn('Security Event:', event);
    // Store in Firestore for audit
    admin.firestore()
        .collection('security_events')
        .add(Object.assign(Object.assign({}, event), { timestamp: admin.firestore.FieldValue.serverTimestamp() }))
        .catch(error => console.error('Failed to log security event:', error));
}
//# sourceMappingURL=moderatorSecurity.js.map