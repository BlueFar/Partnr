import { Timestamp } from 'firebase/firestore';

// Core moderator types
export interface ModeratorPermissions {
  canEditAccountSettings: boolean;
  canEditPrivacySettings: boolean;
}

export interface Moderator {
  id: string;
  email: string;
  displayName?: string;
  projectId: string;
  permissions: ModeratorPermissions;
  isActive: boolean;
  invitedAt: Timestamp;
  activatedAt?: Timestamp;
  invitedBy: string; // Project lead ID
  lastLoginAt?: Timestamp;
}

export interface ModeratorInvitation {
  id: string;
  email: string;
  projectId: string;
  projectName: string;
  invitedBy: string;
  invitedByName: string;
  token: string;
  expiresAt: Timestamp;
  used: boolean;
  createdAt: Timestamp;
}

// Authentication types
export type UserType = 'project_lead' | 'moderator';

export interface ModeratorAuthContext {
  userType: UserType;
  userId: string;
  email: string;
  displayName?: string;
  projectId?: string; // Required for moderators
  permissions?: ModeratorPermissions; // Only for moderators
}

export interface ModeratorSession {
  userId: string;
  email: string;
  userType: 'moderator';
  projectId: string;
  permissions: ModeratorPermissions;
  expiresAt: number; // Unix timestamp
}

// API request/response types
export interface ModeratorInvitationRequest {
  email: string;
  projectId: string;
  permissions: ModeratorPermissions;
}

export interface ModeratorInvitationResponse {
  success: boolean;
  invitationId?: string;
  error?: string;
}

export interface ModeratorSetupRequest {
  token: string;
  password: string;
  displayName?: string;
}

export interface ModeratorSetupResponse {
  success: boolean;
  moderator?: {
    id: string;
    email: string;
    projectId: string;
  };
  error?: string;
}

export interface ModeratorLoginRequest {
  email: string;
  password: string;
  honeypot?: string; // Hidden field for bot detection
}

export interface ModeratorLoginResponse {
  success: boolean;
  token?: string;
  moderator?: {
    id: string;
    email: string;
    projectId: string;
    permissions: ModeratorPermissions;
  };
  userType?: 'moderator';
  error?: string;
}

// Moderator activity logging
export interface ModeratorActivity {
  id: string;
  moderatorId: string;
  moderatorEmail: string;
  projectId: string;
  action: string;
  actionType: 'post_created' | 'message_sent' | 'settings_updated' | 'account_modified' | 'privacy_changed';
  timestamp: Timestamp;
  details: Record<string, unknown>;
  targetId?: string;
  ipAddress?: string;
  userAgent?: string;
}

// Permission management
export interface PermissionUpdateRequest {
  moderatorId: string;
  permissions: ModeratorPermissions;
}

export interface PermissionUpdateResponse {
  success: boolean;
  error?: string;
}

// Security types
export interface SecurityToken {
  token: string;
  type: 'invitation' | 'password_setup';
  expiresAt: Timestamp;
  used: boolean;
  metadata?: Record<string, unknown>;
}

export interface RateLimitInfo {
  allowed: boolean;
  remaining?: number;
  resetTime?: Date;
}

// Validation types
export interface ValidationResult {
  isValid: boolean;
  errors?: string[];
  error?: string;
}

export interface EmailValidationResult extends ValidationResult {}
export interface PasswordValidationResult extends ValidationResult {}
export interface TokenValidationResult extends ValidationResult {
  invitation?: ModeratorInvitation;
}

// Form types for components
export interface ModeratorInvitationFormData {
  email: string;
  canEditAccountSettings: boolean;
  canEditPrivacySettings: boolean;
  honeypot?: string; // Hidden field
}

export interface ModeratorSetupFormData {
  password: string;
  confirmPassword: string;
  displayName?: string;
  acceptTerms: boolean;
  honeypot?: string; // Hidden field
}

export interface ModeratorLoginFormData {
  email: string;
  password: string;
  honeypot?: string; // Hidden field
}

// Settings and UI types
export interface ConditionalSettingsProps {
  authContext: ModeratorAuthContext;
  children: React.ReactNode;
}

export interface ModeratorManagementProps {
  projectId: string;
  authContext: ModeratorAuthContext;
}

// Error types
export class ModeratorError extends Error {
  code: string;
  
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
    this.name = 'ModeratorError';
  }
}

export const ModeratorErrorCodes = {
  INVALID_EMAIL: 'INVALID_EMAIL',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_USED: 'TOKEN_USED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  MODERATOR_LIMIT_REACHED: 'MODERATOR_LIMIT_REACHED',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  PROJECT_NOT_FOUND: 'PROJECT_NOT_FOUND',
  MODERATOR_NOT_FOUND: 'MODERATOR_NOT_FOUND',
  MODERATOR_INACTIVE: 'MODERATOR_INACTIVE',
  HONEYPOT_TRIGGERED: 'HONEYPOT_TRIGGERED'
} as const;

export type ModeratorErrorCode = typeof ModeratorErrorCodes[keyof typeof ModeratorErrorCodes];