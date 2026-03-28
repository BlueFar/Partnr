import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { 
  ConditionalSettingsProvider, 
  ConditionalRender, 
  SettingsTab,
  ModeratorBadge,
  PermissionWarning,
  UserTypeIndicator
} from './ConditionalSettingsRenderer';
import { ModeratorAuthContext } from '../../types/moderator';

describe('ConditionalSettingsRenderer Components', () => {
  const createMockAuthContext = (overrides: Partial<ModeratorAuthContext> = {}): ModeratorAuthContext => ({
    userType: 'moderator',
    userId: 'mod-123',
    projectId: 'project-123',
    permissions: {
      canEditAccountSettings: false,
      canEditPrivacySettings: false
    },
    ...overrides
  });

  describe('ConditionalRender Component', () => {
    it('should show only personal settings for moderator without permissions', () => {
      const authContext = createMockAuthContext();

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ConditionalRender show="always">
            <div data-testid="personal-settings">Personal Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_account_permission">
            <div data-testid="account-settings">Account Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_privacy_permission">
            <div data-testid="privacy-settings">Privacy Settings Content</div>
          </ConditionalRender>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByTestId('personal-settings')).toBeInTheDocument();
      expect(screen.queryByTestId('account-settings')).not.toBeInTheDocument();
      expect(screen.queryByTestId('privacy-settings')).not.toBeInTheDocument();
    });

    it('should show account settings when moderator has account permissions', () => {
      const authContext = createMockAuthContext({
        permissions: {
          canEditAccountSettings: true,
          canEditPrivacySettings: false
        }
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ConditionalRender show="always">
            <div data-testid="personal-settings">Personal Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_account_permission">
            <div data-testid="account-settings">Account Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_privacy_permission">
            <div data-testid="privacy-settings">Privacy Settings Content</div>
          </ConditionalRender>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByTestId('personal-settings')).toBeInTheDocument();
      expect(screen.getByTestId('account-settings')).toBeInTheDocument();
      expect(screen.queryByTestId('privacy-settings')).not.toBeInTheDocument();
    });

    it('should show privacy settings when moderator has privacy permissions', () => {
      const authContext = createMockAuthContext({
        permissions: {
          canEditAccountSettings: false,
          canEditPrivacySettings: true
        }
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ConditionalRender show="always">
            <div data-testid="personal-settings">Personal Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_account_permission">
            <div data-testid="account-settings">Account Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_privacy_permission">
            <div data-testid="privacy-settings">Privacy Settings Content</div>
          </ConditionalRender>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByTestId('personal-settings')).toBeInTheDocument();
      expect(screen.queryByTestId('account-settings')).not.toBeInTheDocument();
      expect(screen.getByTestId('privacy-settings')).toBeInTheDocument();
    });

    it('should show all settings when moderator has both permissions', () => {
      const authContext = createMockAuthContext({
        permissions: {
          canEditAccountSettings: true,
          canEditPrivacySettings: true
        }
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ConditionalRender show="always">
            <div data-testid="personal-settings">Personal Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_account_permission">
            <div data-testid="account-settings">Account Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_privacy_permission">
            <div data-testid="privacy-settings">Privacy Settings Content</div>
          </ConditionalRender>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByTestId('personal-settings')).toBeInTheDocument();
      expect(screen.getByTestId('account-settings')).toBeInTheDocument();
      expect(screen.getByTestId('privacy-settings')).toBeInTheDocument();
    });

    it('should show all settings for project leads', () => {
      const authContext = createMockAuthContext({
        userType: 'project_lead',
        userId: 'lead-123'
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ConditionalRender show="always">
            <div data-testid="personal-settings">Personal Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_account_permission">
            <div data-testid="account-settings">Account Settings Content</div>
          </ConditionalRender>
          <ConditionalRender show="with_privacy_permission">
            <div data-testid="privacy-settings">Privacy Settings Content</div>
          </ConditionalRender>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByTestId('personal-settings')).toBeInTheDocument();
      expect(screen.getByTestId('account-settings')).toBeInTheDocument();
      expect(screen.getByTestId('privacy-settings')).toBeInTheDocument();
    });
  });

  describe('SettingsTab Component', () => {
    it('should show access restricted message for restricted tabs', () => {
      const authContext = createMockAuthContext();

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <SettingsTab 
            title="Account Settings" 
            requiredPermission="account"
            description="Manage account details"
          >
            <div data-testid="account-content">Account content</div>
          </SettingsTab>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByText('Account Settings - Access Restricted')).toBeInTheDocument();
      expect(screen.getByText('You don\'t have permission to access this section. Contact your project administrator.')).toBeInTheDocument();
      expect(screen.queryByTestId('account-content')).not.toBeInTheDocument();
    });

    it('should show content when user has required permission', () => {
      const authContext = createMockAuthContext({
        permissions: {
          canEditAccountSettings: true,
          canEditPrivacySettings: false
        }
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <SettingsTab 
            title="Account Settings" 
            requiredPermission="account"
            description="Manage account details"
          >
            <div data-testid="account-content">Account content</div>
          </SettingsTab>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByText('Account Settings')).toBeInTheDocument();
      expect(screen.getByText('Manage account details')).toBeInTheDocument();
      expect(screen.getByTestId('account-content')).toBeInTheDocument();
      expect(screen.queryByText('Access Restricted')).not.toBeInTheDocument();
    });

    it('should show granted access indicator for moderators with permission', () => {
      const authContext = createMockAuthContext({
        permissions: {
          canEditAccountSettings: true,
          canEditPrivacySettings: false
        }
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <SettingsTab 
            title="Account Settings" 
            requiredPermission="account"
          >
            <div data-testid="account-content">Account content</div>
          </SettingsTab>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByText('Granted Access')).toBeInTheDocument();
    });
  });

  describe('ModeratorBadge Component', () => {
    it('should display badge for moderators', () => {
      const authContext = createMockAuthContext();

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ModeratorBadge />
        </ConditionalSettingsProvider>
      );

      expect(screen.getByText('Moderator')).toBeInTheDocument();
    });

    it('should not display badge for project leads', () => {
      const authContext = createMockAuthContext({
        userType: 'project_lead'
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ModeratorBadge />
        </ConditionalSettingsProvider>
      );

      expect(screen.queryByText('Moderator')).not.toBeInTheDocument();
    });
  });

  describe('PermissionWarning Component', () => {
    it('should show warning for moderators without required permission', () => {
      const authContext = createMockAuthContext();

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <PermissionWarning requiredPermission="account">
            <div data-testid="protected-content">Protected content</div>
          </PermissionWarning>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByText('Permission Required')).toBeInTheDocument();
      expect(screen.getByText(/You need account settings permission/)).toBeInTheDocument();
      expect(screen.queryByTestId('protected-content')).not.toBeInTheDocument();
    });

    it('should show content for moderators with required permission', () => {
      const authContext = createMockAuthContext({
        permissions: {
          canEditAccountSettings: true,
          canEditPrivacySettings: false
        }
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <PermissionWarning requiredPermission="account">
            <div data-testid="protected-content">Protected content</div>
          </PermissionWarning>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByTestId('protected-content')).toBeInTheDocument();
      expect(screen.queryByText('Permission Required')).not.toBeInTheDocument();
    });

    it('should show content for project leads without warnings', () => {
      const authContext = createMockAuthContext({
        userType: 'project_lead'
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <PermissionWarning requiredPermission="account">
            <div data-testid="protected-content">Protected content</div>
          </PermissionWarning>
        </ConditionalSettingsProvider>
      );

      expect(screen.getByTestId('protected-content')).toBeInTheDocument();
      expect(screen.queryByText('Permission Required')).not.toBeInTheDocument();
    });
  });

  describe('UserTypeIndicator Component', () => {
    it('should display moderator indicator for moderators', () => {
      const authContext = createMockAuthContext();

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <UserTypeIndicator />
        </ConditionalSettingsProvider>
      );

      expect(screen.getByText('Moderator')).toBeInTheDocument();
    });

    it('should display project lead indicator for project leads', () => {
      const authContext = createMockAuthContext({
        userType: 'project_lead'
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <UserTypeIndicator />
        </ConditionalSettingsProvider>
      );

      expect(screen.getByText('Project Lead')).toBeInTheDocument();
    });

    it('should handle icon-only display', () => {
      const authContext = createMockAuthContext();

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <UserTypeIndicator showText={false} />
        </ConditionalSettingsProvider>
      );

      expect(screen.queryByText('Moderator')).not.toBeInTheDocument();
      // SVG icon should still be present
      const container = document.querySelector('svg');
      expect(container).toBeInTheDocument();
    });
  });

  describe('Security and Edge Cases', () => {
    it('should handle missing permissions gracefully', () => {
      const authContext = createMockAuthContext({
        permissions: undefined
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ConditionalRender show="with_account_permission">
            <div data-testid="account-settings">Account Settings</div>
          </ConditionalRender>
        </ConditionalSettingsProvider>
      );

      expect(screen.queryByTestId('account-settings')).not.toBeInTheDocument();
    });

    it('should handle null permissions gracefully', () => {
      const authContext = {
        ...createMockAuthContext(),
        permissions: null as any
      };

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ConditionalRender show="with_account_permission">
            <div data-testid="account-settings">Account Settings</div>
          </ConditionalRender>
        </ConditionalSettingsProvider>
      );

      expect(screen.queryByTestId('account-settings')).not.toBeInTheDocument();
    });

    it('should prevent context usage outside provider', () => {
      // Mock console.error to avoid noise in test output
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

      expect(() => {
        render(<ConditionalRender show="always"><div>Test</div></ConditionalRender>);
      }).toThrow('useSettingsContext must be used within ConditionalSettingsProvider');

      consoleError.mockRestore();
    });

    it('should handle undefined permission properties', () => {
      const authContext = createMockAuthContext({
        permissions: {
          canEditAccountSettings: undefined as any,
          canEditPrivacySettings: undefined as any
        }
      });

      render(
        <ConditionalSettingsProvider authContext={authContext}>
          <ConditionalRender show="with_account_permission">
            <div data-testid="account-settings">Account Settings</div>
          </ConditionalRender>
          <ConditionalRender show="with_privacy_permission">
            <div data-testid="privacy-settings">Privacy Settings</div>
          </ConditionalRender>
        </ConditionalSettingsProvider>
      );

      // Undefined permissions should be treated as false
      expect(screen.queryByTestId('account-settings')).not.toBeInTheDocument();
      expect(screen.queryByTestId('privacy-settings')).not.toBeInTheDocument();
    });
  });
});