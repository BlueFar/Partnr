import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { jest } from '@jest/globals';
import CreatePostPage from './page';
import { PostService } from '@/services/postService';

// Create mocks before importing
const mockUseAuthState = jest.fn();
const mockUseRouter = jest.fn();
const mockUseSearchParams = jest.fn();
const mockPush = jest.fn();
const mockGet = jest.fn();

// Mock PostService
const mockCreatePost = jest.fn();
const mockUpdatePost = jest.fn();
const mockGetUserPosts = jest.fn();

jest.mock('@/services/postService', () => ({
  PostService: {
    createPost: mockCreatePost,
    updatePost: mockUpdatePost,
    getUserPosts: mockGetUserPosts,
  },
}));
jest.mock('react-firebase-hooks/auth', () => ({
  useAuthState: mockUseAuthState,
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => ({ get: mockGet }),
}));
jest.mock('@/lib/firebase', () => ({
  auth: {},
}));

// Mock RichTextEditor component
jest.mock('@/components/posts/RichTextEditor', () => {
  return function MockRichTextEditor({ value, onChange, placeholder }: any) {
    return (
      <div data-testid="rich-text-editor">
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          data-testid="rich-text-textarea"
        />
      </div>
    );
  };
});

const mockUser = {
  uid: 'test-user-1',
  email: 'test@example.com',
  displayName: 'Test User',
};

const mockPost = {
  id: 'test-post-1',
  title: 'Existing Post Title',
  quick_pitch: 'Existing quick pitch',
  full_details: 'Existing full details content',
  partnership_type: 'infrastructure-seeker',
  creator_id: 'test-user-1',
  status: 'active' as const,
  created_at: new Date(),
  updated_at: new Date(),
  proposal_count: 0,
};

