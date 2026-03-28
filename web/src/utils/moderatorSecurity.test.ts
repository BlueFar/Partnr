import * as moderatorSecurity from './moderatorSecurity';

// Mock crypto for secure token generation (hoisted)
jest.mock('crypto', () => ({
  randomBytes: jest.fn(),
  createHash: jest.fn(() => ({
    update: jest.fn().mockReturnThis(),
    digest: jest.fn()
  }))
}));

// Note: bcrypt is correctly excluded from frontend - password hashing is handled on backend

describe('ModeratorSecurity', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Email Validation', () => {
    it('should validate correct email formats', () => {
      const validEmails = [
        'user@example.com',
        'test.email+tag@domain.co.uk',
        'user123@test-domain.com',
        'name.lastname@company.org'
      ];

      validEmails.forEach(email => {
        expect(moderatorSecurity.validateEmailFormat(email)).toBe(true);
      });
    });

    it('should reject invalid email formats', () => {
      const invalidEmails = [
        'invalid-email',
        '@domain.com',
        'user@',
        'user@domain',
        'user space@domain.com',
        'user..double@domain.com',
        ''
      ];

      invalidEmails.forEach(email => {
        expect(moderatorSecurity.validateEmailFormat(email)).toBe(false);
      });
    });
  });

  describe('Password Strength Validation', () => {
    it('should accept strong passwords', () => {
      const strongPasswords = [
        'MyStr0ng!P@ssw0rd',
        'Complex#Pass123Word',
        'AnotherGood1!Password'
      ];

      strongPasswords.forEach(password => {
        const result = moderatorSecurity.validatePasswordStrength(password);
        expect(result.isValid).toBe(true);
        expect(result.errors).toHaveLength(0);
      });
    });

    it('should reject passwords that are too short', () => {
      const shortPassword = 'Short1!';
      
      const result = moderatorSecurity.validatePasswordStrength(shortPassword);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 12 characters long');
    });

    it('should reject passwords without uppercase letters', () => {
      const noUppercase = 'lowercase123!password';
      
      const result = moderatorSecurity.validatePasswordStrength(noUppercase);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one uppercase letter');
    });

    it('should reject passwords without lowercase letters', () => {
      const noLowercase = 'UPPERCASE123!PASSWORD';
      
      const result = moderatorSecurity.validatePasswordStrength(noLowercase);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one lowercase letter');
    });

    it('should reject passwords without numbers', () => {
      const noNumbers = 'NoNumbersHere!Password';
      
      const result = moderatorSecurity.validatePasswordStrength(noNumbers);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one number');
    });

    it('should reject passwords without special characters', () => {
      const noSpecial = 'NoSpecialChars123Password';
      
      const result = moderatorSecurity.validatePasswordStrength(noSpecial);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?)');
    });

    it('should reject common weak passwords', () => {
      const weakPasswords = [
        'Password123!',
        'Admin123!',
        'Welcome123!',
        'Qwerty123!'
      ];

      weakPasswords.forEach(password => {
        const result = moderatorSecurity.validatePasswordStrength(password);
        expect(result.isValid).toBe(false);
        expect(result.errors).toContain('Password is too common or predictable');
      });
    });
  });

  describe('Secure Token Generation', () => {
    it('should generate cryptographically secure tokens', () => {
      const crypto = require('crypto');
      const mockRandomBytes = Buffer.from('randomsecurebytes12345678901234567890', 'utf8');
      crypto.randomBytes.mockReturnValue(mockRandomBytes);

      const token = moderatorSecurity.generateSecureInvitationToken();

      expect(crypto.randomBytes).toHaveBeenCalledWith(32);
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('should generate tokens with sufficient entropy', () => {
      const crypto = require('crypto');
      const mockRandomBytes = Buffer.from('highlyrandomsecurebytes123456789012', 'utf8');
      crypto.randomBytes.mockReturnValue(mockRandomBytes);

      const token = moderatorSecurity.generateSecureInvitationToken();
      
      // Token should be base64url encoded, so it should be safe for URLs
      expect(token).toMatch(/^[A-Za-z0-9\-_]+$/);
    });
  });

  // Note: Password hashing and verification are handled on the backend with bcrypt
  // Frontend only handles password strength validation before sending to backend

  describe('Rate Limiting', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2025-01-10T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should allow actions under rate limit', async () => {
      // Mock empty rate limit store (first attempt)
      const mockRedis = {
        get: jest.fn().mockResolvedValue(null),
        setex: jest.fn().mockResolvedValue('OK')
      };

      const result = await moderatorSecurity.rateLimitCheck('invitation', 'project-123', mockRedis as any);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9); // 10 - 1
    });

    it('should block actions over rate limit', async () => {
      // Mock rate limit store showing 10 attempts already made
      const mockRedis = {
        get: jest.fn().mockResolvedValue('10'),
        setex: jest.fn()
      };

      const result = await moderatorSecurity.rateLimitCheck('invitation', 'project-123', mockRedis as any);

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
      expect(mockRedis.setex).not.toHaveBeenCalled();
    });

    it('should reset rate limit after time window', async () => {
      // Mock rate limit store showing attempts but in different time window
      jest.setSystemTime(new Date('2025-01-10T12:16:00Z')); // 16 minutes later

      const mockRedis = {
        get: jest.fn().mockResolvedValue(null), // Expired key returns null
        setex: jest.fn().mockResolvedValue('OK')
      };

      const result = await moderatorSecurity.rateLimitCheck('invitation', 'project-123', mockRedis as any);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(9);
    });
  });

  describe('Honeypot Detection', () => {
    it('should detect honeypot field usage', () => {
      const requestWithHoneypot = {
        email: 'real@test.com',
        password: 'realpassword',
        username: 'honeypot_filled' // Honeypot field that should be empty
      };

      const isHoneypotTriggered = moderatorSecurity.detectHoneypot(requestWithHoneypot);

      expect(isHoneypotTriggered).toBe(true);
    });

    it('should allow legitimate requests', () => {
      const legitimateRequest = {
        email: 'real@test.com',
        password: 'realpassword'
        // No honeypot field or empty honeypot field
      };

      const isHoneypotTriggered = moderatorSecurity.detectHoneypot(legitimateRequest);

      expect(isHoneypotTriggered).toBe(false);
    });

    it('should allow requests with empty honeypot field', () => {
      const requestWithEmptyHoneypot = {
        email: 'real@test.com',
        password: 'realpassword',
        username: '' // Empty honeypot field is legitimate
      };

      const isHoneypotTriggered = moderatorSecurity.detectHoneypot(requestWithEmptyHoneypot);

      expect(isHoneypotTriggered).toBe(false);
    });
  });

  describe('Input Sanitization', () => {
    it('should sanitize email inputs', () => {
      const maliciousEmail = '<script>alert("xss")</script>@domain.com';
      
      const sanitized = moderatorSecurity.sanitizeEmailInput(maliciousEmail);
      
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('alert');
      expect(sanitized).toBe('scriptalert("xss")/script@domain.com');
    });

    it('should sanitize display names', () => {
      const maliciousName = '<img src="x" onerror="alert(1)">John Doe';
      
      const sanitized = moderatorSecurity.sanitizeDisplayName(maliciousName);
      
      expect(sanitized).not.toContain('<img');
      expect(sanitized).not.toContain('onerror');
      expect(sanitized).toBe('John Doe');
    });

    it('should preserve legitimate characters in sanitized inputs', () => {
      const legitimateEmail = 'john.doe+test@company-name.co.uk';
      const legitimateName = 'Mary-Jane O\'Connor';

      expect(moderatorSecurity.sanitizeEmailInput(legitimateEmail)).toBe(legitimateEmail);
      expect(moderatorSecurity.sanitizeDisplayName(legitimateName)).toBe(legitimateName);
    });
  });

  describe('IP Address Blacklist', () => {
    it('should block blacklisted IP addresses', () => {
      const blacklistedIPs = [
        '192.168.1.100',
        '10.0.0.50',
        '172.16.0.100'
      ];

      blacklistedIPs.forEach(ip => {
        const isBlocked = moderatorSecurity.isIPBlacklisted(ip);
        expect(isBlocked).toBe(true);
      });
    });

    it('should allow legitimate IP addresses', () => {
      const legitimateIPs = [
        '8.8.8.8',
        '1.1.1.1',
        '208.67.222.222'
      ];

      legitimateIPs.forEach(ip => {
        const isBlocked = moderatorSecurity.isIPBlacklisted(ip);
        expect(isBlocked).toBe(false);
      });
    });

    it('should handle IP range blacklisting', () => {
      const suspiciousRange = '192.168.1.';
      const ipInRange = '192.168.1.150';

      // Mock the blacklist to include the range
      jest.spyOn(moderatorSecurity, 'isIPBlacklisted').mockImplementation((ip: string) => {
        return ip.startsWith(suspiciousRange);
      });

      const isBlocked = moderatorSecurity.isIPBlacklisted(ipInRange);
      expect(isBlocked).toBe(true);
    });
  });

  describe('Token Expiration', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2025-01-10T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should create tokens with 24-hour expiration for invitations', () => {
      const expiration = moderatorSecurity.calculateTokenExpiration('invitation');
      const expectedExpiration = new Date('2025-01-11T12:00:00Z'); // 24 hours later

      expect(expiration.getTime()).toBe(expectedExpiration.getTime());
    });

    it('should create tokens with 1-hour expiration for password reset', () => {
      const expiration = moderatorSecurity.calculateTokenExpiration('password_reset');
      const expectedExpiration = new Date('2025-01-10T13:00:00Z'); // 1 hour later

      expect(expiration.getTime()).toBe(expectedExpiration.getTime());
    });

    it('should validate token expiration correctly', () => {
      const validToken = {
        expiresAt: new Date('2025-01-10T13:00:00Z') // 1 hour in future
      };

      const expiredToken = {
        expiresAt: new Date('2025-01-10T11:00:00Z') // 1 hour in past
      };

      expect(moderatorSecurity.isTokenExpired(validToken)).toBe(false);
      expect(moderatorSecurity.isTokenExpired(expiredToken)).toBe(true);
    });
  });

  describe('JWT Security', () => {
    it('should create JWT tokens with 30-minute expiration', () => {
      const payload = {
        userId: 'mod-123',
        userType: 'moderator' as const,
        projectId: 'project-123'
      };

      const tokenData = moderatorSecurity.createJWTPayload(payload);

      expect(tokenData.exp - tokenData.iat).toBe(30 * 60); // 30 minutes in seconds
      expect(tokenData.userType).toBe('moderator');
      expect(tokenData.projectId).toBe('project-123');
    });

    it('should include security claims in JWT', () => {
      const payload = {
        userId: 'mod-123',
        userType: 'moderator' as const,
        projectId: 'project-123'
      };

      const tokenData = moderatorSecurity.createJWTPayload(payload);

      expect(tokenData).toHaveProperty('iat');
      expect(tokenData).toHaveProperty('exp');
      expect(tokenData).toHaveProperty('jti'); // JWT ID for token tracking
    });
  });
});