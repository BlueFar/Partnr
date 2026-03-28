import { ModeratorService } from './moderatorService';
import * as moderatorSecurity from '../utils/moderatorSecurity';

// Mock the security utilities
jest.mock('../utils/moderatorSecurity');
const mockModeratorSecurity = moderatorSecurity as jest.Mocked<typeof moderatorSecurity>;

// Mock Firebase (hoisted)
jest.mock('firebase/auth', () => ({
  getAuth: () => ({
    currentUser: { uid: 'test-project-lead-id' }
  })
}));

jest.mock('firebase/firestore', () => ({
  getFirestore: () => ({
    collection: jest.fn(),
    doc: jest.fn(),
    batch: jest.fn(() => ({
      set: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      commit: jest.fn().mockResolvedValue(undefined)
    }))
  }),
  collection: jest.fn(),
  doc: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  getDocs: jest.fn(),
  getDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  serverTimestamp: jest.fn(() => new Date())
}));

describe('ModeratorService', () => {
  let service: ModeratorService;
  
  beforeEach(() => {
    jest.clearAllMocks();
    service = new ModeratorService();
    
    // Setup default mocks
    mockModeratorSecurity.validateEmailFormat.mockReturnValue(true);
    mockModeratorSecurity.generateSecureInvitationToken.mockReturnValue('secure-token-123');
    mockModeratorSecurity.validatePasswordStrength.mockReturnValue({ isValid: true, errors: [] });
    mockModeratorSecurity.rateLimitCheck.mockResolvedValue({ allowed: true, remaining: 9 });
    mockModeratorSecurity.verifyModeratorPassword = jest.fn().mockResolvedValue(true);
  });

  describe('1.8-UNIT-001: validateEmailFormat', () => {
    it('should validate correct email formats', () => {
      mockModeratorSecurity.validateEmailFormat.mockReturnValue(true);
      
      const result = service.validateInvitationEmail('test@example.com');
      
      expect(result.isValid).toBe(true);
      expect(mockModeratorSecurity.validateEmailFormat).toHaveBeenCalledWith('test@example.com');
    });

    it('should reject invalid email formats', () => {
      mockModeratorSecurity.validateEmailFormat.mockReturnValue(false);
      
      const result = service.validateInvitationEmail('invalid-email');
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid email format');
    });

    it('should reject empty email', () => {
      const result = service.validateInvitationEmail('');
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Email is required');
    });
  });

  describe('1.8-UNIT-002: enforceModeratorLimit', () => {
    it('should allow invitation when under limit', async () => {
      const firestore = require('firebase/firestore');
      const mockModerators = { size: 2 };
      const mockCollectionRef = {
        where: jest.fn().mockReturnThis(),
        get: jest.fn().mockResolvedValue(mockModerators)
      };
      firestore.collection.mockReturnValue(mockCollectionRef);

      const result = await service.checkModeratorLimit('project-123');
      
      expect(result.canInvite).toBe(true);
      expect(result.currentCount).toBe(2);
      expect(result.limit).toBe(3);
    });

    it('should reject invitation when at limit', async () => {
      const firestore = require('firebase/firestore');
      const mockModerators = { size: 3 };
      const mockCollectionRef = {
        where: jest.fn().mockReturnThis(),
        get: jest.fn().mockResolvedValue(mockModerators)
      };
      firestore.collection.mockReturnValue(mockCollectionRef);

      const result = await service.checkModeratorLimit('project-123');
      
      expect(result.canInvite).toBe(false);
      expect(result.currentCount).toBe(3);
      expect(result.error).toBe('Maximum moderator limit (3) reached');
    });
  });

  describe('1.8-UNIT-003: generateSecureToken', () => {
    it('should generate cryptographically secure token', () => {
      const mockToken = 'secure-random-token-123';
      mockModeratorSecurity.generateSecureInvitationToken.mockReturnValue(mockToken);

      const token = service.generateInvitationToken();

      expect(token).toBe(mockToken);
      expect(mockModeratorSecurity.generateSecureInvitationToken).toHaveBeenCalled();
    });

    it('should generate unique tokens for multiple calls', () => {
      mockModeratorSecurity.generateSecureInvitationToken
        .mockReturnValueOnce('token-1')
        .mockReturnValueOnce('token-2');

      const token1 = service.generateInvitationToken();
      const token2 = service.generateInvitationToken();

      expect(token1).not.toBe(token2);
    });
  });

  describe('1.8-UNIT-004: validateTokenExpiration', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date('2025-01-10T12:00:00Z'));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should accept valid non-expired token', () => {
      const validToken = {
        token: 'valid-token',
        expiresAt: new Date('2025-01-10T13:00:00Z'), // 1 hour in future
        used: false
      };

      const result = service.validateInvitationToken(validToken);

      expect(result.isValid).toBe(true);
    });

    it('should reject expired token', () => {
      const expiredToken = {
        token: 'expired-token',
        expiresAt: new Date('2025-01-10T11:00:00Z'), // 1 hour in past
        used: false
      };

      const result = service.validateInvitationToken(expiredToken);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invitation token has expired');
    });

    it('should reject already used token', () => {
      const usedToken = {
        token: 'used-token',
        expiresAt: new Date('2025-01-10T13:00:00Z'),
        used: true
      };

      const result = service.validateInvitationToken(usedToken);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invitation token has already been used');
    });
  });

  describe('1.8-UNIT-005: passwordStrengthValidation', () => {
    it('should accept strong password', () => {
      const strongPassword = 'StrongP@ssw0rd123!';
      mockModeratorSecurity.validatePasswordStrength.mockReturnValue({
        isValid: true,
        errors: []
      });

      const result = service.validateModeratorPassword(strongPassword);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject weak password', () => {
      const weakPassword = 'weak';
      mockModeratorSecurity.validatePasswordStrength.mockReturnValue({
        isValid: false,
        errors: [
          'Password must be at least 12 characters long',
          'Password must contain uppercase letters',
          'Password must contain numbers',
          'Password must contain special characters'
        ]
      });

      const result = service.validateModeratorPassword(weakPassword);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 12 characters long');
      expect(result.errors).toContain('Password must contain uppercase letters');
    });
  });

  describe('1.8-UNIT-006: oneTimeTokenValidation', () => {
    it('should validate setup token for first use', () => {
      const setupToken = {
        token: 'setup-token-123',
        type: 'password_setup' as const,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
        used: false
      };

      const result = service.validateSetupToken(setupToken);

      expect(result.isValid).toBe(true);
    });

    it('should reject setup token after first use', () => {
      const usedSetupToken = {
        token: 'used-setup-token',
        type: 'password_setup' as const,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        used: true
      };

      const result = service.validateSetupToken(usedSetupToken);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Setup token has already been used');
    });

    it('should reject wrong token type', () => {
      const wrongTypeToken = {
        token: 'wrong-type-token',
        type: 'invitation' as const,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        used: false
      };

      const result = service.validateSetupToken(wrongTypeToken);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid token type for setup');
    });
  });

  describe('1.8-UNIT-007: authenticateModeratorCredentials', () => {
    it('should authenticate valid moderator credentials', async () => {
      const firestore = require('firebase/firestore');
      const credentials = {
        email: 'moderator@test.com',
        password: 'ValidP@ssw0rd123!'
      };

      const mockModerator = {
        id: 'mod-123',
        email: 'moderator@test.com',
        projectId: 'project-123',
        isActive: true,
        permissions: { canEditAccountSettings: true, canEditPrivacySettings: false }
      };

      mockModeratorSecurity.verifyModeratorPassword.mockResolvedValue(true);
      const mockDoc = { exists: () => true, data: () => mockModerator };
      const mockCollectionRef = {
        where: jest.fn().mockReturnThis(),
        get: jest.fn().mockResolvedValue({ empty: false, docs: [mockDoc] })
      };
      firestore.collection.mockReturnValue(mockCollectionRef);

      const result = await service.authenticateModerator(credentials);

      expect(result.success).toBe(true);
      expect(result.moderator).toEqual(mockModerator);
      expect(result.userType).toBe('moderator');
    });

    it('should reject invalid credentials', async () => {
      const credentials = {
        email: 'moderator@test.com',
        password: 'WrongPassword'
      };

      mockModeratorSecurity.verifyModeratorPassword.mockResolvedValue(false);

      const result = await service.authenticateModerator(credentials);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Invalid credentials');
    });

    it('should reject inactive moderator', async () => {
      const firestore = require('firebase/firestore');
      const credentials = {
        email: 'inactive@test.com',
        password: 'ValidP@ssw0rd123!'
      };

      const mockInactiveModerator = {
        id: 'mod-456',
        email: 'inactive@test.com',
        projectId: 'project-123',
        isActive: false,
        permissions: { canEditAccountSettings: false, canEditPrivacySettings: false }
      };

      mockModeratorSecurity.verifyModeratorPassword.mockResolvedValue(true);
      const mockDoc = { exists: () => true, data: () => mockInactiveModerator };
      const mockCollectionRef = {
        where: jest.fn().mockReturnThis(),
        get: jest.fn().mockResolvedValue({ empty: false, docs: [mockDoc] })
      };
      firestore.collection.mockReturnValue(mockCollectionRef);

      const result = await service.authenticateModerator(credentials);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Moderator account is inactive');
    });
  });

  describe('1.8-UNIT-008: returnProperUserType', () => {
    it('should return correct JWT payload for moderator', async () => {
      const moderator = {
        id: 'mod-123',
        email: 'moderator@test.com',
        projectId: 'project-123',
        permissions: { canEditAccountSettings: true, canEditPrivacySettings: false }
      };

      const jwtPayload = service.createModeratorJWTPayload(moderator);

      expect(jwtPayload).toEqual({
        userId: 'mod-123',
        email: 'moderator@test.com',
        userType: 'moderator',
        projectId: 'project-123',
        permissions: { canEditAccountSettings: true, canEditPrivacySettings: false },
        iat: expect.any(Number),
        exp: expect.any(Number)
      });
      
      // Verify 30-minute expiration
      const expirationMinutes = (jwtPayload.exp - jwtPayload.iat) / 60;
      expect(expirationMinutes).toBe(30);
    });
  });

  describe('1.8-UNIT-011: permissionValidationLogic', () => {
    it('should validate account settings permission change', () => {
      const permissionUpdate = {
        moderatorId: 'mod-123',
        canEditAccountSettings: true,
        canEditPrivacySettings: false
      };

      const result = service.validatePermissionUpdate(permissionUpdate);

      expect(result.isValid).toBe(true);
    });

    it('should validate privacy settings permission change', () => {
      const permissionUpdate = {
        moderatorId: 'mod-123',
        canEditAccountSettings: false,
        canEditPrivacySettings: true
      };

      const result = service.validatePermissionUpdate(permissionUpdate);

      expect(result.isValid).toBe(true);
    });

    it('should allow both permissions to be granted', () => {
      const permissionUpdate = {
        moderatorId: 'mod-123',
        canEditAccountSettings: true,
        canEditPrivacySettings: true
      };

      const result = service.validatePermissionUpdate(permissionUpdate);

      expect(result.isValid).toBe(true);
    });

    it('should allow both permissions to be revoked', () => {
      const permissionUpdate = {
        moderatorId: 'mod-123',
        canEditAccountSettings: false,
        canEditPrivacySettings: false
      };

      const result = service.validatePermissionUpdate(permissionUpdate);

      expect(result.isValid).toBe(true);
    });

    it('should reject invalid permission keys', () => {
      const invalidPermissionUpdate = {
        moderatorId: 'mod-123',
        canEditAccountSettings: true,
        canDeleteUsers: true // Invalid permission
      } as any;

      const result = service.validatePermissionUpdate(invalidPermissionUpdate);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid permission keys provided');
    });
  });

  describe('1.8-UNIT-012: actionAttributionLogic', () => {
    it('should attribute moderator action to project', () => {
      const moderatorAction = {
        moderatorId: 'mod-123',
        projectId: 'project-123',
        action: 'post_created',
        targetId: 'post-456'
      };

      const attribution = service.getActionAttribution(moderatorAction);

      expect(attribution.publicAuthor).toBe('project-123');
      expect(attribution.internalAuthor).toBe('mod-123');
      expect(attribution.showModeratorToExternal).toBe(false);
    });

    it('should maintain moderator identity for internal logs', () => {
      const moderatorAction = {
        moderatorId: 'mod-123',
        projectId: 'project-123',
        action: 'settings_updated',
        targetId: 'settings-789'
      };

      const attribution = service.getActionAttribution(moderatorAction);

      expect(attribution.internalAuthor).toBe('mod-123');
      expect(attribution.logModeratorId).toBe('mod-123');
    });
  });

  describe('1.8-UNIT-013: permissionVisibilityFiltering', () => {
    it('should filter out permission details from moderator view', () => {
      const moderatorData = {
        id: 'mod-123',
        email: 'moderator@test.com',
        projectId: 'project-123',
        permissions: { canEditAccountSettings: true, canEditPrivacySettings: false },
        isActive: true
      };

      const filteredData = service.filterModeratorViewData(moderatorData);

      expect(filteredData).toEqual({
        id: 'mod-123',
        email: 'moderator@test.com',
        projectId: 'project-123',
        isActive: true
        // permissions should be filtered out
      });
      expect(filteredData.permissions).toBeUndefined();
    });
  });

  describe('1.8-UNIT-014: accessControlValidation', () => {
    it('should deny moderator access to moderator management', () => {
      const moderatorUser = {
        userType: 'moderator' as const,
        userId: 'mod-123',
        projectId: 'project-123'
      };

      const result = service.validateModeratorManagementAccess(moderatorUser);

      expect(result.hasAccess).toBe(false);
      expect(result.error).toBe('Moderators cannot manage other moderators');
    });

    it('should allow project lead access to moderator management', () => {
      const projectLeadUser = {
        userType: 'project_lead' as const,
        userId: 'lead-123',
        projectId: 'project-123'
      };

      const result = service.validateModeratorManagementAccess(projectLeadUser);

      expect(result.hasAccess).toBe(true);
    });
  });

  describe('1.8-UNIT-015: logFilteringDisplayLogic', () => {
    it('should format logs for moderator view', () => {
      const rawLogs = [
        {
          id: 'log-1',
          moderatorId: 'mod-123',
          moderatorEmail: 'mod@test.com',
          action: 'post_created',
          timestamp: new Date('2025-01-10T12:00:00Z'),
          details: { postId: 'post-123', title: 'Test Post' }
        },
        {
          id: 'log-2',
          moderatorId: 'mod-456',
          moderatorEmail: 'mod2@test.com',
          action: 'settings_updated',
          timestamp: new Date('2025-01-10T11:00:00Z'),
          details: { section: 'account' }
        }
      ];

      const formattedLogs = service.formatLogsForModeratorView(rawLogs);

      expect(formattedLogs).toHaveLength(2);
      expect(formattedLogs[0]).toEqual({
        id: 'log-1',
        action: 'post_created',
        timestamp: new Date('2025-01-10T12:00:00Z'),
        details: { postId: 'post-123', title: 'Test Post' },
        moderatorEmail: 'mod@test.com' // Email shown but not ID
      });
    });

    it('should format logs for project lead view with moderator identification', () => {
      const rawLogs = [
        {
          id: 'log-1',
          moderatorId: 'mod-123',
          moderatorEmail: 'mod@test.com',
          action: 'post_created',
          timestamp: new Date('2025-01-10T12:00:00Z'),
          details: { postId: 'post-123', title: 'Test Post' }
        }
      ];

      const formattedLogs = service.formatLogsForProjectLeadView(rawLogs);

      expect(formattedLogs[0]).toEqual({
        id: 'log-1',
        moderatorId: 'mod-123',
        moderatorEmail: 'mod@test.com',
        action: 'post_created',
        timestamp: new Date('2025-01-10T12:00:00Z'),
        details: { postId: 'post-123', title: 'Test Post' }
      });
    });
  });

  describe('1.8-UNIT-016: accessRevocationLogic', () => {
    it('should immediately revoke moderator access', async () => {
      const firestore = require('firebase/firestore');
      const mockBatch = {
        update: jest.fn(),
        delete: jest.fn(),
        commit: jest.fn().mockResolvedValue(undefined)
      };
      firestore.getFirestore().batch.mockReturnValue(mockBatch);

      const result = await service.revokeModerator('mod-123', 'project-123');

      expect(result.success).toBe(true);
      expect(mockBatch.update).toHaveBeenCalled();
      expect(mockBatch.commit).toHaveBeenCalled();
    });

    it('should prevent project lead from adding themselves as moderator', () => {
      const selfInvitation = {
        projectLeadEmail: 'lead@test.com',
        invitationEmail: 'lead@test.com',
        projectId: 'project-123'
      };

      const result = service.validateInvitation(selfInvitation);

      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Project leads cannot invite themselves as moderators');
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce rate limiting for invitations', async () => {
      mockModeratorSecurity.rateLimitCheck.mockResolvedValue({
        allowed: false,
        remaining: 0,
        resetTime: new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
      });

      const result = await service.checkInvitationRateLimit('project-123');

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should allow invitations when under rate limit', async () => {
      mockModeratorSecurity.rateLimitCheck.mockResolvedValue({
        allowed: true,
        remaining: 5
      });

      const result = await service.checkInvitationRateLimit('project-123');

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(5);
    });
  });
});