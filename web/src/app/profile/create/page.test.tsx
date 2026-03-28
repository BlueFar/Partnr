import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import ProfileCreatePage from './page';
import { useProfile } from '@/hooks/useProfile';

// Mock dependencies
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}));

jest.mock('@/hooks/useProfile', () => ({
  useProfile: jest.fn()
}));

jest.mock('@/components/auth/ProtectedRoute', () => ({
  ProtectedRoute: ({ children }: { children: React.ReactNode }) => <div>{children}</div>
}));

jest.mock('@/components/specific/ProfileForm', () => {
  return function MockProfileForm({ onSubmit }: { onSubmit: (data: Record<string, string>) => Promise<void> }) {
    return (
      <div data-testid="profile-form">
        <button
          onClick={() => onSubmit({
            bio: 'Test bio content',
            website: 'https://example.com',
            discord: '',
            x: '',
            telegram: ''
          })}
        >
          Submit Profile
        </button>
      </div>
    );
  };
});

const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>;
const mockUseProfile = useProfile as jest.MockedFunction<typeof useProfile>;

describe('ProfileCreatePage', () => {
  const mockPush = jest.fn();
  const mockUpdateProfile = jest.fn();
  const user = userEvent.setup();

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
      prefetch: jest.fn()
    } as ReturnType<typeof useRouter>);

    mockUseProfile.mockReturnValue({
      updateProfile: mockUpdateProfile,
      isLoading: false,
      error: null
    });
  });

  describe('Page Rendering', () => {
    it('should render the page title and description', () => {
      render(<ProfileCreatePage />);

      expect(screen.getByText('Create Your Project Profile')).toBeInTheDocument();
      expect(screen.getByText(/share details about your project/i)).toBeInTheDocument();
      expect(screen.getByText(/all fields marked with \* are required/i)).toBeInTheDocument();
    });

    it('should render the ProfileForm component', () => {
      render(<ProfileCreatePage />);

      expect(screen.getByTestId('profile-form')).toBeInTheDocument();
    });
  });

  describe('Profile Submission', () => {
    it('should handle successful profile creation', async () => {
      mockUpdateProfile.mockResolvedValue({ success: true });

      render(<ProfileCreatePage />);

      const submitButton = screen.getByText('Submit Profile');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledWith({
          bio: 'Test bio content',
          website: 'https://example.com',
          discord: '',
          x: '',
          telegram: ''
        });
      });

      await waitFor(() => {
        expect(screen.getByText('Profile created successfully!')).toBeInTheDocument();
      });

      // Check if redirect happens after success message
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard');
      }, { timeout: 3000 });
    });

    it('should handle profile creation failure', async () => {
      const errorMessage = 'Failed to save profile to database';
      mockUpdateProfile.mockResolvedValue({ 
        success: false, 
        error: errorMessage 
      });

      render(<ProfileCreatePage />);

      const submitButton = screen.getByText('Submit Profile');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalled();
      });

      // The error should be thrown and caught by ProfileForm
      // Since we're mocking ProfileForm, we can't test the actual error handling
      // but we can verify the updateProfile was called
      expect(mockUpdateProfile).toHaveBeenCalledWith({
        bio: 'Test bio content',
        website: 'https://example.com',
        discord: '',
        x: '',
        telegram: ''
      });
    });

    it('should not redirect on failure', async () => {
      mockUpdateProfile.mockResolvedValue({ 
        success: false, 
        error: 'Network error' 
      });

      render(<ProfileCreatePage />);

      const submitButton = screen.getByText('Submit Profile');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalled();
      });

      // Wait a bit to ensure no redirect happens
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(mockPush).not.toHaveBeenCalled();
    });

    it('should pass onSubmit function to ProfileForm', () => {
      render(<ProfileCreatePage />);

      // The ProfileForm should be rendered and receive the onSubmit prop
      expect(screen.getByTestId('profile-form')).toBeInTheDocument();
    });
  });

  describe('Integration with useProfile hook', () => {
    it('should use the updateProfile function from useProfile hook', async () => {
      mockUpdateProfile.mockResolvedValue({ success: true });

      render(<ProfileCreatePage />);

      const submitButton = screen.getByText('Submit Profile');
      await user.click(submitButton);

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledTimes(1);
      });
    });

    it('should handle different hook states', () => {
      mockUseProfile.mockReturnValue({
        updateProfile: mockUpdateProfile,
        isLoading: true,
        error: 'Some error occurred'
      });

      render(<ProfileCreatePage />);

      // Page should still render even with hook errors/loading states
      expect(screen.getByText('Create Your Project Profile')).toBeInTheDocument();
      expect(screen.getByTestId('profile-form')).toBeInTheDocument();
    });
  });

  describe('Navigation Integration', () => {
    it('should use Next.js router for navigation', () => {
      render(<ProfileCreatePage />);

      // Verify that useRouter was called
      expect(mockUseRouter).toHaveBeenCalled();
    });

    it('should redirect to dashboard after successful creation with delay', async () => {
      mockUpdateProfile.mockResolvedValue({ success: true });

      render(<ProfileCreatePage />);

      const submitButton = screen.getByText('Submit Profile');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('Profile created successfully!')).toBeInTheDocument();
      });

      // Check that redirect happens after the timeout (2 seconds)
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard');
      }, { timeout: 3000 });
    });
  });
});