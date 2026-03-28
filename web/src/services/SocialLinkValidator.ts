import { InputSanitizer } from '@/utils/sanitizer';

export type SocialPlatform = 'discord' | 'x' | 'telegram';

export interface SocialLinkValidationResult {
  isValid: boolean;
  sanitizedUrl: string;
  errorMessage?: string;
}

export interface SocialLinksData {
  discord?: string;
  x?: string;
  telegram?: string;
}

/**
 * Dedicated service for validating and processing social media links
 * Centralizes all social link validation logic for better maintainability
 */
export class SocialLinkValidator {
  private static readonly PLATFORM_CONFIGS = {
    discord: {
      name: 'Discord',
      pattern: /^https:\/\/(discord\.gg\/|discord\.com\/invite\/)[a-zA-Z0-9]{1,20}$/,
      examples: ['https://discord.gg/abcd1234', 'https://discord.com/invite/abcd1234'],
      maxLength: 100
    },
    x: {
      name: 'X (Twitter)',
      pattern: /^https:\/\/(x\.com\/|twitter\.com\/)[a-zA-Z0-9_]{1,15}$/,
      examples: ['https://x.com/username', 'https://twitter.com/username'],
      maxLength: 50
    },
    telegram: {
      name: 'Telegram',
      pattern: /^https:\/\/(t\.me\/|telegram\.me\/)[a-zA-Z0-9_]{5,32}$/,
      examples: ['https://t.me/username', 'https://telegram.me/username'],
      maxLength: 80
    }
  };

  /**
   * Validate a single social media link
   * @param url - The URL to validate
   * @param platform - The social media platform
   * @returns Validation result with sanitized URL
   */
  static validateSocialLink(url: string, platform: SocialPlatform): SocialLinkValidationResult {
    // Handle empty URLs (valid case - user can leave links empty)
    if (!url || url.trim() === '') {
      return {
        isValid: true,
        sanitizedUrl: ''
      };
    }

    const config = this.PLATFORM_CONFIGS[platform];
    
    // Basic sanitization first
    const sanitized = InputSanitizer.sanitizeText(url.trim());
    
    // Check length limits
    if (sanitized.length > config.maxLength) {
      return {
        isValid: false,
        sanitizedUrl: '',
        errorMessage: `${config.name} URL too long (max ${config.maxLength} characters)`
      };
    }

    // Platform-specific pattern validation
    if (!config.pattern.test(sanitized)) {
      return {
        isValid: false,
        sanitizedUrl: '',
        errorMessage: `Invalid ${config.name} URL format. Expected format: ${config.examples[0]}`
      };
    }

    // Additional security validation using existing sanitizer
    const finalSanitized = InputSanitizer.sanitizeSocialUrl(sanitized, platform);
    if (!finalSanitized) {
      return {
        isValid: false,
        sanitizedUrl: '',
        errorMessage: `${config.name} URL failed security validation`
      };
    }

    return {
      isValid: true,
      sanitizedUrl: finalSanitized
    };
  }

  /**
   * Validate all social links in a profile data object
   * @param socialLinks - Object containing social media URLs
   * @returns Object with validation results and sanitized URLs
   */
  static validateAllSocialLinks(socialLinks: SocialLinksData): {
    isValid: boolean;
    sanitizedData: SocialLinksData;
    errors: Record<string, string>;
  } {
    const sanitizedData: SocialLinksData = {};
    const errors: Record<string, string> = {};
    let isValid = true;

    // Validate each platform
    for (const platform of Object.keys(this.PLATFORM_CONFIGS) as SocialPlatform[]) {
      const url = socialLinks[platform];
      const result = this.validateSocialLink(url || '', platform);
      
      if (!result.isValid) {
        isValid = false;
        if (result.errorMessage) {
          errors[platform] = result.errorMessage;
        }
      } else {
        // Only include non-empty URLs in sanitized data
        if (result.sanitizedUrl) {
          sanitizedData[platform] = result.sanitizedUrl;
        }
      }
    }

    return {
      isValid,
      sanitizedData,
      errors
    };
  }

  /**
   * Get platform configuration for UI purposes
   * @param platform - The social media platform
   * @returns Configuration object with display information
   */
  static getPlatformConfig(platform: SocialPlatform) {
    return this.PLATFORM_CONFIGS[platform];
  }

  /**
   * Get all supported platforms
   * @returns Array of supported platform keys
   */
  static getSupportedPlatforms(): SocialPlatform[] {
    return Object.keys(this.PLATFORM_CONFIGS) as SocialPlatform[];
  }

  /**
   * Generate user-friendly validation error messages
   * @param platform - The social media platform
   * @param url - The invalid URL
   * @returns User-friendly error message
   */
  static getValidationHelpText(platform: SocialPlatform): string {
    const config = this.PLATFORM_CONFIGS[platform];
    return `Please enter a valid ${config.name} URL. Example: ${config.examples[0]}`;
  }
}