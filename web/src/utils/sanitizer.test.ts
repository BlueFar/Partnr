import { InputSanitizer } from './sanitizer';

// Mock DOMPurify
jest.mock('dompurify', () => {
  const originalDOMPurify = jest.requireActual('dompurify');
  return {
    __esModule: true,
    default: {
      ...originalDOMPurify,
      sanitize: jest.fn()
    }
  };
});

import DOMPurify from 'dompurify';
const mockDOMPurify = DOMPurify as jest.Mocked<typeof DOMPurify>;

describe('InputSanitizer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Default mock implementation that returns input unchanged
    mockDOMPurify.sanitize.mockImplementation((input) => input as string);
  });

  describe('sanitizeText', () => {
    it('should sanitize basic text input', () => {
      const input = 'Hello world';
      const result = InputSanitizer.sanitizeText(input);

      expect(mockDOMPurify.sanitize).toHaveBeenCalledWith(
        input,
        expect.objectContaining({
          ALLOWED_TAGS: [],
          ALLOWED_ATTR: [],
          FORBID_SCRIPT: true,
          SAFE_FOR_TEMPLATES: true,
          RETURN_DOM: false,
          RETURN_DOM_FRAGMENT: false,
          SANITIZE_DOM: true
        })
      );
      expect(result).toBe(input);
    });

    it('should handle empty strings', () => {
      const result = InputSanitizer.sanitizeText('');
      expect(result).toBe('');
    });

    it('should handle null/undefined input', () => {
      expect(InputSanitizer.sanitizeText(null as unknown as string)).toBe('');
      expect(InputSanitizer.sanitizeText(undefined as unknown as string)).toBe('');
    });

    it('should handle non-string input', () => {
      expect(InputSanitizer.sanitizeText(123 as unknown as string)).toBe('');
      expect(InputSanitizer.sanitizeText([] as unknown as string)).toBe('');
      expect(InputSanitizer.sanitizeText({} as unknown as string)).toBe('');
    });

    it('should trim whitespace', () => {
      const input = '  Hello world  ';
      InputSanitizer.sanitizeText(input);

      expect(mockDOMPurify.sanitize).toHaveBeenCalledWith(
        'Hello world',
        expect.any(Object)
      );
    });

    it('should use custom options when provided', () => {
      const input = 'Hello world';
      const options = {
        allowedTags: ['b', 'i'],
        allowedAttributes: ['class'],
        stripScripts: false
      };

      InputSanitizer.sanitizeText(input, options);

      expect(mockDOMPurify.sanitize).toHaveBeenCalledWith(
        input,
        expect.objectContaining({
          ALLOWED_TAGS: ['b', 'i'],
          ALLOWED_ATTR: ['class'],
          FORBID_SCRIPT: false
        })
      );
    });
  });

  describe('sanitizeUrl', () => {
    it('should accept valid HTTP URLs', () => {
      const validUrls = [
        'http://example.com',
        'https://example.com',
        'https://www.example.com',
        'https://subdomain.example.com',
        'https://example.com/path/to/resource',
        'https://example.com:8080/path?query=value#fragment'
      ];

      validUrls.forEach(url => {
        mockDOMPurify.sanitize.mockReturnValue(url);
        const result = InputSanitizer.sanitizeUrl(url);
        expect(result).toBe(url);
      });
    });

    it('should reject invalid URLs', () => {
      const invalidUrls = [
        'javascript:alert("xss")',
        'data:text/html,<script>alert("xss")</script>',
        'ftp://example.com',
        'file:///etc/passwd',
        'not-a-url',
        'http://',
        'https://',
        '',
        'example.com' // Missing protocol
      ];

      invalidUrls.forEach(url => {
        mockDOMPurify.sanitize.mockReturnValue(url);
        const result = InputSanitizer.sanitizeUrl(url);
        expect(result).toBe('');
      });
    });

    it('should handle empty/null input', () => {
      expect(InputSanitizer.sanitizeUrl('')).toBe('');
      expect(InputSanitizer.sanitizeUrl(null as unknown as string)).toBe('');
      expect(InputSanitizer.sanitizeUrl(undefined as unknown as string)).toBe('');
    });
  });

  describe('sanitizeSocialUrl', () => {
    describe('Discord URLs', () => {
      it('should accept valid Discord invite URLs', () => {
        const validDiscordUrls = [
          'https://discord.gg/abcd1234',
          'https://discord.com/invite/abcd1234'
        ];

        validDiscordUrls.forEach(url => {
          mockDOMPurify.sanitize.mockReturnValue(url);
          const result = InputSanitizer.sanitizeSocialUrl(url, 'discord');
          expect(result).toBe(url);
        });
      });

      it('should reject invalid Discord URLs', () => {
        const invalidDiscordUrls = [
          'https://evil.com/discord-fake',
          'https://discord.gg/',
          'https://discord.gg/very-long-invite-code-that-exceeds-limits',
          'http://discord.gg/insecure'
        ];

        invalidDiscordUrls.forEach(url => {
          mockDOMPurify.sanitize.mockReturnValue(url);
          const result = InputSanitizer.sanitizeSocialUrl(url, 'discord');
          expect(result).toBe('');
        });
      });
    });

    describe('X (Twitter) URLs', () => {
      it('should accept valid X/Twitter profile URLs', () => {
        const validXUrls = [
          'https://x.com/username',
          'https://twitter.com/username',
          'https://x.com/user_123',
          'https://twitter.com/User123'
        ];

        validXUrls.forEach(url => {
          mockDOMPurify.sanitize.mockReturnValue(url);
          const result = InputSanitizer.sanitizeSocialUrl(url, 'x');
          expect(result).toBe(url);
        });
      });

      it('should reject invalid X URLs', () => {
        const invalidXUrls = [
          'https://evil.com/x-fake',
          'https://x.com/',
          'https://x.com/very-long-username-that-exceeds-twitter-limits',
          'https://x.com/user@invalid'
        ];

        invalidXUrls.forEach(url => {
          mockDOMPurify.sanitize.mockReturnValue(url);
          const result = InputSanitizer.sanitizeSocialUrl(url, 'x');
          expect(result).toBe('');
        });
      });
    });

    describe('Telegram URLs', () => {
      it('should accept valid Telegram URLs', () => {
        const validTelegramUrls = [
          'https://t.me/username',
          'https://telegram.me/username',
          'https://t.me/user_channel_123'
        ];

        validTelegramUrls.forEach(url => {
          mockDOMPurify.sanitize.mockReturnValue(url);
          const result = InputSanitizer.sanitizeSocialUrl(url, 'telegram');
          expect(result).toBe(url);
        });
      });

      it('should reject invalid Telegram URLs', () => {
        const invalidTelegramUrls = [
          'https://evil.com/telegram-fake',
          'https://t.me/',
          'https://t.me/usr', // Too short
          'https://t.me/very-long-username-that-definitely-exceeds-telegram-limits'
        ];

        invalidTelegramUrls.forEach(url => {
          mockDOMPurify.sanitize.mockReturnValue(url);
          const result = InputSanitizer.sanitizeSocialUrl(url, 'telegram');
          expect(result).toBe('');
        });
      });
    });

    it('should handle empty/null input for social URLs', () => {
      expect(InputSanitizer.sanitizeSocialUrl('', 'discord')).toBe('');
      expect(InputSanitizer.sanitizeSocialUrl(null as unknown as string, 'x')).toBe('');
      expect(InputSanitizer.sanitizeSocialUrl(undefined as unknown as string, 'telegram')).toBe('');
    });
  });

  describe('sanitizeBio', () => {
    it('should allow basic formatting tags', () => {
      const bioWithFormatting = '<b>Bold text</b> and <i>italic text</i>';
      mockDOMPurify.sanitize.mockReturnValue(bioWithFormatting);

      const result = InputSanitizer.sanitizeBio(bioWithFormatting);

      expect(mockDOMPurify.sanitize).toHaveBeenCalledWith(
        bioWithFormatting.trim(),
        expect.objectContaining({
          ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br'],
          ALLOWED_ATTR: [],
          FORBID_SCRIPT: true
        })
      );
      expect(result).toBe(bioWithFormatting);
    });

    it('should limit bio length to 1000 characters', () => {
      const longBio = 'a'.repeat(1500);
      mockDOMPurify.sanitize.mockReturnValue(longBio);

      const result = InputSanitizer.sanitizeBio(longBio);
      expect(result).toHaveLength(1000);
    });

    it('should handle empty bio input', () => {
      expect(InputSanitizer.sanitizeBio('')).toBe('');
      expect(InputSanitizer.sanitizeBio(null as unknown as string)).toBe('');
      expect(InputSanitizer.sanitizeBio(undefined as unknown as string)).toBe('');
    });

    it('should remove dangerous content from bio', () => {
      const dangerousBio = '<script>alert("xss")</script>Safe content';
      const sanitizedBio = 'Safe content';
      mockDOMPurify.sanitize.mockReturnValue(sanitizedBio);

      const result = InputSanitizer.sanitizeBio(dangerousBio);
      expect(result).toBe(sanitizedBio);
    });
  });

  describe('XSS Prevention Integration Tests', () => {
    beforeEach(() => {
      // Reset to actual DOMPurify behavior for integration tests
      mockDOMPurify.sanitize.mockImplementation((input) => {
        // Simulate DOMPurify's XSS prevention behavior
        if (typeof input === 'string') {
          return input
            .replace(/<script[^>]*>.*?<\/script>/gi, '')
            .replace(/javascript:/gi, '')
            .replace(/on\w+\s*=/gi, '')
            .replace(/<iframe[^>]*>/gi, '');
        }
        return input;
      });
    });

    it('should prevent script injection in bio', () => {
      const maliciousBio = 'Good content <script>alert("xss")</script> more content';
      const result = InputSanitizer.sanitizeBio(maliciousBio);
      
      expect(result).toBe('Good content  more content');
      expect(result).not.toContain('<script>');
    });

    it('should prevent script injection in URLs', () => {
      const maliciousUrl = 'javascript:alert("xss")';
      const result = InputSanitizer.sanitizeUrl(maliciousUrl);
      
      expect(result).toBe(''); // Should be rejected by URL validation
    });

    it('should handle multiple XSS vectors', () => {
      const xssVectors = [
        '<script>alert("xss")</script>',
        'javascript:alert("xss")',
        '<img src="x" onerror="alert(\'xss\')">',
        '<iframe src="javascript:alert(\'xss\')"></iframe>'
      ];

      xssVectors.forEach(vector => {
        const bioResult = InputSanitizer.sanitizeBio(vector);
        const urlResult = InputSanitizer.sanitizeUrl(vector);
        
        // Bio should be sanitized but may contain safe parts
        expect(bioResult).not.toContain('<script>');
        expect(bioResult).not.toContain('javascript:');
        
        // URL should be completely rejected
        expect(urlResult).toBe('');
      });
    });
  });
});