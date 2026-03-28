import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ModeratorSetupPage } from './ModeratorSetupPage';

// Mock the moderator service
const mockModeratorService = {
  validateSetupToken: jest.fn(),
  validateModeratorPassword: jest.fn(),
  completeModeratorSetup: jest.fn()
};

jest.mock('../../services/moderatorService', () => ({
  ModeratorService: jest.fn().mockImplementation(() => mockModeratorService)
}));

// Mock React Hook Form
jest.mock('react-hook-form', () => ({
  useForm: () => ({
    register: jest.fn((name) => ({ name, onChange: jest.fn(), onBlur: jest.fn(), ref: jest.fn() })),
    handleSubmit: jest.fn((fn) => (e) => {
      e.preventDefault();
      fn({ 
        password: 'StrongP@ssw0rd123!',
        confirmPassword: 'StrongP@ssw0rd123!'
      });
    }),
    formState: { errors: {}, isSubmitting: false },
    setError: jest.fn(),
    watch: jest.fn(() => 'StrongP@ssw0rd123!')
  })
}));

// Mock router
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => ({
    get: jest.fn((key) => key === 'token' ? 'valid-setup-token-123' : null)
  })
}));

describe('ModeratorSetupPage', () => {
  const mockInvitation = {
    token: 'valid-setup-token-123',
    email: 'newmoderator@test.com',
    projectId: 'project-123',
    projectName: 'Test Project',
    invitedBy: 'Project Lead',
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours from now
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockModeratorService.validateSetupToken.mockResolvedValue({
      isValid: true,
      invitation: mockInvitation
    });
    mockModeratorService.validateModeratorPassword.mockReturnValue({
      isValid: true,
      errors: []
    });
    mockModeratorService.completeModeratorSetup.mockResolvedValue({
      success: true,
      moderator: {
        id: 'mod-123',
        email: 'newmoderator@test.com'
      }
    });
  });

  describe('1.8-UNIT-005: Password Strength Validation', () => {
    it('should validate strong passwords', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByText(/set up your moderator account/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      await user.type(passwordInput, 'StrongP@ssw0rd123!');

      expect(mockModeratorService.validateModeratorPassword).toHaveBeenCalledWith('StrongP@ssw0rd123!');
      expect(screen.queryByText(/password is too weak/i)).not.toBeInTheDocument();
    });

    it('should reject weak passwords', async () => {
      mockModeratorService.validateModeratorPassword.mockReturnValue({
        isValid: false,
        errors: [
          'Password must be at least 12 characters long',
          'Password must contain uppercase letters',
          'Password must contain special characters'
        ]
      });

      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      await user.type(passwordInput, 'weak');

      await waitFor(() => {
        expect(screen.getByText(/password must be at least 12 characters long/i)).toBeInTheDocument();
        expect(screen.getByText(/password must contain uppercase letters/i)).toBeInTheDocument();
        expect(screen.getByText(/password must contain special characters/i)).toBeInTheDocument();
      });
    });
  });

  describe('1.8-UNIT-006: One-Time Token Validation', () => {
    it('should validate setup token on page load', async () => {
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(mockModeratorService.validateSetupToken).toHaveBeenCalledWith('valid-setup-token-123');
      });

      expect(screen.getByText('Test Project')).toBeInTheDocument();
      expect(screen.getByText('newmoderator@test.com')).toBeInTheDocument();
    });

    it('should handle expired tokens', async () => {
      mockModeratorService.validateSetupToken.mockResolvedValue({
        isValid: false,
        error: 'Setup token has expired'
      });

      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByText(/setup token has expired/i)).toBeInTheDocument();
        expect(screen.getByText(/request a new invitation/i)).toBeInTheDocument();
      });

      expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
    });

    it('should handle already used tokens', async () => {
      mockModeratorService.validateSetupToken.mockResolvedValue({
        isValid: false,
        error: 'Setup token has already been used'
      });

      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByText(/setup token has already been used/i)).toBeInTheDocument();
      });
    });

    it('should handle missing tokens', async () => {
      // Mock missing token
      jest.doMock('next/navigation', () => ({
        useSearchParams: () => ({
          get: jest.fn(() => null)
        })
      }));

      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByText(/invalid setup link/i)).toBeInTheDocument();
      });
    });
  });

  describe('1.8-INT-005: Password Setup with Database', () => {
    it('should complete moderator setup workflow', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByText(/set up your moderator account/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const submitButton = screen.getByRole('button', { name: /complete setup/i });

      await user.type(passwordInput, 'StrongP@ssw0rd123!');
      await user.type(confirmPasswordInput, 'StrongP@ssw0rd123!');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockModeratorService.completeModeratorSetup).toHaveBeenCalledWith({
          token: 'valid-setup-token-123',
          password: 'StrongP@ssw0rd123!',
          email: 'newmoderator@test.com',
          projectId: 'project-123'
        });
      });

      expect(screen.getByText(/account setup complete/i)).toBeInTheDocument();
      expect(mockPush).toHaveBeenCalledWith('/auth/login?message=setup-complete');
    });

    it('should handle password mismatch', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);

      await user.type(passwordInput, 'StrongP@ssw0rd123!');
      await user.type(confirmPasswordInput, 'DifferentP@ssw0rd456!');

      expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /complete setup/i })).toBeDisabled();
    });

    it('should handle setup failure', async () => {
      mockModeratorService.completeModeratorSetup.mockResolvedValue({
        success: false,
        error: 'Email already exists as project lead'
      });

      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const submitButton = screen.getByRole('button', { name: /complete setup/i });

      await user.type(passwordInput, 'StrongP@ssw0rd123!');
      await user.type(confirmPasswordInput, 'StrongP@ssw0rd123!');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Email already exists as project lead')).toBeInTheDocument();
      });
    });
  });

  describe('1.8-E2E-002: Password Setup Journey', () => {
    it('should complete full password setup user journey', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      // Wait for token validation and invitation display
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument();
        expect(screen.getByText('newmoderator@test.com')).toBeInTheDocument();
        expect(screen.getByText('Project Lead')).toBeInTheDocument();
      });

      // Fill password form
      const passwordInput = screen.getByLabelText(/^password$/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);

      await user.type(passwordInput, 'MySecureP@ssw0rd123!');
      await user.type(confirmPasswordInput, 'MySecureP@ssw0rd123!');

      // Submit form
      const submitButton = screen.getByRole('button', { name: /complete setup/i });
      await user.click(submitButton);

      // Should show loading state
      expect(screen.getByText(/setting up your account/i)).toBeInTheDocument();
      expect(submitButton).toBeDisabled();

      // Should complete and redirect
      await waitFor(() => {
        expect(screen.getByText(/account setup complete/i)).toBeInTheDocument();
        expect(mockPush).toHaveBeenCalledWith('/auth/login?message=setup-complete');
      });
    });
  });

  describe('Security Features', () => {
    it('should display password strength indicator', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);

      // Weak password
      await user.type(passwordInput, 'weak');
      expect(screen.getByText(/weak/i)).toBeInTheDocument();
      expect(screen.getByTestId('strength-indicator')).toHaveClass('strength-weak');

      // Strong password
      await user.clear(passwordInput);
      await user.type(passwordInput, 'StrongP@ssw0rd123!');
      expect(screen.getByText(/strong/i)).toBeInTheDocument();
      expect(screen.getByTestId('strength-indicator')).toHaveClass('strength-strong');
    });

    it('should include honeypot field', () => {
      render(<ModeratorSetupPage />);

      const honeypotField = screen.getByTestId('honeypot-username');
      expect(honeypotField).toBeInTheDocument();
      expect(honeypotField).toHaveStyle({ display: 'none' });
    });

    it('should prevent password visibility in browser history', () => {
      render(<ModeratorSetupPage />);

      const passwordInput = screen.getByLabelText(/^password$/i);
      expect(passwordInput).toHaveAttribute('autoComplete', 'new-password');
      expect(passwordInput).toHaveAttribute('data-lpignore', 'true'); // LastPass ignore
    });

    it('should enforce token single use', async () => {
      mockModeratorService.completeModeratorSetup.mockResolvedValue({
        success: true,
        moderator: { id: 'mod-123', email: 'test@example.com' }
      });

      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      // Complete setup
      const passwordInput = screen.getByLabelText(/^password$/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const submitButton = screen.getByRole('button', { name: /complete setup/i });

      await user.type(passwordInput, 'StrongP@ssw0rd123!');
      await user.type(confirmPasswordInput, 'StrongP@ssw0rd123!');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockModeratorService.completeModeratorSetup).toHaveBeenCalledWith(
          expect.objectContaining({
            markTokenAsUsed: true
          })
        );
      });
    });
  });

  describe('Form Validation', () => {
    it('should validate required fields', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /complete setup/i })).toBeInTheDocument();
      });

      const submitButton = screen.getByRole('button', { name: /complete setup/i });
      await user.click(submitButton);

      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      expect(screen.getByText(/please confirm your password/i)).toBeInTheDocument();
    });

    it('should validate minimum password length during typing', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      await user.type(passwordInput, 'short');

      expect(screen.getByText(/at least 12 characters/i)).toBeInTheDocument();
    });

    it('should validate password complexity requirements', async () => {
      mockModeratorService.validateModeratorPassword.mockReturnValue({
        isValid: false,
        errors: [
          'Password must contain at least one uppercase letter',
          'Password must contain at least one number',
          'Password must contain at least one special character'
        ]
      });

      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      await user.type(passwordInput, 'lowercaseonly');

      await waitFor(() => {
        expect(screen.getByText(/must contain at least one uppercase letter/i)).toBeInTheDocument();
        expect(screen.getByText(/must contain at least one number/i)).toBeInTheDocument();
        expect(screen.getByText(/must contain at least one special character/i)).toBeInTheDocument();
      });
    });
  });

  describe('User Experience', () => {
    it('should show invitation details clearly', async () => {
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByText(/you\'ve been invited/i)).toBeInTheDocument();
        expect(screen.getByText('Test Project')).toBeInTheDocument();
        expect(screen.getByText('Project Lead')).toBeInTheDocument();
        expect(screen.getByText('newmoderator@test.com')).toBeInTheDocument();
      });
    });

    it('should show password requirements', () => {
      render(<ModeratorSetupPage />);

      expect(screen.getByText(/password requirements:/i)).toBeInTheDocument();
      expect(screen.getByText(/at least 12 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/uppercase and lowercase letters/i)).toBeInTheDocument();
      expect(screen.getByText(/at least one number/i)).toBeInTheDocument();
      expect(screen.getByText(/at least one special character/i)).toBeInTheDocument();
    });

    it('should provide password visibility toggle', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      const toggleButton = screen.getByRole('button', { name: /show password/i });

      expect(passwordInput).toHaveAttribute('type', 'password');

      await user.click(toggleButton);
      expect(passwordInput).toHaveAttribute('type', 'text');
      expect(screen.getByRole('button', { name: /hide password/i })).toBeInTheDocument();
    });

    it('should show progress indicator during setup', async () => {
      mockModeratorService.completeModeratorSetup.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({ success: true }), 100))
      );

      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const submitButton = screen.getByRole('button', { name: /complete setup/i });

      await user.type(passwordInput, 'StrongP@ssw0rd123!');
      await user.type(confirmPasswordInput, 'StrongP@ssw0rd123!');
      await user.click(submitButton);

      expect(screen.getByText(/setting up your account/i)).toBeInTheDocument();
      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors during setup', async () => {
      mockModeratorService.completeModeratorSetup.mockRejectedValue(
        new Error('Network error')
      );

      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      const confirmPasswordInput = screen.getByLabelText(/confirm password/i);
      const submitButton = screen.getByRole('button', { name: /complete setup/i });

      await user.type(passwordInput, 'StrongP@ssw0rd123!');
      await user.type(confirmPasswordInput, 'StrongP@ssw0rd123!');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/network error occurred/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
      });
    });

    it('should handle token validation errors', async () => {
      mockModeratorService.validateSetupToken.mockRejectedValue(
        new Error('Token validation failed')
      );

      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByText(/failed to validate setup link/i)).toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper form labels and ARIA attributes', async () => {
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        const passwordInput = screen.getByLabelText(/^password$/i);
        const confirmPasswordInput = screen.getByLabelText(/confirm password/i);

        expect(passwordInput).toHaveAttribute('aria-describedby');
        expect(confirmPasswordInput).toHaveAttribute('aria-describedby');
      });
    });

    it('should announce validation errors to screen readers', async () => {
      mockModeratorService.validateModeratorPassword.mockReturnValue({
        isValid: false,
        errors: ['Password is too weak']
      });

      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      const passwordInput = screen.getByLabelText(/^password$/i);
      await user.type(passwordInput, 'weak');

      await waitFor(() => {
        const errorMessage = screen.getByText('Password is too weak');
        expect(errorMessage).toHaveAttribute('role', 'alert');
      });
    });

    it('should support keyboard navigation', async () => {
      const user = userEvent.setup();
      render(<ModeratorSetupPage />);

      await waitFor(() => {
        expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
      });

      // Tab through form elements
      await user.tab();
      expect(screen.getByLabelText(/^password$/i)).toHaveFocus();

      await user.tab();
      expect(screen.getByRole('button', { name: /show password/i })).toHaveFocus();

      await user.tab();
      expect(screen.getByLabelText(/confirm password/i)).toHaveFocus();

      await user.tab();
      expect(screen.getByRole('button', { name: /complete setup/i })).toHaveFocus();
    });
  });
});