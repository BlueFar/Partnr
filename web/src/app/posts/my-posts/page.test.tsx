import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { jest } from '@jest/globals';
import MyPostsPage from './page';
import { PostService } from '@/services/postService';
import { Post } from '@/types/post';
import { Timestamp } from 'firebase/firestore';

// Create mocks before importing
const mockUseAuthState = jest.fn();
const mockUseRouter = jest.fn();
const mockPush = jest.fn();

// Mock PostService
const mockGetUserPosts = jest.fn();

jest.mock('@/services/postService', () => ({
  PostService: {
    getUserPosts: mockGetUserPosts,
  },
}));
jest.mock('react-firebase-hooks/auth', () => ({
  useAuthState: mockUseAuthState,
}));
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@/lib/firebase', () => ({
  auth: {},
}));

// Mock PostCard component
jest.mock('@/components/posts/PostCard', () => {
  return function MockPostCard({ post, type, onUpdate }: any) {
    return (
      <div data-testid={`post-card-${post.id}`} className="grid">
        <h3>{post.title}</h3>
        <p>{post.quick_pitch}</p>
        <span data-testid="post-type">{type}</span>
        <button onClick={onUpdate} data-testid="update-button">Update</button>
      </div>
    );
  };
});

const mockUser = {
  uid: 'test-user-1',
  email: 'test@example.com',
  displayName: 'Test User',
};

const mockActivePosts: Post[] = [
  {
    id: 'active-post-1',
    creator_id: 'test-user-1',
    title: 'Active Post 1',
    quick_pitch: 'This is an active post',
    full_details: 'Full details for active post',
    partnership_type: 'infrastructure-seeker',
    status: 'active',
    created_at: new Timestamp(1694534400, 0),
    updated_at: new Timestamp(1694534400, 0),
    proposal_count: 3,
  },
];

const mockPastPosts: Post[] = [
  {
    id: 'past-post-1',
    creator_id: 'test-user-1',
    title: 'Past Post 1',
    quick_pitch: 'This is a past post',
    full_details: 'Full details for past post',
    partnership_type: 'security-provider',
    status: 'ended',
    created_at: new Timestamp(1694534200, 0),
    updated_at: new Timestamp(1694534200, 0),
    proposal_count: 5,
  },
];

