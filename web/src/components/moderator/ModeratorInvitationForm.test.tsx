import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ModeratorInvitationForm } from './ModeratorInvitationForm';

// Mock the moderator service
const mockModeratorService = {
  validateInvitationEmail: jest.fn(),
  checkModeratorLimit: jest.fn(),
  sendInvitation: jest.fn()
};

jest.mock('../../services/moderatorService', () => ({
  ModeratorService: jest.fn().mockImplementation(() => mockModeratorService)
}));

// Mock React Hook Form with proper TypeScript types
jest.mock('react-hook-form', () => ({
  useForm: () => ({
    register: jest.fn((name) => ({ name, onChange: jest.fn(), onBlur: jest.fn(), ref: jest.fn() })),
    handleSubmit: jest.fn((fn) => (e) => {
      e.preventDefault();
      fn({ email: 'test@example.com' });
    }),
    formState: { errors: {}, isSubmitting: false },
    setError: jest.fn(),
    reset: jest.fn()
  })
}));

describe('ModeratorInvitationForm', () => {
  const mockProps = {
    projectId: 'test-project-123',
    onInvitationSent: jest.fn(),
    onError: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockModeratorService.validateInvitationEmail.mockReturnValue({ isValid: true });
    mockModeratorService.checkModeratorLimit.mockResolvedValue({ 
      canInvite: true, 
      currentCount: 2, 
      limit: 3 
    });
    mockModeratorService.sendInvitation.mockResolvedValue({ 
      success: true, 
      invitationId: 'inv-123' 
    });
  });

  describe('1.8-INT-001: Email Validation Integration', () => {
    it('should validate email format on input', async () => {
      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'test@example.com');

      expect(mockModeratorService.validateInvitationEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should show error for invalid email format', async () => {
      mockModeratorService.validateInvitationEmail.mockReturnValue({
        isValid: false,
        error: 'Invalid email format'
      });

      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'invalid-email');
      await user.tab(); // Trigger validation

      await waitFor(() => {
        expect(screen.getByText('Invalid email format')).toBeInTheDocument();
      });
    });
  });

  describe('1.8-INT-002: Moderator Limit Integration', () => {
    it('should check moderator limit before invitation', async () => {
      render(<ModeratorInvitationForm {...mockProps} />);

      await waitFor(() => {
        expect(mockModeratorService.checkModeratorLimit).toHaveBeenCalledWith('test-project-123');
      });
    });

    it('should disable form when at moderator limit', async () => {
      mockModeratorService.checkModeratorLimit.mockResolvedValue({
        canInvite: false,
        currentCount: 3,
        limit: 3,
        error: 'Maximum moderator limit (3) reached'
      });

      render(<ModeratorInvitationForm {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText('Maximum moderator limit (3) reached')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /send invitation/i })).toBeDisabled();
      });
    });

    it('should show current moderator count', async () => {
      render(<ModeratorInvitationForm {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText(/2 of 3 moderators/i)).toBeInTheDocument();
      });
    });
  });

  describe('1.8-E2E-001: Complete Invitation Flow', () => {
    it('should complete full invitation workflow', async () => {
      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      // Wait for form to load
      await waitFor(() => {
        expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
      });

      // Fill in email
      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'newmoderator@example.com');

      // Submit form
      const submitButton = screen.getByRole('button', { name: /send invitation/i });
      await user.click(submitButton);

      // Verify service calls
      await waitFor(() => {
        expect(mockModeratorService.sendInvitation).toHaveBeenCalledWith({
          email: 'newmoderator@example.com',
          projectId: 'test-project-123'
        });
      });

      // Verify callback
      expect(mockProps.onInvitationSent).toHaveBeenCalledWith({
        success: true,
        invitationId: 'inv-123'
      });
    });

    it('should handle invitation failure gracefully', async () => {
      mockModeratorService.sendInvitation.mockResolvedValue({
        success: false,
        error: 'Email service temporarily unavailable'
      });

      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', { name: /send invitation/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockProps.onError).toHaveBeenCalledWith('Email service temporarily unavailable');
      });
    });
  });

  describe('Rate Limiting Display', () => {
    it('should show rate limiting information', async () => {
      mockModeratorService.checkModeratorLimit.mockResolvedValue({
        canInvite: true,
        currentCount: 2,
        limit: 3,
        rateLimitInfo: { remaining: 5, resetTime: new Date(Date.now() + 15 * 60 * 1000) }
      });

      render(<ModeratorInvitationForm {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText(/5 invitations remaining/i)).toBeInTheDocument();
      });
    });

    it('should show rate limit exceeded message', async () => {
      mockModeratorService.checkModeratorLimit.mockResolvedValue({
        canInvite: false,
        currentCount: 2,
        limit: 3,
        error: 'Rate limit exceeded. Try again in 15 minutes.'
      });

      render(<ModeratorInvitationForm {...mockProps} />);

      await waitFor(() => {
        expect(screen.getByText('Rate limit exceeded. Try again in 15 minutes.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /send invitation/i })).toBeDisabled();
      });
    });
  });

  describe('Form Accessibility', () => {
    it('should have proper ARIA labels and descriptions', () => {
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      expect(emailInput).toHaveAttribute('aria-describedby');
      expect(emailInput).toHaveAttribute('type', 'email');
    });

    it('should support keyboard navigation', async () => {
      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      // Tab to email input
      await user.tab();
      expect(screen.getByLabelText(/email/i)).toHaveFocus();

      // Tab to submit button
      await user.tab();
      expect(screen.getByRole('button', { name: /send invitation/i })).toHaveFocus();
    });

    it('should announce form errors to screen readers', async () => {
      mockModeratorService.validateInvitationEmail.mockReturnValue({
        isValid: false,
        error: 'Invalid email format'
      });

      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'invalid');
      await user.tab();

      await waitFor(() => {
        const errorMessage = screen.getByText('Invalid email format');
        expect(errorMessage).toHaveAttribute('role', 'alert');
      });
    });
  });

  describe('Security Features', () => {
    it('should include honeypot field', () => {
      render(<ModeratorInvitationForm {...mockProps} />);

      // Honeypot field should be hidden from users but present for bots
      const honeypotField = screen.getByTestId('honeypot-username');
      expect(honeypotField).toBeInTheDocument();
      expect(honeypotField).toHaveStyle({ display: 'none' });
    });

    it('should sanitize email input', async () => {
      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, '<script>alert("xss")</script>@test.com');

      // Form should sanitize the input before validation
      expect(mockModeratorService.validateInvitationEmail).toHaveBeenCalledWith(
        'scriptalert("xss")/script@test.com'
      );
    });

    it('should prevent multiple rapid submissions', async () => {
      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      const submitButton = screen.getByRole('button', { name: /send invitation/i });

      await user.type(emailInput, 'test@example.com');
      
      // First submission
      await user.click(submitButton);
      expect(submitButton).toBeDisabled();

      // Second rapid submission should be prevented
      await user.click(submitButton);
      expect(mockModeratorService.sendInvitation).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors', async () => {
      mockModeratorService.sendInvitation.mockRejectedValue(new Error('Network error'));

      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'test@example.com');

      const submitButton = screen.getByRole('button', { name: /send invitation/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockProps.onError).toHaveBeenCalledWith('Network error occurred. Please try again.');
      });
    });

    it('should clear errors when user starts typing', async () => {
      // Start with an error state
      mockModeratorService.validateInvitationEmail.mockReturnValue({
        isValid: false,
        error: 'Invalid email format'
      });

      const user = userEvent.setup();
      render(<ModeratorInvitationForm {...mockProps} />);

      const emailInput = screen.getByLabelText(/email/i);
      await user.type(emailInput, 'invalid');
      await user.tab();

      // Verify error is shown
      await waitFor(() => {
        expect(screen.getByText('Invalid email format')).toBeInTheDocument();
      });

      // Clear and retype - error should be cleared
      mockModeratorService.validateInvitationEmail.mockReturnValue({ isValid: true });
      await user.clear(emailInput);
      await user.type(emailInput, 'valid@example.com');

      await waitFor(() => {
        expect(screen.queryByText('Invalid email format')).not.toBeInTheDocument();
      });
    });
  });
});