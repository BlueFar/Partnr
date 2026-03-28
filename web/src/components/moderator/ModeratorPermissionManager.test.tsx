import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ModeratorPermissionManager } from './ModeratorPermissionManager';

// Mock the moderator service
const mockModeratorService = {
  getModeratorPermissions: jest.fn(),
  updateModeratorPermissions: jest.fn(),
  validatePermissionUpdate: jest.fn()
};

jest.mock('../../services/moderatorService', () => ({
  ModeratorService: jest.fn().mockImplementation(() => mockModeratorService)
}));

// Mock auth hook
const mockUseAuth = jest.fn();
jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => mockUseAuth()
}));

describe('ModeratorPermissionManager', () => {
  const mockModerator = {
    id: 'mod-123',
    email: 'moderator@test.com',
    displayName: 'John Moderator',
    isActive: true,
    permissions: {
      canEditAccountSettings: true,
      canEditPrivacySettings: false
    }
  };

  const mockProps = {
    moderator: mockModerator,
    projectId: 'project-123',
    onPermissionsUpdated: jest.fn(),
    onError: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockModeratorService.validatePermissionUpdate.mockReturnValue({ isValid: true });
    mockModeratorService.updateModeratorPermissions.mockResolvedValue({ success: true });
    mockUseAuth.mockReturnValue({
      user: {
        userType: 'project_lead',
        userId: 'lead-123',
        projectId: 'project-123'
      }
    });
  });

  describe('1.8-UNIT-011: Permission Validation Logic', () => {
    it('should validate account settings permission changes', async () => {
      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const accountToggle = screen.getByRole('switch', { name: /account settings/i });
      expect(accountToggle).toBeChecked();

      await user.click(accountToggle);

      expect(mockModeratorService.validatePermissionUpdate).toHaveBeenCalledWith({
        moderatorId: 'mod-123',
        canEditAccountSettings: false,
        canEditPrivacySettings: false
      });
    });

    it('should validate privacy settings permission changes', async () => {
      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      expect(privacyToggle).not.toBeChecked();

      await user.click(privacyToggle);

      expect(mockModeratorService.validatePermissionUpdate).toHaveBeenCalledWith({
        moderatorId: 'mod-123',
        canEditAccountSettings: true,
        canEditPrivacySettings: true
      });
    });

    it('should reject invalid permission combinations', async () => {
      mockModeratorService.validatePermissionUpdate.mockReturnValue({
        isValid: false,
        error: 'Invalid permission combination'
      });

      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const accountToggle = screen.getByRole('switch', { name: /account settings/i });
      await user.click(accountToggle);

      await waitFor(() => {
        expect(screen.getByText('Invalid permission combination')).toBeInTheDocument();
      });

      // Should not call update service
      expect(mockModeratorService.updateModeratorPermissions).not.toHaveBeenCalled();
    });
  });

  describe('1.8-INT-010: Permission Update in Database', () => {
    it('should update permissions in database on toggle change', async () => {
      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      await user.click(privacyToggle);

      await waitFor(() => {
        expect(mockModeratorService.updateModeratorPermissions).toHaveBeenCalledWith({
          moderatorId: 'mod-123',
          projectId: 'project-123',
          permissions: {
            canEditAccountSettings: true,
            canEditPrivacySettings: true
          }
        });
      });

      expect(mockProps.onPermissionsUpdated).toHaveBeenCalledWith({
        moderatorId: 'mod-123',
        permissions: {
          canEditAccountSettings: true,
          canEditPrivacySettings: true
        }
      });
    });

    it('should handle database update failures', async () => {
      mockModeratorService.updateModeratorPermissions.mockResolvedValue({
        success: false,
        error: 'Database connection failed'
      });

      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      await user.click(privacyToggle);

      await waitFor(() => {
        expect(mockProps.onError).toHaveBeenCalledWith('Database connection failed');
      });

      // Should revert the toggle state
      expect(privacyToggle).not.toBeChecked();
    });
  });

  describe('1.8-INT-011: Permission Enforcement Middleware', () => {
    it('should only show permission controls to project leads', () => {
      render(<ModeratorPermissionManager {...mockProps} />);

      expect(screen.getByText(/manage permissions for/i)).toBeInTheDocument();
      expect(screen.getByRole('switch', { name: /account settings/i })).toBeInTheDocument();
      expect(screen.getByRole('switch', { name: /privacy settings/i })).toBeInTheDocument();
    });

    it('should hide permission controls from moderators', () => {
      mockUseAuth.mockReturnValue({
        user: {
          userType: 'moderator',
          userId: 'mod-456',
          projectId: 'project-123'
        }
      });

      render(<ModeratorPermissionManager {...mockProps} />);

      expect(screen.getByText(/insufficient permissions/i)).toBeInTheDocument();
      expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });

    it('should prevent cross-project access', () => {
      mockUseAuth.mockReturnValue({
        user: {
          userType: 'project_lead',
          userId: 'lead-456',
          projectId: 'different-project-456' // Different project
        }
      });

      render(<ModeratorPermissionManager {...mockProps} />);

      expect(screen.getByText(/access denied/i)).toBeInTheDocument();
      expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });
  });

  describe('Permission Display and State Management', () => {
    it('should display current permission state correctly', () => {
      render(<ModeratorPermissionManager {...mockProps} />);

      const accountToggle = screen.getByRole('switch', { name: /account settings/i });
      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });

      expect(accountToggle).toBeChecked();
      expect(privacyToggle).not.toBeChecked();

      // Should show descriptive text
      expect(screen.getByText(/can edit account settings/i)).toBeInTheDocument();
      expect(screen.getByText(/cannot edit privacy settings/i)).toBeInTheDocument();
    });

    it('should update UI state immediately on toggle', async () => {
      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      expect(privacyToggle).not.toBeChecked();

      await user.click(privacyToggle);

      // Should update immediately (optimistic update)
      expect(privacyToggle).toBeChecked();
      expect(screen.getByText(/can edit privacy settings/i)).toBeInTheDocument();
    });

    it('should show loading state during permission updates', async () => {
      // Mock delayed response
      mockModeratorService.updateModeratorPermissions.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({ success: true }), 100))
      );

      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      await user.click(privacyToggle);

      expect(screen.getByText(/updating permissions/i)).toBeInTheDocument();
      expect(privacyToggle).toBeDisabled();
    });
  });

  describe('Bulk Permission Operations', () => {
    it('should allow granting all permissions at once', async () => {
      const moderatorWithNoPerms = {
        ...mockModerator,
        permissions: {
          canEditAccountSettings: false,
          canEditPrivacySettings: false
        }
      };

      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} moderator={moderatorWithNoPerms} />);

      const grantAllButton = screen.getByRole('button', { name: /grant all permissions/i });
      await user.click(grantAllButton);

      await waitFor(() => {
        expect(mockModeratorService.updateModeratorPermissions).toHaveBeenCalledWith({
          moderatorId: 'mod-123',
          projectId: 'project-123',
          permissions: {
            canEditAccountSettings: true,
            canEditPrivacySettings: true
          }
        });
      });
    });

    it('should allow revoking all permissions at once', async () => {
      const moderatorWithAllPerms = {
        ...mockModerator,
        permissions: {
          canEditAccountSettings: true,
          canEditPrivacySettings: true
        }
      };

      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} moderator={moderatorWithAllPerms} />);

      const revokeAllButton = screen.getByRole('button', { name: /revoke all permissions/i });
      await user.click(revokeAllButton);

      // Should show confirmation dialog
      expect(screen.getByText(/are you sure/i)).toBeInTheDocument();
      
      const confirmButton = screen.getByRole('button', { name: /confirm/i });
      await user.click(confirmButton);

      await waitFor(() => {
        expect(mockModeratorService.updateModeratorPermissions).toHaveBeenCalledWith({
          moderatorId: 'mod-123',
          projectId: 'project-123',
          permissions: {
            canEditAccountSettings: false,
            canEditPrivacySettings: false
          }
        });
      });
    });
  });

  describe('Permission History and Audit', () => {
    it('should display permission change history', async () => {
      const propsWithHistory = {
        ...mockProps,
        showHistory: true
      };

      mockModeratorService.getPermissionHistory = jest.fn().mockResolvedValue([
        {
          id: 'change-1',
          timestamp: new Date('2025-01-10T10:00:00Z'),
          changedBy: 'lead-123',
          changes: { canEditAccountSettings: { from: false, to: true } }
        }
      ]);

      render(<ModeratorPermissionManager {...propsWithHistory} />);

      await waitFor(() => {
        expect(screen.getByText(/permission history/i)).toBeInTheDocument();
        expect(screen.getByText(/account settings: disabled → enabled/i)).toBeInTheDocument();
      });
    });

    it('should log permission changes for audit trail', async () => {
      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      await user.click(privacyToggle);

      await waitFor(() => {
        expect(mockModeratorService.logPermissionChange).toHaveBeenCalledWith({
          moderatorId: 'mod-123',
          projectId: 'project-123',
          changedBy: 'lead-123',
          changes: {
            canEditPrivacySettings: { from: false, to: true }
          },
          timestamp: expect.any(Date)
        });
      });
    });
  });

  describe('Error Handling and Recovery', () => {
    it('should handle network errors gracefully', async () => {
      mockModeratorService.updateModeratorPermissions.mockRejectedValue(
        new Error('Network error')
      );

      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      await user.click(privacyToggle);

      await waitFor(() => {
        expect(screen.getByText(/network error occurred/i)).toBeInTheDocument();
        expect(mockProps.onError).toHaveBeenCalledWith('Network error occurred. Please try again.');
      });

      // Should revert the toggle state
      expect(privacyToggle).not.toBeChecked();
    });

    it('should provide retry mechanism for failed updates', async () => {
      mockModeratorService.updateModeratorPermissions
        .mockRejectedValueOnce(new Error('Temporary error'))
        .mockResolvedValueOnce({ success: true });

      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      await user.click(privacyToggle);

      await waitFor(() => {
        expect(screen.getByText(/temporary error/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument();
      });

      const retryButton = screen.getByRole('button', { name: /retry/i });
      await user.click(retryButton);

      await waitFor(() => {
        expect(mockModeratorService.updateModeratorPermissions).toHaveBeenCalledTimes(2);
        expect(screen.queryByText(/temporary error/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels and descriptions', () => {
      render(<ModeratorPermissionManager {...mockProps} />);

      const accountToggle = screen.getByRole('switch', { name: /account settings/i });
      expect(accountToggle).toHaveAttribute('aria-describedby');
      expect(screen.getByText(/allows moderator to edit account settings/i)).toBeInTheDocument();

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      expect(privacyToggle).toHaveAttribute('aria-describedby');
      expect(screen.getByText(/allows moderator to edit privacy settings/i)).toBeInTheDocument();
    });

    it('should support keyboard navigation', async () => {
      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      // Tab to first toggle
      await user.tab();
      const accountToggle = screen.getByRole('switch', { name: /account settings/i });
      expect(accountToggle).toHaveFocus();

      // Space to toggle
      await user.keyboard(' ');
      expect(accountToggle).not.toBeChecked();

      // Tab to second toggle
      await user.tab();
      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      expect(privacyToggle).toHaveFocus();
    });

    it('should announce permission changes to screen readers', async () => {
      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const privacyToggle = screen.getByRole('switch', { name: /privacy settings/i });
      await user.click(privacyToggle);

      await waitFor(() => {
        expect(screen.getByRole('status')).toHaveTextContent(
          /privacy settings permission enabled for john moderator/i
        );
      });
    });
  });

  describe('Security Validations', () => {
    it('should prevent unauthorized permission modifications', () => {
      // Mock user without proper authorization
      mockUseAuth.mockReturnValue({
        user: {
          userType: 'moderator',
          userId: 'mod-456',
          projectId: 'project-123'
        }
      });

      render(<ModeratorPermissionManager {...mockProps} />);

      expect(screen.queryByRole('switch')).not.toBeInTheDocument();
      expect(screen.getByText(/insufficient permissions/i)).toBeInTheDocument();
    });

    it('should validate permission requests server-side', async () => {
      mockModeratorService.validatePermissionUpdate.mockReturnValue({
        isValid: false,
        error: 'Server-side validation failed'
      });

      const user = userEvent.setup();
      render(<ModeratorPermissionManager {...mockProps} />);

      const accountToggle = screen.getByRole('switch', { name: /account settings/i });
      await user.click(accountToggle);

      expect(screen.getByText('Server-side validation failed')).toBeInTheDocument();
      expect(mockModeratorService.updateModeratorPermissions).not.toHaveBeenCalled();
    });

    it('should sanitize moderator data before display', () => {
      const moderatorWithMaliciousData = {
        ...mockModerator,
        displayName: '<script>alert("xss")</script>Malicious User',
        email: 'malicious<script>@test.com'
      };

      render(<ModeratorPermissionManager {...mockProps} moderator={moderatorWithMaliciousData} />);

      // Should display sanitized data
      expect(screen.getByText('scriptMalicious User')).toBeInTheDocument();
      expect(screen.queryByText('<script>')).not.toBeInTheDocument();
    });
  });
});