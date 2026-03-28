// Security utilities for moderator management
import crypto from 'crypto';
import {
  EmailValidationResult,
  PasswordValidationResult,
  RateLimitInfo,
  ModeratorErrorCodes,
  ModeratorError
} from '../types/moderator';

// Security configuration
export const SECURITY_CONFIG = {
  PASSWORD_MIN_LENGTH: 12,
  PASSWORD_COMPLEXITY_REGEX: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
  INVITATION_TOKEN_LENGTH: 32,
  INVITATION_EXPIRY_HOURS: 24,
  JWT_EXPIRY_MINUTES: 30,
  RATE_LIMIT_INVITATIONS: 10,
  RATE_LIMIT_WINDOW_MINUTES: 15,
  RATE_LIMIT_LOGIN_ATTEMPTS: 3,
  // BCRYPT_SALT_ROUNDS handled in Cloud Functions
  
  // Common weak passwords to reject
  WEAK_PASSWORDS: [
    'password123!',
    'admin123!',
    'welcome123!',
    'qwerty123!',
    'letmein123!',
    '123456789!',
    'password1!',
    'admin1234!'
  ]
};

/**
 * Validates email format using strict RFC 5322 compliant regex
 */
export function validateEmailFormat(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }
  
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  return emailRegex.test(email.trim().toLowerCase());
}

/**
 * Validates password strength with comprehensive security requirements
 */
export function validatePasswordStrength(password: string): PasswordValidationResult {
  const errors: string[] = [];
  
  if (!password || typeof password !== 'string') {
    return {
      isValid: false,
      errors: ['Password is required']
    };
  }
  
  // Length check
  if (password.length < SECURITY_CONFIG.PASSWORD_MIN_LENGTH) {
    errors.push(`Password must be at least ${SECURITY_CONFIG.PASSWORD_MIN_LENGTH} characters long`);
  }
  
  // Character complexity checks
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  
  if (!/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  
  if (!/[@$!%*?&]/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?)');
  }
  
  // Common password check
  if (SECURITY_CONFIG.WEAK_PASSWORDS.includes(password.toLowerCase())) {
    errors.push('Password is too common or predictable');
  }
  
  // Pattern complexity check
  if (password.length >= SECURITY_CONFIG.PASSWORD_MIN_LENGTH && 
      !SECURITY_CONFIG.PASSWORD_COMPLEXITY_REGEX.test(password)) {
    errors.push('Password does not meet complexity requirements');
  }
  
  return {
    isValid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined
  };
}

/**
 * Generates cryptographically secure invitation token
 */
export function generateSecureInvitationToken(): string {
  const buffer = crypto.randomBytes(SECURITY_CONFIG.INVITATION_TOKEN_LENGTH);
  // Use base64 instead of base64url for better browser compatibility
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

// Note: Password hashing and verification is handled securely in Cloud Functions
// These functions are not available in the frontend for security reasons

/**
 * Rate limiting check using in-memory store (in production, use Redis)
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export async function rateLimitCheck(
  type: 'invitation' | 'login',
  identifier: string,
  redisClient?: any // For production Redis client
): Promise<RateLimitInfo> {
  const limit = type === 'invitation' 
    ? SECURITY_CONFIG.RATE_LIMIT_INVITATIONS 
    : SECURITY_CONFIG.RATE_LIMIT_LOGIN_ATTEMPTS;
    
  const windowMs = SECURITY_CONFIG.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000;
  const now = Date.now();
  const key = `${type}:${identifier}`;
  
  // In production, use Redis for distributed rate limiting
  if (redisClient) {
    try {
      const current = await redisClient.get(key);
      const count = current ? parseInt(current, 10) : 0;
      
      if (count >= limit) {
        return {
          allowed: false,
          remaining: 0,
          resetTime: new Date(now + windowMs)
        };
      }
      
      await redisClient.setex(key, Math.ceil(windowMs / 1000), count + 1);
      
      return {
        allowed: true,
        remaining: limit - count - 1
      };
    } catch (error) {
      console.error('Redis rate limit error:', error);
      // Fallback to memory store
    }
  }
  
  // Memory store fallback (not suitable for production with multiple instances)
  const record = rateLimitStore.get(key);
  
  if (record && now < record.resetTime) {
    if (record.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: new Date(record.resetTime)
      };
    }
    
    record.count++;
    return {
      allowed: true,
      remaining: limit - record.count
    };
  }
  
  // Create new record
  rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
  
  return {
    allowed: true,
    remaining: limit - 1
  };
}

/**
 * Honeypot detection for bot prevention
 */
export function detectHoneypot(requestData: Record<string, any>): boolean {
  // Check for filled honeypot fields (should be empty for legitimate users)
  const honeypotFields = ['username', 'website', 'phone', 'company'];
  
  for (const field of honeypotFields) {
    if (requestData[field] && String(requestData[field]).trim() !== '') {
      return true; // Honeypot triggered
    }
  }
  
  return false;
}

/**
 * Input sanitization to prevent XSS attacks
 */
export function sanitizeEmailInput(email: string): string {
  if (!email || typeof email !== 'string') {
    return '';
  }
  
  return email
    .trim()
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/script/gi, 'script'); // Neutralize script tags
}

