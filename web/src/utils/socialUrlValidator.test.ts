import { 
  validateSocialUrl, 
  validateAllSocialUrls, 
  getSanitizedSocialLinks 
} from './socialUrlValidator';

describe('socialUrlValidator', () => {
  describe('validateSocialUrl', () => {
    describe('X (Twitter) validation', () => {
      it('should validate correct X URLs', () => {
        const validUrls = [
          'https://x.com/username',
          'https://twitter.com/username',
          'x.com/username',
          'twitter.com/username'
        ];

        validUrls.forEach(url => {
          const result = validateSocialUrl(url, 'x');
          expect(result.isValid).toBe(true);
          expect(result.sanitizedUrl).toBeTruthy();
        });
      });

      it('should convert twitter.com to x.com', () => {
        const result = validateSocialUrl('https://twitter.com/username', 'x');
        expect(result.isValid).toBe(true);
        expect(result.sanitizedUrl).toBe('https://x.com/username');
      });

      it('should reject invalid X URLs', () => {
        const invalidUrls = [
          'https://x.com/user/posts',
          'https://x.com/',
          'https://x.com/user with spaces',
          'https://example.com/username',
          'https://x.com/verylongusernamethatexceedslimit'
        ];

        invalidUrls.forEach(url => {
          const result = validateSocialUrl(url, 'x');
          expect(result.isValid).toBe(false);
        });
      });
    });

    describe('Discord validation', () => {
      it('should validate correct Discord URLs', () => {
        const validUrls = [
          'https://discord.gg/invite123',
          'https://discord.com/invite/invite123',
          'discord.gg/invite123'
        ];

        validUrls.forEach(url => {
          const result = validateSocialUrl(url, 'discord');
          expect(result.isValid).toBe(true);
          expect(result.sanitizedUrl).toBeTruthy();
        });
      });

      it('should reject invalid Discord URLs', () => {
        const invalidUrls = [
          'https://discord.gg/',
          'https://discord.com/user/123',
          'https://discord.com/channels/123/456',
          'https://example.com/discord'
        ];

        invalidUrls.forEach(url => {
          const result = validateSocialUrl(url, 'discord');
          expect(result.isValid).toBe(false);
        });
      });
    });

    describe('Telegram validation', () => {
      it('should validate correct Telegram URLs', () => {
        const validUrls = [
          'https://t.me/username',
          'https://telegram.me/username',
          't.me/username',
          'telegram.me/username'
        ];

        validUrls.forEach(url => {
          const result = validateSocialUrl(url, 'telegram');
          expect(result.isValid).toBe(true);
          expect(result.sanitizedUrl).toBeTruthy();
        });
      });

      it('should convert telegram.me to t.me', () => {
        const result = validateSocialUrl('https://telegram.me/username', 'telegram');
        expect(result.isValid).toBe(true);
        expect(result.sanitizedUrl).toBe('https://t.me/username');
      });

      it('should reject invalid Telegram URLs', () => {
        const invalidUrls = [
          'https://t.me/',
          'https://t.me/verylongusernamethatexceedsthelimit',  // Too long
          'https://example.com/username'
        ];

        invalidUrls.forEach(url => {
          const result = validateSocialUrl(url, 'telegram');
          expect(result.isValid).toBe(false);
        });
      });
    });

    describe('Security validation', () => {
      it('should reject HTTP URLs', () => {
        const httpUrls = [
          'http://x.com/username',
          'http://discord.gg/invite',
          'http://t.me/username'
        ];

        httpUrls.forEach(url => {
          const platforms: ('x' | 'discord' | 'telegram')[] = ['x', 'discord', 'telegram'];
          platforms.forEach(platform => {
            const result = validateSocialUrl(url, platform);
            expect(result.isValid).toBe(false);
            expect(result.error).toContain('Only HTTPS URLs are allowed');
          });
        });
      });

      it('should reject malicious URLs', () => {
        const maliciousUrls = [
          'javascript:alert("xss")',
          'data:text/html,<script>alert("xss")</script>',
          'https://evil.com/x.com/username',
          'https://x.com.evil.com/username'
        ];

        maliciousUrls.forEach(url => {
          ['x', 'discord', 'telegram'].forEach(platform => {
            const result = validateSocialUrl(url, platform as any);
            expect(result.isValid).toBe(false);
          });
        });
      });

      it('should reject URLs from non-whitelisted domains', () => {
        const invalidDomains = [
          'https://fake-x.com/username',
          'https://phishing-discord.com/invite/test',
          'https://telegram-fake.me/username'
        ];

        invalidDomains.forEach(url => {
          ['x', 'discord', 'telegram'].forEach(platform => {
            const result = validateSocialUrl(url, platform as any);
            expect(result.isValid).toBe(false);
            expect(result.error).toContain('allowed');
          });
        });
      });
    });

    describe('Input validation', () => {
      it('should handle empty or null inputs', () => {
        const emptyInputs = ['', null, undefined];

        emptyInputs.forEach(input => {
          const result = validateSocialUrl(input as any, 'x');
          expect(result.isValid).toBe(false);
          expect(result.error).toContain('required');
        });
      });

      it('should handle non-string inputs', () => {
        const nonStringInputs = [123, {}, [], true];

        nonStringInputs.forEach(input => {
          const result = validateSocialUrl(input as any, 'x');
          expect(result.isValid).toBe(false);
          expect(result.error).toContain('string');
        });
      });

      it('should trim whitespace', () => {
        const result = validateSocialUrl('  https://x.com/username  ', 'x');
        expect(result.isValid).toBe(true);
        expect(result.sanitizedUrl).toBe('https://x.com/username');
      });
    });
  });

  describe('validateAllSocialUrls', () => {
    it('should validate multiple social URLs', () => {
      const socialLinks = {
        x: 'https://x.com/user',
        discord: 'https://discord.gg/invite',
        telegram: 'https://t.me/user'
      };

      const results = validateAllSocialUrls(socialLinks);

      expect(results.x?.isValid).toBe(true);
      expect(results.discord?.isValid).toBe(true);
      expect(results.telegram?.isValid).toBe(true);
    });

    it('should handle missing social links', () => {
      const socialLinks = {
        x: 'https://x.com/user'
        // discord and telegram missing
      };

      const results = validateAllSocialUrls(socialLinks);

      expect(results.x?.isValid).toBe(true);
      expect(results.discord).toBeUndefined();
      expect(results.telegram).toBeUndefined();
    });

    it('should return validation errors for invalid URLs', () => {
      const socialLinks = {
        x: 'invalid-url',
        discord: 'https://fake-discord.com/invite',
        telegram: 'https://t.me/'
      };

      const results = validateAllSocialUrls(socialLinks);

      expect(results.x?.isValid).toBe(false);
      expect(results.discord?.isValid).toBe(false);
      expect(results.telegram?.isValid).toBe(false);
    });
  });

  describe('getSanitizedSocialLinks', () => {
    it('should return only valid and sanitized URLs', () => {
      const socialLinks = {
        x: 'https://twitter.com/user',  // Should be sanitized to x.com
        discord: 'invalid-discord-url',
        telegram: 'https://telegram.me/user'  // Should be sanitized to t.me
      };

      const sanitized = getSanitizedSocialLinks(socialLinks);

      expect(sanitized.x).toBe('https://x.com/user');
      expect(sanitized.discord).toBeUndefined();  // Invalid, so excluded
      expect(sanitized.telegram).toBe('https://t.me/user');
    });

    it('should return empty object for all invalid URLs', () => {
      const socialLinks = {
        x: 'invalid-x-url',
        discord: 'invalid-discord-url',
        telegram: 'invalid-telegram-url'
      };

      const sanitized = getSanitizedSocialLinks(socialLinks);

      expect(Object.keys(sanitized)).toHaveLength(0);
    });

    it('should handle empty input', () => {
      const sanitized = getSanitizedSocialLinks({});
      expect(Object.keys(sanitized)).toHaveLength(0);
    });

    it('should preserve valid URLs unchanged', () => {
      const socialLinks = {
        x: 'https://x.com/user',
        discord: 'https://discord.gg/invite123',
        telegram: 'https://t.me/username'
      };

      const sanitized = getSanitizedSocialLinks(socialLinks);

      expect(sanitized.x).toBe('https://x.com/user');
      expect(sanitized.discord).toBe('https://discord.gg/invite123');
      expect(sanitized.telegram).toBe('https://t.me/username');
    });
  });

  describe('XSS and injection protection', () => {
    it('should prevent JavaScript injection attempts', () => {
      const maliciousInputs = [
        'javascript:alert("xss")',
        'vbscript:msgbox("xss")',
        'data:text/html,<script>alert("xss")</script>',
        'https://x.com/user"><script>alert("xss")</script>'
      ];

      maliciousInputs.forEach(input => {
        ['x', 'discord', 'telegram'].forEach(platform => {
          const result = validateSocialUrl(input, platform as any);
          expect(result.isValid).toBe(false);
        });
      });
    });

    it('should prevent protocol confusion attacks', () => {
      const protocolConfusionInputs = [
        'htTps://x.com/user',  // Mixed case protocol
        'https://x.com/user',  // Valid
        'ftp://x.com/user',    // Wrong protocol
        '//x.com/user'         // Protocol-relative URL
      ];

      // Only the second one should be valid
      expect(validateSocialUrl(protocolConfusionInputs[1], 'x').isValid).toBe(true);
      
      // Others should be invalid or handled properly
      expect(validateSocialUrl(protocolConfusionInputs[0], 'x').isValid).toBe(false);
      expect(validateSocialUrl(protocolConfusionInputs[2], 'x').isValid).toBe(false);
      expect(validateSocialUrl(protocolConfusionInputs[3], 'x').isValid).toBe(false);
    });
  });
});