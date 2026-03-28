// Settings validation utilities with comprehensive security features

import DOMPurify from 'isomorphic-dompurify';

// Input sanitization utility
export const sanitizeInput = (input: string): string => {
  if (!input || typeof input !== 'string') return '';
  
  // Remove HTML tags, scripts, and dangerous content
  const sanitized = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true
  });
  
  // Additional sanitization for special characters
  return sanitized
    .replace(/<[^>]*>?/gm, '') // Remove any remaining HTML tags
    .replace(/[<>]/g, '') // Remove angle brackets
    .trim();
};

// URL validation with XSS prevention
export const validateURL = (url: string): { isValid: boolean; error?: string } => {
  if (!url || url.trim() === '') {
    return { isValid: true }; // Empty URLs are allowed
  }

  const sanitizedUrl = sanitizeInput(url.trim());
  
  // Check for potentially malicious patterns
  const dangerousPatterns = [
    /javascript:/i,
    /data:/i,
    /vbscript:/i,
    /file:/i,
    /<script/i,
    /on\w+=/i,
    /eval\(/i,
    /expression\(/i
  ];
  
  for (const pattern of dangerousPatterns) {
    if (pattern.test(sanitizedUrl)) {
      return { isValid: false, error: 'URL contains potentially dangerous content' };
    }
  }
  
  // Validate URL format
  try {
    const urlObj = new URL(sanitizedUrl);
    
    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return { isValid: false, error: 'Only HTTP and HTTPS URLs are allowed' };
    }
    
    return { isValid: true };
  } catch {
    return { isValid: false, error: 'Invalid URL format' };
  }
};

// Social media URL validation
export const validateSocialURL = (platform: string, url: string): { isValid: boolean; error?: string } => {
  if (!url || url.trim() === '') {
    return { isValid: true }; // Empty URLs are allowed
  }

  const baseValidation = validateURL(url);
  if (!baseValidation.isValid) {
    return baseValidation;
  }

  const sanitizedUrl = sanitizeInput(url.trim());
  
  // Platform-specific validation
  const platformPatterns = {
    discord: /^https:\/\/(discord\.gg|discord\.com\/invite)\/[a-zA-Z0-9]+$/,
    x: /^https:\/\/(x\.com|twitter\.com)\/[a-zA-Z0-9_]{1,15}$/,
    telegram: /^https:\/\/t\.me\/[a-zA-Z0-9_]{5,32}$/
  };
  
  const pattern = platformPatterns[platform as keyof typeof platformPatterns];
  if (pattern && !pattern.test(sanitizedUrl)) {
    return { 
      isValid: false, 
      error: `Invalid ${platform} URL format. Please check the URL and try again.` 
    };
  }
  
  return { isValid: true };
};

// Password strength validation
export const validatePasswordStrength = (password: string): { 
  isValid: boolean; 
  score: number; 
  errors: string[] 
} => {
  const errors: string[] = [];
  let score = 0;
  
  if (!password) {
    return { isValid: false, score: 0, errors: ['Password is required'] };
  }
  
  // Length check
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  } else if (password.length >= 8) {
    score += 1;
  }
  
  if (password.length >= 12) {
    score += 1;
  }
  
  // Character variety checks
  if (/[a-z]/.test(password)) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^a-zA-Z0-9]/.test(password)) score += 1;
  
  // Pattern checks
  if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter');
  if (!/[A-Z]/.test(password)) errors.push('Password must contain at least one uppercase letter');
  if (!/[0-9]/.test(password)) errors.push('Password must contain at least one number');
  if (!/[^a-zA-Z0-9]/.test(password)) errors.push('Password must contain at least one special character');
  
  // Common password checks
  const commonPasswords = [
    'password', '123456', '123456789', 'qwerty', 'abc123', 
    'password123', 'admin', 'letmein', 'welcome', 'monkey'
  ];
  
  if (commonPasswords.includes(password.toLowerCase())) {
    errors.push('Password is too common. Please choose a more unique password');
  }
  
  // Repetitive pattern check
  if (/(.)\1{2,}/.test(password)) {
    errors.push('Password should not contain repetitive characters');
  }
  
  return {
    isValid: errors.length === 0 && score >= 4,
    score,
    errors
  };
};

// Email validation
export const validateEmail = (email: string): { isValid: boolean; error?: string } => {
  if (!email || email.trim() === '') {
    return { isValid: false, error: 'Email is required' };
  }
  
  const sanitizedEmail = sanitizeInput(email.trim().toLowerCase());
  
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  
  if (!emailRegex.test(sanitizedEmail)) {
    return { isValid: false, error: 'Invalid email format' };
  }
  
  // Check for dangerous patterns
  if (sanitizedEmail.includes('<') || sanitizedEmail.includes('>')) {
    return { isValid: false, error: 'Email contains invalid characters' };
  }
  
  return { isValid: true };
};

// Bio/text content validation
export const validateTextContent = (content: string, maxLength: number = 1000): { 
  isValid: boolean; 
  error?: string;
  sanitized: string;
} => {
  if (!content) {
    return { isValid: true, sanitized: '' };
  }
  
  const sanitized = sanitizeInput(content);
  
  if (sanitized.length > maxLength) {
    return { 
      isValid: false, 
      error: `Content must be less than ${maxLength} characters`,
      sanitized
    };
  }
  
  // Check for spam-like patterns
  const spamPatterns = [
    /(.)\1{10,}/, // Repetitive characters
    /[A-Z]{20,}/, // All caps spam
    /(https?:\/\/[^\s]+){5,}/, // Multiple URLs
  ];
  
  for (const pattern of spamPatterns) {
    if (pattern.test(sanitized)) {
      return { 
        isValid: false, 
        error: 'Content appears to be spam or contains inappropriate patterns',
        sanitized
      };
    }
  }
  
  return { isValid: true, sanitized };
};

// Rate limiting helper for password changes
export const createRateLimit = (maxAttempts: number, windowMs: number) => {
  const attempts = new Map<string, { count: number; resetTime: number }>();
  
  return (userId: string): { allowed: boolean; resetTime?: number } => {
    const now = Date.now();
    const userAttempts = attempts.get(userId);
    
    if (!userAttempts || now > userAttempts.resetTime) {
      attempts.set(userId, { count: 1, resetTime: now + windowMs });
      return { allowed: true };
    }
    
    if (userAttempts.count >= maxAttempts) {
      return { allowed: false, resetTime: userAttempts.resetTime };
    }
    
    userAttempts.count++;
    return { allowed: true };
  };
};

// Password change rate limiter (max 5 attempts per hour)
export const passwordChangeRateLimit = createRateLimit(5, 60 * 60 * 1000);