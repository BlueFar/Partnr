import { SocialLinkValidator, type SocialLinksData } from './SocialLinkValidator';

describe('SocialLinkValidator', () => {
  describe('validateSocialLink', () => {
    it('should validate Discord URLs correctly', () => {
      const validDiscord = 'https://discord.gg/abcd1234';
      const result = SocialLinkValidator.validateSocialLink(validDiscord, 'discord');
      
      expect(result.isValid).toBe(true);
      expect(result.sanitizedUrl).toBe(validDiscord);
      expect(result.errorMessage).toBeUndefined();
    });

    it('should validate X (Twitter) URLs correctly', () => {
      const validX = 'https://x.com/username';
      const result = SocialLinkValidator.validateSocialLink(validX, 'x');
      
      expect(result.isValid).toBe(true);
      expect(result.sanitizedUrl).toBe(validX);
      expect(result.errorMessage).toBeUndefined();
    });

    it('should validate Telegram URLs correctly', () => {
      const validTelegram = 'https://t.me/username';
      const result = SocialLinkValidator.validateSocialLink(validTelegram, 'telegram');
      
      expect(result.isValid).toBe(true);
      expect(result.sanitizedUrl).toBe(validTelegram);
      expect(result.errorMessage).toBeUndefined();
    });

    it('should reject invalid URLs with proper error messages', () => {
      const invalidUrl = 'https://example.com/invalid';
      const result = SocialLinkValidator.validateSocialLink(invalidUrl, 'discord');
      
      expect(result.isValid).toBe(false);
      expect(result.sanitizedUrl).toBe('');
      expect(result.errorMessage).toContain('Invalid Discord URL format');
    });

    it('should handle empty URLs as valid', () => {
      const result = SocialLinkValidator.validateSocialLink('', 'discord');
      
      expect(result.isValid).toBe(true);
      expect(result.sanitizedUrl).toBe('');
      expect(result.errorMessage).toBeUndefined();
    });

    it('should reject URLs that are too long', () => {
      const longUrl = 'https://discord.gg/' + 'a'.repeat(100);
      const result = SocialLinkValidator.validateSocialLink(longUrl, 'discord');
      
      expect(result.isValid).toBe(false);
      expect(result.errorMessage).toContain('URL too long');
    });

    it('should handle whitespace in URLs', () => {
      const urlWithSpaces = '  https://discord.gg/abcd1234  ';
      const result = SocialLinkValidator.validateSocialLink(urlWithSpaces, 'discord');
      
      expect(result.isValid).toBe(true);
      expect(result.sanitizedUrl).toBe('https://discord.gg/abcd1234');
    });
  });

  describe('validateAllSocialLinks', () => {
    it('should validate multiple social links correctly', () => {
      const socialLinks: SocialLinksData = {
        discord: 'https://discord.gg/abcd1234',
        x: 'https://x.com/username',
        telegram: 'https://t.me/username'
      };

      const result = SocialLinkValidator.validateAllSocialLinks(socialLinks);

      expect(result.isValid).toBe(true);
      expect(result.sanitizedData).toEqual(socialLinks);
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    it('should handle mixed valid and invalid URLs', () => {
      const socialLinks: SocialLinksData = {
        discord: 'https://discord.gg/abcd1234', // valid
        x: 'invalid-url', // invalid
        telegram: 'https://t.me/username' // valid
      };

      const result = SocialLinkValidator.validateAllSocialLinks(socialLinks);

      expect(result.isValid).toBe(false);
      expect(result.sanitizedData.discord).toBe('https://discord.gg/abcd1234');
      expect(result.sanitizedData.telegram).toBe('https://t.me/username');
      expect(result.errors.x).toContain('Invalid X (Twitter) URL format');
    });

    it('should handle empty social links object', () => {
      const result = SocialLinkValidator.validateAllSocialLinks({});

      expect(result.isValid).toBe(true);
      expect(result.sanitizedData).toEqual({});
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    it('should exclude empty URLs from sanitized data', () => {
      const socialLinks: SocialLinksData = {
        discord: 'https://discord.gg/abcd1234',
        x: '', // empty
        telegram: undefined // undefined
      };

      const result = SocialLinkValidator.validateAllSocialLinks(socialLinks);

      expect(result.isValid).toBe(true);
      expect(result.sanitizedData).toEqual({
        discord: 'https://discord.gg/abcd1234'
      });
      expect(Object.keys(result.errors)).toHaveLength(0);
    });
  });

  describe('getPlatformConfig', () => {
    it('should return correct configuration for each platform', () => {
      const discordConfig = SocialLinkValidator.getPlatformConfig('discord');
      expect(discordConfig.name).toBe('Discord');
      expect(discordConfig.pattern).toBeDefined();
      expect(discordConfig.examples).toContain('https://discord.gg/abcd1234');

      const xConfig = SocialLinkValidator.getPlatformConfig('x');
      expect(xConfig.name).toBe('X (Twitter)');
      expect(xConfig.examples).toContain('https://x.com/username');

      const telegramConfig = SocialLinkValidator.getPlatformConfig('telegram');
      expect(telegramConfig.name).toBe('Telegram');
      expect(telegramConfig.examples).toContain('https://t.me/username');
    });
  });

  describe('getSupportedPlatforms', () => {
    it('should return all supported platforms', () => {
      const platforms = SocialLinkValidator.getSupportedPlatforms();
      expect(platforms).toContain('discord');
      expect(platforms).toContain('x');
      expect(platforms).toContain('telegram');
      expect(platforms).toHaveLength(3);
    });
  });

  describe('getValidationHelpText', () => {
    it('should return helpful validation messages', () => {
      const discordHelp = SocialLinkValidator.getValidationHelpText('discord');
      expect(discordHelp).toContain('Discord');
      expect(discordHelp).toContain('https://discord.gg/');

      const xHelp = SocialLinkValidator.getValidationHelpText('x');
      expect(xHelp).toContain('X (Twitter)');
      expect(xHelp).toContain('https://x.com/');

      const telegramHelp = SocialLinkValidator.getValidationHelpText('telegram');
      expect(telegramHelp).toContain('Telegram');
      expect(telegramHelp).toContain('https://t.me/');
    });
  });
});