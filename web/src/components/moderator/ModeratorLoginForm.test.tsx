import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ModeratorLoginForm } from './ModeratorLoginForm';

// Mock the moderator service
const mockModeratorService = {
  authenticateModerator: jest.fn(),
  checkLoginRateLimit: jest.fn(),
  detectHoneypot: jest.fn(),
  logLoginAttempt: jest.fn()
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
        email: 'moderator@test.com', 
        password: 'TestP@ssw0rd123!',
        username: '' // honeypot field
      });
    }),
    formState: { errors: {}, isSubmitting: false },
    setError: jest.fn(),
    reset: jest.fn()
  })
}));

// Mock useRouter from Next.js
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    pathname: '/auth/login'
  })
}));

describe('ModeratorLoginForm', () => {
  const mockProps = {
    onLoginSuccess: jest.fn(),
    onLoginError: jest.fn(),
    redirectUrl: '/dashboard'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockModeratorService.checkLoginRateLimit.mockResolvedValue({ allowed: true, remaining: 5 });
    mockModeratorService.detectHoneypot.mockReturnValue(false);
    mockModeratorService.authenticateModerator.mockResolvedValue({
      success: true,
      moderator: {
        id: 'mod-123',
        email: 'moderator@test.com',
        projectId: 'project-123',
        permissions: { canEditAccountSettings: true, canEditPrivacySettings: false }
      },
      userType: 'moderator',
      token: 'jwt-token-123'
    });
  });

  describe('1.8-UNIT-007: Authenticate Moderator Credentials', () => {
    it('should authenticate valid moderator credentials', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'moderator@test.com');
      await user.type(passwordInput, 'TestP@ssw0rd123!');
      await user.click(loginButton);

      await waitFor(() => {
        expect(mockModeratorService.authenticateModerator).toHaveBeenCalledWith({
          email: 'moderator@test.com',
          password: 'TestP@ssw0rd123!',
          username: '' // honeypot should be empty
        });
      });

      expect(mockProps.onLoginSuccess).toHaveBeenCalledWith({
        moderator: expect.objectContaining({
          id: 'mod-123',
          email: 'moderator@test.com'
        }),
        userType: 'moderator',
        token: 'jwt-token-123'
      });
    });

    it('should handle invalid credentials', async () => {
      mockModeratorService.authenticateModerator.mockResolvedValue({
        success: false,
        error: 'Invalid credentials'
      });

      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'wrong@test.com');
      await user.type(passwordInput, 'WrongPassword');
      await user.click(loginButton);

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
      });

      expect(mockProps.onLoginError).toHaveBeenCalledWith('Invalid credentials');
    });
  });

  describe('1.8-UNIT-008: Return Proper UserType in JWT', () => {
    it('should handle successful authentication with correct userType', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const loginButton = screen.getByRole('button', { name: /sign in/i });

      await user.type(emailInput, 'moderator@test.com');
      await user.type(passwordInput, 'TestP@ssw0rd123!');
      await user.click(loginButton);

      await waitFor(() => {
        expect(mockProps.onLoginSuccess).toHaveBeenCalledWith(
          expect.objectContaining({
            userType: 'moderator'
          })
        );
      });
    });
  });

  describe('1.8-INT-006: Backdoor Authentication Flow', () => {
    it('should complete backdoor authentication workflow', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      // Fill form and submit
      await user.type(screen.getByLabelText(/email/i), 'moderator@test.com');
      await user.type(screen.getByLabelText(/password/i), 'TestP@ssw0rd123!');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      // Should check rate limiting first
      expect(mockModeratorService.checkLoginRateLimit).toHaveBeenCalled();

      // Should detect honeypot
      expect(mockModeratorService.detectHoneypot).toHaveBeenCalled();

      // Should attempt authentication
      expect(mockModeratorService.authenticateModerator).toHaveBeenCalled();

      // Should log the attempt
      await waitFor(() => {
        expect(mockModeratorService.logLoginAttempt).toHaveBeenCalledWith({
          email: 'moderator@test.com',
          success: true,
          userType: 'moderator'
        });
      });
    });
  });

  describe('1.8-E2E-003: Moderator Login Journey', () => {
    it('should redirect to dashboard after successful login', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      await user.type(screen.getByLabelText(/email/i), 'moderator@test.com');
      await user.type(screen.getByLabelText(/password/i), 'TestP@ssw0rd123!');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard');
      });
    });

    it('should use custom redirect URL if provided', async () => {
      const customProps = { ...mockProps, redirectUrl: '/moderator/settings' };
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...customProps} />);

      await user.type(screen.getByLabelText(/email/i), 'moderator@test.com');
      await user.type(screen.getByLabelText(/password/i), 'TestP@ssw0rd123!');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/moderator/settings');
      });
    });
  });

  describe('Security Features', () => {
    it('should include honeypot field for bot detection', () => {
      render(<ModeratorLoginForm {...mockProps} />);

      const honeypotField = screen.getByTestId('honeypot-username');
      expect(honeypotField).toBeInTheDocument();
      expect(honeypotField).toHaveStyle({ display: 'none' });
      expect(honeypotField).toHaveAttribute('type', 'text');
      expect(honeypotField).toHaveAttribute('autoComplete', 'off');
      expect(honeypotField).toHaveAttribute('tabIndex', '-1');
    });

    it('should detect honeypot usage and block login', async () => {
      mockModeratorService.detectHoneypot.mockReturnValue(true);

      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      await user.type(screen.getByLabelText(/email/i), 'bot@test.com');
      await user.type(screen.getByLabelText(/password/i), 'BotPassword');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText(/suspicious activity detected/i)).toBeInTheDocument();
      });

      expect(mockModeratorService.authenticateModerator).not.toHaveBeenCalled();
    });

    it('should enforce rate limiting', async () => {
      mockModeratorService.checkLoginRateLimit.mockResolvedValue({
        allowed: false,
        remaining: 0,
        resetTime: new Date(Date.now() + 15 * 60 * 1000) // 15 minutes
      });

      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      await user.type(screen.getByLabelText(/email/i), 'user@test.com');
      await user.type(screen.getByLabelText(/password/i), 'password');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText(/too many login attempts/i)).toBeInTheDocument();
      });

      expect(mockModeratorService.authenticateModerator).not.toHaveBeenCalled();
    });

    it('should sanitize inputs to prevent XSS', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      const maliciousEmail = '<script>alert("xss")</script>@test.com';
      await user.type(screen.getByLabelText(/email/i), maliciousEmail);

      // Input should be sanitized before authentication
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(mockModeratorService.authenticateModerator).toHaveBeenCalledWith(
          expect.objectContaining({
            email: 'scriptalert("xss")/script@test.com'
          })
        );
      });
    });
  });

  describe('Form Validation', () => {
    it('should require email field', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      const passwordInput = screen.getByLabelText(/password/i);
      await user.type(passwordInput, 'password123');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    });

    it('should require password field', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'test@example.com');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });

    it('should validate email format', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'invalid-email');
      await user.tab(); // Trigger validation

      expect(screen.getByText(/please enter a valid email address/i)).toBeInTheDocument();
    });
  });

  describe('User Experience', () => {
    it('should show loading state during authentication', async () => {
      // Mock a delayed authentication response
      mockModeratorService.authenticateModerator.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({ success: true }), 100))
      );

      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      await user.type(screen.getByLabelText(/email/i), 'test@example.com');
      await user.type(screen.getByLabelText(/password/i), 'password123');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      expect(screen.getByText(/signing in/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled();
    });

    it('should show password visibility toggle', async () => {
      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      const passwordInput = screen.getByLabelText(/password/i);
      const toggleButton = screen.getByRole('button', { name: /show password/i });

      expect(passwordInput).toHaveAttribute('type', 'password');

      await user.click(toggleButton);
      expect(passwordInput).toHaveAttribute('type', 'text');
      expect(screen.getByRole('button', { name: /hide password/i })).toBeInTheDocument();
    });

    it('should remember email with autocomplete', () => {
      render(<ModeratorLoginForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      expect(emailInput).toHaveAttribute('autoComplete', 'email');
      expect(emailInput).toHaveAttribute('type', 'email');
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      mockModeratorService.authenticateModerator.mockRejectedValue(new Error('Network error'));

      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      await user.type(screen.getByLabelText(/email/i), 'test@example.com');
      await user.type(screen.getByLabelText(/password/i), 'password123');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText(/network error occurred/i)).toBeInTheDocument();
      });
    });

    it('should handle inactive moderator accounts', async () => {
      mockModeratorService.authenticateModerator.mockResolvedValue({
        success: false,
        error: 'Moderator account is inactive'
      });

      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      await user.type(screen.getByLabelText(/email/i), 'inactive@test.com');
      await user.type(screen.getByLabelText(/password/i), 'password123');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Moderator account is inactive')).toBeInTheDocument();
      });
    });

    it('should clear errors when user starts typing', async () => {
      // Start with an error state
      mockModeratorService.authenticateModerator.mockResolvedValue({
        success: false,
        error: 'Invalid credentials'
      });

      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      // Trigger error
      await user.type(screen.getByLabelText(/email/i), 'wrong@test.com');
      await user.type(screen.getByLabelText(/password/i), 'wrongpassword');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
      });

      // Start typing again - error should clear
      await user.clear(screen.getByLabelText(/email/i));
      await user.type(screen.getByLabelText(/email/i), 'new@test.com');

      await waitFor(() => {
        expect(screen.queryByText('Invalid credentials')).not.toBeInTheDocument();
      });
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles', () => {
      render(<ModeratorLoginForm {...mockProps} />);

      const form = screen.getByRole('form');
      expect(form).toHaveAttribute('aria-labelledby');

      const emailInput = screen.getByLabelText(/email/i);
      expect(emailInput).toHaveAttribute('aria-describedby');

      const passwordInput = screen.getByLabelText(/password/i);
      expect(passwordInput).toHaveAttribute('aria-describedby');
    });

    it('should announce errors to screen readers', async () => {
      mockModeratorService.authenticateModerator.mockResolvedValue({
        success: false,
        error: 'Invalid credentials'
      });

      const user = userEvent.setup();
      render(<ModeratorLoginForm {...mockProps} />);

      await user.type(screen.getByLabelText(/email/i), 'wrong@test.com');
      await user.type(screen.getByLabelText(/password/i), 'wrong');
      await user.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        const errorMessage = screen.getByText('Invalid credentials');
        expect(errorMessage).toHaveAttribute('role', 'alert');
      });
    });
  });
});