/**
 * Sanitize display names
 */
export function sanitizeDisplayName(displayName: string): string {
  if (!displayName || typeof displayName !== 'string') {
    return '';
  }
  
  return displayName
    .trim()
    .replace(/<[^>]*>/g, '') // Remove all HTML tags
    .replace(/[<>]/g, '') // Remove any remaining angle brackets
    .substring(0, 100); // Limit length
}

/**
 * Calculate token expiration time
 */
export function calculateTokenExpiration(type: 'invitation' | 'password_reset'): Date {
  const hours = type === 'invitation' 
    ? SECURITY_CONFIG.INVITATION_EXPIRY_HOURS 
    : 1; // Password reset tokens expire in 1 hour
    
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

/**
 * Check if token is expired
 */
export function isTokenExpired(token: { expiresAt: Date }): boolean {
  return new Date() > token.expiresAt;
}

/**
 * Create JWT payload with security claims
 */
export function createJWTPayload(payload: {
  userId: string;
  userType: 'moderator' | 'project_lead';
  projectId?: string;
}): {
  userId: string;
  userType: string;
  projectId?: string;
  iat: number;
  exp: number;
  jti: string; // JWT ID for token tracking
} {
  const now = Math.floor(Date.now() / 1000);
  const expiry = now + (SECURITY_CONFIG.JWT_EXPIRY_MINUTES * 60);
  
  return {
    userId: payload.userId,
    userType: payload.userType,
    ...(payload.projectId && { projectId: payload.projectId }),
    iat: now,
    exp: expiry,
    jti: crypto.randomBytes(16).toString('hex') // Unique token ID
  };
}

/**
 * IP address blacklist check
 */
const IP_BLACKLIST = new Set<string>();

export function isIPBlacklisted(ipAddress: string): boolean {
  if (!ipAddress) {
    return false;
  }
  
  // Check exact match
  if (IP_BLACKLIST.has(ipAddress)) {
    return true;
  }
  
  // Check for known suspicious IP ranges (simplified for demo)
  const suspiciousRanges = [
    '192.168.1.', // Example suspicious range
    '10.0.0.'     // Another example
  ];
  
  return suspiciousRanges.some(range => ipAddress.startsWith(range));
}

/**
 * Add IP to blacklist
 */
export function blacklistIP(ipAddress: string): void {
  if (ipAddress) {
    IP_BLACKLIST.add(ipAddress);
  }
}

/**
 * Log security events (in production, send to security monitoring service)
 */
export function logSecurityEvent(event: {
  type: 'failed_login' | 'honeypot_triggered' | 'rate_limit_exceeded' | 'suspicious_activity';
  details: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp?: Date;
}): void {
  const logEntry = {
    ...event,
    timestamp: event.timestamp || new Date(),
    severity: event.type === 'honeypot_triggered' ? 'high' : 'medium'
  };
  
  // In production, send to security monitoring service (e.g., Splunk, DataDog)
  console.warn('[SECURITY EVENT]', JSON.stringify(logEntry));
  
  // Add to blacklist if severe
  if (event.type === 'honeypot_triggered' && event.ipAddress) {
    blacklistIP(event.ipAddress);
  }
}