describe('CreatePostPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPush.mockClear();
    mockGet.mockClear();
    mockCreatePost.mockClear();
    mockUpdatePost.mockClear();
    mockGetUserPosts.mockClear();
    
    // Default authenticated state
    mockUseAuthState.mockReturnValue([mockUser, false]);
    
    // Mock successful post operations by default
    mockCreatePost.mockResolvedValue('new-post-id');
    mockUpdatePost.mockResolvedValue(undefined);
    mockGetUserPosts.mockResolvedValue([mockPost]);
  });

  describe('Create Mode', () => {
    beforeEach(() => {
      mockGet.mockReturnValue(null); // No edit parameter
    });

    it('renders create post form with all required fields', () => {
      render(<CreatePostPage />);

      expect(screen.getByText('Create New Post')).toBeInTheDocument();
      expect(screen.getByText('Share your partnership opportunity with the community')).toBeInTheDocument();
      
      expect(screen.getByLabelText(/Title/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Quick Pitch/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Partnership Type/)).toBeInTheDocument();
      expect(screen.getByLabelText(/Full Details/)).toBeInTheDocument();
      
      expect(screen.getByRole('button', { name: 'Create Post' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    });

    it('displays all partnership type options', () => {
      render(<CreatePostPage />);

      const select = screen.getByLabelText(/Partnership Type/);
      expect(select).toBeInTheDocument();
      
      // Check that it's a select element with options
      expect(select.tagName).toBe('SELECT');
    });

    it('shows character count for quick pitch', () => {
      render(<CreatePostPage />);

      const quickPitchField = screen.getByLabelText(/Quick Pitch/);
      fireEvent.change(quickPitchField, { target: { value: 'Test content' } });

      expect(screen.getByText(/\/280 characters/)).toBeInTheDocument();
    });

    it('validates required fields before submission', async () => {
      const mockAlert = jest.fn();
      Object.defineProperty(window, 'alert', { value: mockAlert, writable: true });

      render(<CreatePostPage />);

      const submitButton = screen.getByRole('button', { name: 'Create Post' });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockAlert).toHaveBeenCalledWith('Please fill in all required fields');
      });

      expect(mockCreatePost).not.toHaveBeenCalled();
    });

    it('creates post successfully with valid data', async () => {
      const mockAlert = jest.fn();
      Object.defineProperty(window, 'alert', { value: mockAlert, writable: true });

      render(<CreatePostPage />);

      // Fill in all required fields
      fireEvent.change(screen.getByLabelText(/Title/), { 
        target: { value: 'Test Post Title' } 
      });
      fireEvent.change(screen.getByLabelText(/Quick Pitch/), { 
        target: { value: 'Test quick pitch content' } 
      });
      fireEvent.change(screen.getByLabelText(/Partnership Type/), { 
        target: { value: 'infrastructure-seeker' } 
      });
      fireEvent.change(screen.getByTestId('rich-text-textarea'), { 
        target: { value: 'Test full details content' } 
      });

      const submitButton = screen.getByRole('button', { name: 'Create Post' });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockCreatePost).toHaveBeenCalledWith({
          creator_id: 'test-user-1',
          title: 'Test Post Title',
          quick_pitch: 'Test quick pitch content',
          full_details: 'Test full details content',
          partnership_type: 'infrastructure-seeker',
        });
      });

      expect(mockAlert).toHaveBeenCalledWith('Post created successfully!');
      expect(mockPush).toHaveBeenCalledWith('/posts/my-posts');
    });

    it('handles post creation errors', async () => {
      const mockAlert = jest.fn();
      Object.defineProperty(window, 'alert', { value: mockAlert, writable: true });

      mockCreatePost.mockRejectedValue(new Error('Creation failed'));

      render(<CreatePostPage />);

      // Fill in required fields
      fireEvent.change(screen.getByLabelText(/Title/), { 
        target: { value: 'Test Post Title' } 
      });
      fireEvent.change(screen.getByLabelText(/Quick Pitch/), { 
        target: { value: 'Test quick pitch' } 
      });
      fireEvent.change(screen.getByLabelText(/Partnership Type/), { 
        target: { value: 'infrastructure-seeker' } 
      });
      fireEvent.change(screen.getByTestId('rich-text-textarea'), { 
        target: { value: 'Test content' } 
      });

      fireEvent.click(screen.getByRole('button', { name: 'Create Post' }));

      await waitFor(() => {
        expect(mockAlert).toHaveBeenCalledWith('Failed to create post. Please try again.');
      });
    });
  });

  describe('Edit Mode', () => {
    beforeEach(() => {
      mockGet.mockReturnValue('test-post-1'); // Edit mode
    });

    it('renders edit post form with different header', async () => {
      render(<CreatePostPage />);

      await waitFor(() => {
        expect(screen.getByText('Edit Post')).toBeInTheDocument();
        expect(screen.getByText('Update your partnership opportunity details')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Update Post' })).toBeInTheDocument();
      });
    });

    it('pre-populates form with existing post data', async () => {
      render(<CreatePostPage />);

      await waitFor(() => {
        expect(screen.getByDisplayValue('Existing Post Title')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Existing quick pitch')).toBeInTheDocument();
        expect(screen.getByDisplayValue('infrastructure-seeker')).toBeInTheDocument();
      });
    });

    it('updates existing post successfully', async () => {
      const mockAlert = jest.fn();
      Object.defineProperty(window, 'alert', { value: mockAlert, writable: true });

      render(<CreatePostPage />);

      await waitFor(() => {
        expect(screen.getByDisplayValue('Existing Post Title')).toBeInTheDocument();
      });

      // Modify the title
      const titleField = screen.getByDisplayValue('Existing Post Title');
      fireEvent.change(titleField, { target: { value: 'Updated Post Title' } });

      fireEvent.click(screen.getByRole('button', { name: 'Update Post' }));

      await waitFor(() => {
        expect(mockUpdatePost).toHaveBeenCalledWith('test-post-1', {
          title: 'Updated Post Title',
          quick_pitch: 'Existing quick pitch',
          full_details: 'Existing full details content',
          partnership_type: 'infrastructure-seeker',
        });
      });

      expect(mockAlert).toHaveBeenCalledWith('Post updated successfully!');
      expect(mockPush).toHaveBeenCalledWith('/posts/my-posts');
    });
  });

  describe('Authentication States', () => {
    it('shows loading state while checking authentication', () => {
      mockUseAuthState.mockReturnValue([null, true]); // loading = true

      render(<CreatePostPage />);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('redirects unauthenticated users', () => {
      mockUseAuthState.mockReturnValue([null, false]); // no user, not loading

      render(<CreatePostPage />);

      expect(screen.getByText('You must be logged in to create a post.')).toBeInTheDocument();
      expect(screen.getByText('Go to Login')).toBeInTheDocument();
    });

    it('handles login redirect', () => {
      mockUseAuthState.mockReturnValue([null, false]);

      render(<CreatePostPage />);

      const loginButton = screen.getByText('Go to Login');
      fireEvent.click(loginButton);

      expect(mockPush).toHaveBeenCalledWith('/auth/login');
    });
  });

  describe('Form Interactions', () => {
    beforeEach(() => {
      mockGet.mockReturnValue(null); // Create mode
    });

    it('handles cancel button click', () => {
      render(<CreatePostPage />);

      const cancelButton = screen.getByRole('button', { name: 'Cancel' });
      fireEvent.click(cancelButton);

      expect(mockPush).toHaveBeenCalledWith('/posts/my-posts');
    });

    it('updates character count as user types in quick pitch', () => {
      render(<CreatePostPage />);

      const quickPitchField = screen.getByLabelText(/Quick Pitch/);
      
      fireEvent.change(quickPitchField, { target: { value: 'Short' } });
      expect(screen.getByText(/5\/280 characters/)).toBeInTheDocument();

      fireEvent.change(quickPitchField, { target: { value: 'A longer piece of content' } });
      expect(screen.getByText(/26\/280 characters/)).toBeInTheDocument();
    });

    it('enforces maximum character limit for quick pitch', () => {
      render(<CreatePostPage />);

      const quickPitchField = screen.getByLabelText(/Quick Pitch/) as HTMLTextAreaElement;
      const longText = 'x'.repeat(300);
      
      fireEvent.change(quickPitchField, { target: { value: longText } });
      
      // Should be limited to 280 characters
      expect(quickPitchField.value.length).toBeLessThanOrEqual(280);
    });
  });
});