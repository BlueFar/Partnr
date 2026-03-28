import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfileForm from './ProfileForm';
import { InputSanitizer } from '@/utils/sanitizer';

// Mock the sanitizer
jest.mock('@/utils/sanitizer', () => ({
  InputSanitizer: {
    sanitizeBio: jest.fn((input) => input),
    sanitizeUrl: jest.fn((input) => input),
    sanitizeSocialUrl: jest.fn((input) => input)
  }
}));

const mockSanitizer = InputSanitizer as jest.Mocked<typeof InputSanitizer>;

describe('ProfileForm', () => {
  const mockOnSubmit = jest.fn();
  const user = userEvent.setup();

  beforeEach(() => {
    jest.clearAllMocks();
    mockSanitizer.sanitizeBio.mockImplementation(input => input);
    mockSanitizer.sanitizeUrl.mockImplementation(input => input);
    mockSanitizer.sanitizeSocialUrl.mockImplementation(input => input);
  });

  const renderProfileForm = (props = {}) => {
    const defaultProps = {
      onSubmit: mockOnSubmit,
      ...props
    };
    return render(<ProfileForm {...defaultProps} />);
  };

  describe('Form Rendering', () => {
    it('should render all form fields', () => {
      renderProfileForm();

      expect(screen.getByLabelText(/project bio/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/website/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/discord/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/x \(twitter\)/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/telegram/i)).toBeInTheDocument();
    });

    it('should show correct button text for create mode', () => {
      renderProfileForm();
      expect(screen.getByRole('button', { name: /create profile/i })).toBeInTheDocument();
    });

    it('should show correct button text for edit mode', () => {
      renderProfileForm({ isEditing: true });
      expect(screen.getByRole('button', { name: /update profile/i })).toBeInTheDocument();
    });

    it('should populate form with initial data', () => {
      const initialData = {
        bio: 'Test bio content',
        website: 'https://example.com',
        discord: 'https://discord.gg/test',
        x: 'https://x.com/test',
        telegram: 'https://t.me/test'
      };

      renderProfileForm({ initialData });

      expect(screen.getByDisplayValue('Test bio content')).toBeInTheDocument();
      expect(screen.getByDisplayValue('https://example.com')).toBeInTheDocument();
      expect(screen.getByDisplayValue('https://discord.gg/test')).toBeInTheDocument();
      expect(screen.getByDisplayValue('https://x.com/test')).toBeInTheDocument();
      expect(screen.getByDisplayValue('https://t.me/test')).toBeInTheDocument();
    });
  });

  describe('Form Validation', () => {
    it('should show required error for empty bio', async () => {
      renderProfileForm();

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/bio is required/i)).toBeInTheDocument();
      });
    });

    it('should show error for bio too short', async () => {
      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      await user.type(bioField, 'short');

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/bio must be at least 10 characters/i)).toBeInTheDocument();
      });
    });

    it('should show error for bio too long', async () => {
      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      const longBio = 'a'.repeat(1001);
      await user.type(bioField, longBio);

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/bio must be less than 1000 characters/i)).toBeInTheDocument();
      });
    });

    it('should show character count for bio', async () => {
      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      await user.type(bioField, 'Test bio content');

      expect(screen.getByText('16/1000 characters')).toBeInTheDocument();
    });
  });

  describe('XSS Prevention and Sanitization', () => {
    it('should sanitize bio input before submission', async () => {
      const maliciousBio = '<script>alert("xss")</script>Valid bio content';
      const sanitizedBio = 'Valid bio content';
      
      mockSanitizer.sanitizeBio.mockReturnValue(sanitizedBio);
      mockOnSubmit.mockResolvedValue(undefined);

      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      await user.type(bioField, maliciousBio);

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockSanitizer.sanitizeBio).toHaveBeenCalledWith(maliciousBio);
        expect(mockOnSubmit).toHaveBeenCalledWith({
          bio: sanitizedBio,
          website: '',
          discord: '',
          x: '',
          telegram: ''
        });
      });
    });

    it('should sanitize URL inputs before submission', async () => {
      const maliciousUrl = 'javascript:alert("xss")';
      mockSanitizer.sanitizeUrl.mockReturnValue('');
      mockSanitizer.sanitizeBio.mockReturnValue('Valid bio content');
      mockOnSubmit.mockResolvedValue(undefined);

      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      await user.type(bioField, 'Valid bio content');

      const websiteField = screen.getByLabelText(/website/i);
      await user.type(websiteField, maliciousUrl);

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockSanitizer.sanitizeUrl).toHaveBeenCalledWith(maliciousUrl);
        expect(mockOnSubmit).toHaveBeenCalledWith({
          bio: 'Valid bio content',
          website: '',
          discord: '',
          x: '',
          telegram: ''
        });
      });
    });

    it('should sanitize social media URLs with platform validation', async () => {
      const maliciousDiscord = 'https://evil.com/discord-imposter';
      mockSanitizer.sanitizeSocialUrl.mockReturnValue('');
      mockSanitizer.sanitizeBio.mockReturnValue('Valid bio content');
      mockOnSubmit.mockResolvedValue(undefined);

      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      await user.type(bioField, 'Valid bio content');

      const discordField = screen.getByLabelText(/discord/i);
      await user.type(discordField, maliciousDiscord);

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockSanitizer.sanitizeSocialUrl).toHaveBeenCalledWith(maliciousDiscord, 'discord');
        expect(mockOnSubmit).toHaveBeenCalledWith({
          bio: 'Valid bio content',
          website: '',
          discord: '',
          x: '',
          telegram: ''
        });
      });
    });

    it('should show error if bio becomes empty after sanitization', async () => {
      mockSanitizer.sanitizeBio.mockReturnValue(''); // Bio becomes empty after sanitization

      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      await user.type(bioField, '<script>alert("xss")</script>');

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/bio contains invalid content after sanitization/i)).toBeInTheDocument();
      });

      expect(mockOnSubmit).not.toHaveBeenCalled();
    });
  });

  describe('Form Submission', () => {
    it('should call onSubmit with sanitized data for valid form', async () => {
      const formData = {
        bio: 'This is a valid bio with enough characters',
        website: 'https://example.com',
        discord: 'https://discord.gg/test',
        x: 'https://x.com/test',
        telegram: 'https://t.me/test'
      };

      mockOnSubmit.mockResolvedValue(undefined);

      renderProfileForm();

      // Fill out all fields
      await user.type(screen.getByLabelText(/project bio/i), formData.bio);
      await user.type(screen.getByLabelText(/website/i), formData.website);
      await user.type(screen.getByLabelText(/discord/i), formData.discord);
      await user.type(screen.getByLabelText(/x \(twitter\)/i), formData.x);
      await user.type(screen.getByLabelText(/telegram/i), formData.telegram);

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(formData);
      });
    });

    it('should show loading state during submission', async () => {
      mockOnSubmit.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));
      mockSanitizer.sanitizeBio.mockReturnValue('Valid bio content');

      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      await user.type(bioField, 'Valid bio content');

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      expect(screen.getByText(/saving\.\.\./i)).toBeInTheDocument();
      expect(submitButton).toBeDisabled();

      await waitFor(() => {
        expect(screen.queryByText(/saving\.\.\./i)).not.toBeInTheDocument();
      });
    });

    it('should show error message on submission failure', async () => {
      const errorMessage = 'Network error occurred';
      mockOnSubmit.mockRejectedValue(new Error(errorMessage));
      mockSanitizer.sanitizeBio.mockReturnValue('Valid bio content');

      renderProfileForm();

      const bioField = screen.getByLabelText(/project bio/i);
      await user.type(bioField, 'Valid bio content');

      const submitButton = screen.getByRole('button', { name: /create profile/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });
  });
});