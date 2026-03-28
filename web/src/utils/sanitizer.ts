import DOMPurify from 'dompurify';

interface SanitizationOptions {
  allowedTags?: string[];
  allowedAttributes?: string[];
  stripScripts?: boolean;
}

const defaultOptions: SanitizationOptions = {
  allowedTags: [],
  allowedAttributes: [],
  stripScripts: true
};

export class InputSanitizer {
  /**
   * Sanitize text input to prevent XSS attacks
   * @param input - Raw user input
   * @param options - Sanitization configuration
   * @returns Sanitized safe string
   */
  static sanitizeText(input: string, options: SanitizationOptions = {}): string {
    if (!input || typeof input !== 'string') {
      return '';
    }

    const config = { ...defaultOptions, ...options };
    
    // Configure DOMPurify
    const purifyConfig = {
      ALLOWED_TAGS: config.allowedTags,
      ALLOWED_ATTR: config.allowedAttributes,
      FORBID_SCRIPT: config.stripScripts,
      SAFE_FOR_TEMPLATES: true,
      RETURN_DOM: false,
      RETURN_DOM_FRAGMENT: false,
      SANITIZE_DOM: true
    };

    return DOMPurify.sanitize(input.trim(), purifyConfig);
  }

  /**
   * Sanitize URL input with strict validation
   * @param url - Raw URL input
   * @returns Sanitized URL or empty string if invalid
   */
  static sanitizeUrl(url: string): string {
    if (!url || typeof url !== 'string') {
      return '';
    }

    // Basic URL format validation
    const urlRegex = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;
    
    const sanitized = this.sanitizeText(url);
    
    if (!urlRegex.test(sanitized)) {
      return '';
    }

    return sanitized;
  }

  /**
   * Sanitize social media URLs with platform-specific validation
   * @param url - Social media URL
   * @param platform - Social media platform (discord, x, telegram)
   * @returns Sanitized URL or empty string if invalid
   */
  static sanitizeSocialUrl(url: string, platform: 'discord' | 'x' | 'telegram'): string {
    if (!url || typeof url !== 'string') {
      return '';
    }

    const sanitized = this.sanitizeText(url);
    
    const platformPatterns = {
      discord: /^https:\/\/(discord\.gg\/|discord\.com\/invite\/)[a-zA-Z0-9]{1,20}$/,
      x: /^https:\/\/(x\.com\/|twitter\.com\/)[a-zA-Z0-9_]{1,15}$/,
      telegram: /^https:\/\/(t\.me\/|telegram\.me\/)[a-zA-Z0-9_]{5,32}$/
    };

    if (!platformPatterns[platform].test(sanitized)) {
      return '';
    }

    return sanitized;
  }

  /**
   * Sanitize profile bio text allowing basic formatting
   * @param bio - User bio text
   * @returns Sanitized bio with limited HTML tags
   */
  static sanitizeBio(bio: string): string {
    if (!bio || typeof bio !== 'string') {
      return '';
    }

    // Allow basic formatting tags for bio
    const options: SanitizationOptions = {
      allowedTags: ['b', 'i', 'em', 'strong', 'p', 'br'],
      allowedAttributes: [],
      stripScripts: true
    };

    const sanitized = this.sanitizeText(bio, options);
    
    // Limit bio length for security and UX
    return sanitized.slice(0, 1000);
  }
}