import {
  isValidEmail,
  isValidPassword,
  isValidPhoneNumber,
  isValidUrl,
  isRequired,
  hasMinLength,
  hasMaxLength,
  isValidAge,
} from './validators';

describe('validators', () => {
  describe('isValidEmail', () => {
    it('returns true for valid email addresses', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name@domain.co.uk')).toBe(true);
      expect(isValidEmail('user+tag@example.org')).toBe(true);
    });

    it('returns false for invalid email addresses', () => {
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
      expect(isValidEmail('test.example.com')).toBe(false);
    });
  });

  describe('isValidPassword', () => {
    it('returns true for valid passwords', () => {
      expect(isValidPassword('Password123')).toBe(true);
      expect(isValidPassword('SecurePass1')).toBe(true);
      expect(isValidPassword('MyPass123!')).toBe(true);
    });

    it('returns false for invalid passwords', () => {
      expect(isValidPassword('password')).toBe(false); // No uppercase or number
      expect(isValidPassword('PASSWORD')).toBe(false); // No lowercase or number
      expect(isValidPassword('Pass1')).toBe(false); // Too short
      expect(isValidPassword('12345678')).toBe(false); // No letters
    });
  });

  describe('isValidPhoneNumber', () => {
    it('returns true for valid US phone numbers', () => {
      expect(isValidPhoneNumber('123-456-7890')).toBe(true);
      expect(isValidPhoneNumber('(123) 456-7890')).toBe(true);
      expect(isValidPhoneNumber('123.456.7890')).toBe(true);
      expect(isValidPhoneNumber('1234567890')).toBe(true);
    });

    it('returns false for invalid phone numbers', () => {
      expect(isValidPhoneNumber('123-456-789')).toBe(false); // Too short
      expect(isValidPhoneNumber('abc-def-ghij')).toBe(false); // Letters
      expect(isValidPhoneNumber('123-456-78901')).toBe(false); // Too long
    });
  });

  describe('isValidUrl', () => {
    it('returns true for valid URLs', () => {
      expect(isValidUrl('https://www.example.com')).toBe(true);
      expect(isValidUrl('http://example.com')).toBe(true);
      expect(isValidUrl('https://sub.domain.example.com/path')).toBe(true);
    });

    it('returns false for invalid URLs', () => {
      expect(isValidUrl('not-a-url')).toBe(false);
      expect(isValidUrl('ftp://example.com')).toBe(true); // Actually valid URL
      expect(isValidUrl('')).toBe(false);
    });
  });

  describe('isRequired', () => {
    it('returns true for non-empty values', () => {
      expect(isRequired('test')).toBe(true);
      expect(isRequired('  text  ')).toBe(true);
      expect(isRequired(123)).toBe(true);
      expect(isRequired(0)).toBe(true);
    });

    it('returns false for empty/null/undefined values', () => {
      expect(isRequired('')).toBe(false);
      expect(isRequired('   ')).toBe(false);
      expect(isRequired(null)).toBe(false);
      expect(isRequired(undefined)).toBe(false);
    });
  });

  describe('hasMinLength', () => {
    it('returns true when string meets minimum length', () => {
      expect(hasMinLength('hello', 3)).toBe(true);
      expect(hasMinLength('hello', 5)).toBe(true);
    });

    it('returns false when string is shorter than minimum', () => {
      expect(hasMinLength('hi', 3)).toBe(false);
      expect(hasMinLength('', 1)).toBe(false);
    });
  });

  describe('hasMaxLength', () => {
    it('returns true when string is within maximum length', () => {
      expect(hasMaxLength('hello', 10)).toBe(true);
      expect(hasMaxLength('hello', 5)).toBe(true);
    });

    it('returns false when string exceeds maximum length', () => {
      expect(hasMaxLength('hello world', 5)).toBe(false);
    });
  });

  describe('isValidAge', () => {
    it('returns true for ages 18 and over', () => {
      const eighteenYearsAgo = new Date();
      eighteenYearsAgo.setFullYear(eighteenYearsAgo.getFullYear() - 18);
      
      const twentyFiveYearsAgo = new Date();
      twentyFiveYearsAgo.setFullYear(twentyFiveYearsAgo.getFullYear() - 25);

      expect(isValidAge(eighteenYearsAgo)).toBe(true);
      expect(isValidAge(twentyFiveYearsAgo)).toBe(true);
    });

    it('returns false for ages under 18', () => {
      const sixteenYearsAgo = new Date();
      sixteenYearsAgo.setFullYear(sixteenYearsAgo.getFullYear() - 16);

      expect(isValidAge(sixteenYearsAgo)).toBe(false);
    });
  });
});