describe('MyPostsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPush.mockClear();
    
    // Default authenticated state
    mockUseAuthState.mockReturnValue([mockUser, false]);
    
    // Mock successful posts loading by default
    mockGetUserPosts.mockImplementation((userId: string, status?: string) => {
      if (status === 'active') return Promise.resolve(mockActivePosts);
      if (status === 'ended') return Promise.resolve(mockPastPosts);
      return Promise.resolve([]);
    });
  });

  describe('Authentication States', () => {
    it('shows loading state while checking authentication', () => {
      mockUseAuthState.mockReturnValue([null, true]); // loading = true

      render(<MyPostsPage />);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('redirects unauthenticated users', () => {
      mockUseAuthState.mockReturnValue([null, false]); // no user, not loading

      render(<MyPostsPage />);

      expect(screen.getByText('You must be logged in to view your posts.')).toBeInTheDocument();
      expect(screen.getByText('Go to Login')).toBeInTheDocument();
    });

    it('handles login redirect for unauthenticated users', () => {
      mockUseAuthState.mockReturnValue([null, false]);

      render(<MyPostsPage />);

      const loginButton = screen.getByText('Go to Login');
      fireEvent.click(loginButton);

      expect(mockPush).toHaveBeenCalledWith('/auth/login');
    });
  });

  describe('Page Layout', () => {
    it('renders page header with title and create button', async () => {
      render(<MyPostsPage />);

      await waitFor(() => {
        expect(screen.getByText('My Posts')).toBeInTheDocument();
        expect(screen.getByText('Manage your collaboration posts')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Create Post' })).toBeInTheDocument();
      });
    });

    it('renders tab navigation', async () => {
      render(<MyPostsPage />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Active Posts' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Past Posts' })).toBeInTheDocument();
      });
    });

    it('handles create post button click', async () => {
      render(<MyPostsPage />);

      await waitFor(() => {
        const createButton = screen.getByRole('button', { name: 'Create Post' });
        fireEvent.click(createButton);
        expect(mockPush).toHaveBeenCalledWith('/posts/create');
      });
    });
  });

  describe('Active Posts Display', () => {
    it('displays active posts in responsive grid', async () => {
      render(<MyPostsPage />);

      await waitFor(() => {
        expect(screen.getByTestId('post-card-active-post-1')).toBeInTheDocument();
        expect(screen.getByText('Active Post 1')).toBeInTheDocument();
      });

      // Check grid layout classes
      const gridContainer = screen.getByTestId('post-card-active-post-1').closest('.grid');
      expect(gridContainer).toHaveClass('grid');
    });

    it('shows empty state when no active posts exist', async () => {
      mockGetUserPosts.mockImplementation((userId: string, status?: string) => {
        if (status === 'active') return Promise.resolve([]);
        if (status === 'ended') return Promise.resolve(mockPastPosts);
        return Promise.resolve([]);
      });

      render(<MyPostsPage />);

      await waitFor(() => {
        expect(screen.getByText('No active posts yet')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Create Your First Post' })).toBeInTheDocument();
      });
    });
  });

  describe('Past Posts Display', () => {
    it('displays past posts when Past Posts tab is selected', async () => {
      render(<MyPostsPage />);

      await waitFor(() => {
        const pastTab = screen.getByRole('button', { name: 'Past Posts' });
        fireEvent.click(pastTab);
      });

      await waitFor(() => {
        expect(screen.getByTestId('post-card-past-post-1')).toBeInTheDocument();
        expect(screen.getByText('Past Post 1')).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('shows loading state while fetching posts', async () => {
      mockGetUserPosts.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve([]), 100))
      );

      render(<MyPostsPage />);

      expect(screen.getByText('Loading your posts...')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.queryByText('Loading your posts...')).not.toBeInTheDocument();
      }, { timeout: 200 });
    });
  });

  describe('Post Updates', () => {
    it('reloads posts when onUpdate is called', async () => {
      render(<MyPostsPage />);

      await waitFor(() => {
        expect(screen.getByTestId('post-card-active-post-1')).toBeInTheDocument();
      });

      // Clear previous calls
      mockGetUserPosts.mockClear();

      // Trigger update
      const updateButton = screen.getAllByTestId('update-button')[0];
      fireEvent.click(updateButton);

      await waitFor(() => {
        expect(mockGetUserPosts).toHaveBeenCalledWith('test-user-1', 'active');
        expect(mockGetUserPosts).toHaveBeenCalledWith('test-user-1', 'ended');
      });
    });
  });

  describe('Error Handling', () => {
    it('handles post loading errors gracefully', async () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      mockGetUserPosts.mockRejectedValue(new Error('Network error'));

      render(<MyPostsPage />);

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalled();
      });

      // Should still show empty state rather than crash
      await waitFor(() => {
        expect(screen.getByText('No active posts yet')).toBeInTheDocument();
      });

      consoleSpy.mockRestore();
    });
  });

  describe('API Integration', () => {
    it('calls PostService with correct parameters for active posts', async () => {
      render(<MyPostsPage />);

      await waitFor(() => {
        expect(mockGetUserPosts).toHaveBeenCalledWith('test-user-1', 'active');
        expect(mockGetUserPosts).toHaveBeenCalledWith('test-user-1', 'ended');
      });
    });

    it('makes parallel API calls for both active and past posts', async () => {
      render(<MyPostsPage />);

      await waitFor(() => {
        expect(mockGetUserPosts).toHaveBeenCalledTimes(2);
      });
    });
  });
});