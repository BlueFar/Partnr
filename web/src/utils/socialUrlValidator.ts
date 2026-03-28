/**
 * Social media URL validation and sanitization utility
 * Addresses SEC-001 risk from QA feedback - Social Media URL Injection
 */

export interface SocialUrlValidationResult {
  isValid: boolean;
  sanitizedUrl?: string;
  error?: string;
}

// Whitelist of allowed social media domains
const ALLOWED_DOMAINS = {
  x: ['x.com', 'twitter.com'],
  discord: ['discord.gg', 'discord.com'],
  telegram: ['t.me', 'telegram.me']
};

/**
 * Validates and sanitizes social media URLs
 * @param url - The URL to validate
 * @param platform - The social media platform (x, discord, telegram)
 * @returns ValidationResult with isValid flag and sanitized URL
 */
export function validateSocialUrl(url: string, platform: 'x' | 'discord' | 'telegram'): SocialUrlValidationResult {
  if (!url || typeof url !== 'string') {
    return { isValid: false, error: 'URL is required and must be a string' };
  }

  // Remove any whitespace
  const trimmedUrl = url.trim();

  // Check if URL is already properly formatted
  let urlToValidate = trimmedUrl;
  
  // If URL doesn't start with http/https, add https
  if (!urlToValidate.startsWith('http://') && !urlToValidate.startsWith('https://')) {
    urlToValidate = 'https://' + urlToValidate;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(urlToValidate);
  } catch {
    return { isValid: false, error: 'Invalid URL format' };
  }

  // Only allow https for security
  if (parsedUrl.protocol !== 'https:') {
    return { isValid: false, error: 'Only HTTPS URLs are allowed' };
  }

  // Check if domain is in whitelist
  const allowedDomains = ALLOWED_DOMAINS[platform];
  const isAllowedDomain = allowedDomains.some(domain => 
    parsedUrl.hostname === domain || parsedUrl.hostname === `www.${domain}`
  );

  if (!isAllowedDomain) {
    return { 
      isValid: false, 
      error: `URL must be from an allowed ${platform} domain: ${allowedDomains.join(', ')}` 
    };
  }

  // Platform-specific validation
  switch (platform) {
    case 'x':
      return validateTwitterUrl(parsedUrl);
    case 'discord':
      return validateDiscordUrl(parsedUrl);
    case 'telegram':
      return validateTelegramUrl(parsedUrl);
    default:
      return { isValid: false, error: 'Unsupported platform' };
  }
}

/**
 * Validates Twitter/X URLs
 */
function validateTwitterUrl(url: URL): SocialUrlValidationResult {
  // Valid patterns: https://x.com/username or https://twitter.com/username
  const pathRegex = /^\/[a-zA-Z0-9_]{1,15}$/;
  
  if (!pathRegex.test(url.pathname)) {
    return { 
      isValid: false, 
      error: 'Twitter URL must be in format: https://x.com/username' 
    };
  }

  // Convert twitter.com to x.com for consistency
  const sanitizedUrl = url.href.replace('twitter.com', 'x.com');
  
  return { isValid: true, sanitizedUrl };
}

/**
 * Validates Discord URLs
 */
function validateDiscordUrl(url: URL): SocialUrlValidationResult {
  // Valid patterns: https://discord.gg/invite or https://discord.com/invite/invite
  const isDiscordGg = url.hostname === 'discord.gg' && url.pathname.length > 1;
  const isDiscordCom = url.hostname === 'discord.com' && url.pathname.startsWith('/invite/');
  
  if (!isDiscordGg && !isDiscordCom) {
    return { 
      isValid: false, 
      error: 'Discord URL must be an invite link: https://discord.gg/invite or https://discord.com/invite/invite' 
    };
  }

  return { isValid: true, sanitizedUrl: url.href };
}

/**
 * Validates Telegram URLs
 */
function validateTelegramUrl(url: URL): SocialUrlValidationResult {
  // Valid patterns: https://t.me/username or https://telegram.me/username
  const pathRegex = /^\/[a-zA-Z0-9_]{1,32}$/;
  
  if (!pathRegex.test(url.pathname)) {
    return { 
      isValid: false, 
      error: 'Telegram URL must be in format: https://t.me/username' 
    };
  }

  // Convert telegram.me to t.me for consistency
  const sanitizedUrl = url.href.replace('telegram.me', 't.me');
  
  return { isValid: true, sanitizedUrl };
}

/**
 * Batch validate multiple social media URLs
 */
export function validateAllSocialUrls(socialLinks: {
  x?: string;
  discord?: string;
  telegram?: string;
}): { [K in keyof typeof socialLinks]?: SocialUrlValidationResult } {
  const results: { [K in keyof typeof socialLinks]?: SocialUrlValidationResult } = {};

  if (socialLinks.x) {
    results.x = validateSocialUrl(socialLinks.x, 'x');
  }
  
  if (socialLinks.discord) {
    results.discord = validateSocialUrl(socialLinks.discord, 'discord');
  }
  
  if (socialLinks.telegram) {
    results.telegram = validateSocialUrl(socialLinks.telegram, 'telegram');
  }

  return results;
}

/**
 * Get sanitized social links object with only valid URLs
 */
export function getSanitizedSocialLinks(socialLinks: {
  x?: string;
  discord?: string;
  telegram?: string;
}): { x?: string; discord?: string; telegram?: string } {
  const validationResults = validateAllSocialUrls(socialLinks);
  const sanitized: { x?: string; discord?: string; telegram?: string } = {};

  Object.entries(validationResults).forEach(([platform, result]) => {
    if (result?.isValid && result.sanitizedUrl) {
      if (platform === 'x') {
        sanitized.x = result.sanitizedUrl;
      } else if (platform === 'discord') {
        sanitized.discord = result.sanitizedUrl;
      } else if (platform === 'telegram') {
        sanitized.telegram = result.sanitizedUrl;
      }
    }
  });

  return sanitized;
}