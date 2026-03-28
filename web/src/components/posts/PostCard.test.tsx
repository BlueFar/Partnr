import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { jest } from '@jest/globals';
import PostCard from './PostCard';
import { PostService } from '@/services/postService';
import { UserService } from '@/services/userService';
import { Post, PARTNERSHIP_TYPES } from '@/types/post';
import { UserProfile } from '@/types/user';
import { SubscriptionStatus } from '@/types/subscription';
import { Timestamp } from 'firebase/firestore';

// Mock the services
jest.mock('@/services/postService');
jest.mock('@/services/userService');
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

const mockedUserService = jest.mocked(UserService);
const mockedPostService = jest.mocked(PostService);

// Mock ProfilePicture component
jest.mock('@/components/ui/ProfilePicture', () => {
  return function MockProfilePicture({ displayName }: { displayName: string }) {
    return <div data-testid="profile-picture">{displayName.charAt(0)}</div>;
  };
});

const mockPost: Post = {
  id: 'test-post-1',
  creator_id: 'test-user-1',
  title: 'Test Partnership Post',
  quick_pitch: 'Looking for technical partners to help with our blockchain project.',
  full_details: 'Detailed information about the partnership opportunity.',
  partnership_type: 'infrastructure-seeker',
  project_type_tags: ['defi', 'nft'],
  blockchain_tags: ['ethereum', 'polygon'],
  status: 'active',
  created_at: new Timestamp(1694534400, 0), // Mock timestamp
  updated_at: new Timestamp(1694534400, 0),
  proposal_count: 5,
};

const mockUserProfile: UserProfile = {
  id: 'test-user-1',
  email: 'test@example.com',
  displayName: 'John Doe',
  firstName: 'John',
  lastName: 'Doe',
  photoURL: null,
  banner_image: 'https://example.com/banner.jpg',
  subscription_status: 'trial' as SubscriptionStatus,
  subscription_id: undefined,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('PostCard', () => {
  const mockOnUpdate = jest.fn();
  const mockOnClick = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockOnClick.mockClear();
    mockedUserService.getUserProfile.mockResolvedValue(mockUserProfile);
  });

  describe('Explore page variant', () => {
    it('renders explore post card with correct 5:7 aspect ratio', async () => {
      render(<PostCard post={mockPost} onClick={mockOnClick} type="explore" />);

      const card = screen.getByText('Test Partnership Post').closest('div');
      expect(card).toHaveStyle({ aspectRatio: '5/7' });
      expect(card).toHaveClass('cursor-pointer', 'group', 'hover:shadow-lg');
    });

    it('displays banner image when available', async () => {
      render(<PostCard post={mockPost} onClick={mockOnClick} type="explore" />);

      await waitFor(() => {
        const bannerElements = screen.getAllByText('Test Partnership Post')[0].closest('div')?.parentElement;
        const bannerDiv = bannerElements?.querySelector('[style*="background-image"]');
        expect(bannerDiv).toHaveStyle({
          backgroundImage: `url(${mockUserProfile.banner_image})`
        });
      });
    });

    it('falls back to default purple background when no banner', async () => {
      const profileWithoutBanner = { ...mockUserProfile, banner_image: undefined };
      mockedUserService.getUserProfile.mockResolvedValue(profileWithoutBanner);

      render(<PostCard post={mockPost} onClick={mockOnClick} type="explore" />);

      await waitFor(() => {
        const bannerElements = screen.getAllByText('Test Partnership Post')[0].closest('div')?.parentElement;
        const bannerDiv = bannerElements?.querySelector('[style*="background-color"]');
        expect(bannerDiv).toHaveStyle({
          backgroundColor: '#9333EA'
        });
      });
    });

    it('handles click events correctly', async () => {
      render(<PostCard post={mockPost} onClick={mockOnClick} type="explore" />);

      const card = screen.getByText('Test Partnership Post').closest('div');
      fireEvent.click(card!);

      expect(mockOnClick).toHaveBeenCalledTimes(1);
    });

    it('displays partnership type tag with correct styling', async () => {
      render(<PostCard post={mockPost} onClick={mockOnClick} type="explore" />);

      const partnershipType = PARTNERSHIP_TYPES.find(t => t.value === mockPost.partnership_type);
      const tagElement = screen.getByText(partnershipType!.label);
      
      expect(tagElement).toBeInTheDocument();
      expect(tagElement).toHaveClass('text-white', 'rounded-full');
    });
  });

  it('renders post information correctly for active posts', async () => {
    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    expect(screen.getByText('Test Partnership Post')).toBeInTheDocument();
    expect(screen.getByText('Looking for technical partners to help with our blockchain project.')).toBeInTheDocument();
    expect(screen.getByText('Infrastructure Seeker')).toBeInTheDocument();
    expect(screen.getByText('5 proposals')).toBeInTheDocument();
    expect(screen.getByText('View Proposals')).toBeInTheDocument();

    // Wait for user profile to load
    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });
  });

  it('renders correct actions for active posts', () => {
    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    expect(screen.getByTitle('Edit Post')).toBeInTheDocument();
    expect(screen.getByTitle('End Campaign')).toBeInTheDocument();
    expect(screen.queryByTitle('Delete Post')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Reactivate Post')).not.toBeInTheDocument();
  });

  it('renders correct actions for past posts', () => {
    const pastPost = { ...mockPost, status: 'ended' as const };
    render(<PostCard post={pastPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    expect(screen.getByTitle('Delete Post')).toBeInTheDocument();
    expect(screen.getByTitle('Reactivate Post')).toBeInTheDocument();
    expect(screen.queryByTitle('Edit Post')).not.toBeInTheDocument();
    expect(screen.queryByTitle('End Campaign')).not.toBeInTheDocument();
    expect(screen.queryByText('View Proposals')).not.toBeInTheDocument();
  });

  it('displays partnership type color correctly', () => {
    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    const colorBanner = screen.getByRole('generic', { hidden: true });
    // Check that the color is applied (Infrastructure Seeker = #60A5FA)
    expect(colorBanner).toHaveStyle({ backgroundColor: 'rgb(96, 165, 250)' });
  });

  it('handles edit post action', () => {
    const mockPush = jest.fn();
    jest.doMock('next/navigation', () => ({
      useRouter: () => ({ push: mockPush }),
    }));

    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    const editButton = screen.getByTitle('Edit Post');
    fireEvent.click(editButton);

    expect(mockPush).toHaveBeenCalledWith('/posts/create?edit=test-post-1');
  });

  it('handles end campaign action with confirmation', async () => {
    const mockUpdatePostStatus = jest.fn().mockResolvedValue(undefined);
    mockedPostService.updatePostStatus.mockResolvedValue(undefined);

    // Mock window.confirm to return true
    const mockConfirm = jest.fn(() => true);
    Object.defineProperty(window, 'confirm', { value: mockConfirm });

    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    const endButton = screen.getByTitle('End Campaign');
    fireEvent.click(endButton);

    expect(mockConfirm).toHaveBeenCalledWith('Are you sure you want to end this campaign? It will be moved to Past Posts.');

    await waitFor(() => {
      expect(mockUpdatePostStatus).toHaveBeenCalledWith('test-post-1', 'ended');
      expect(mockOnUpdate).toHaveBeenCalled();
    });
  });

  it('handles delete post action with confirmation', async () => {
    const pastPost = { ...mockPost, status: 'ended' as const };
    const mockDeletePost = jest.fn().mockResolvedValue(undefined);
    mockedPostService.deletePost.mockResolvedValue(undefined);

    // Mock window.confirm to return true
    const mockConfirm = jest.fn(() => true);
    Object.defineProperty(window, 'confirm', { value: mockConfirm });

    render(<PostCard post={pastPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    const deleteButton = screen.getByTitle('Delete Post');
    fireEvent.click(deleteButton);

    expect(mockConfirm).toHaveBeenCalledWith('Are you sure you want to delete this post? This action cannot be undone.');

    await waitFor(() => {
      expect(mockDeletePost).toHaveBeenCalledWith('test-post-1');
      expect(mockOnUpdate).toHaveBeenCalled();
    });
  });

  it('handles reactivate post action', async () => {
    const pastPost = { ...mockPost, status: 'ended' as const };
    const mockUpdatePostStatus = jest.fn().mockResolvedValue(undefined);
    mockedPostService.updatePostStatus.mockResolvedValue(undefined);

    // Mock window.confirm to return true
    const mockConfirm = jest.fn(() => true);
    Object.defineProperty(window, 'confirm', { value: mockConfirm });

    render(<PostCard post={pastPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    const reviveButton = screen.getByTitle('Reactivate Post');
    fireEvent.click(reviveButton);

    expect(mockConfirm).toHaveBeenCalledWith('Are you sure you want to reactivate this post?');

    await waitFor(() => {
      expect(mockUpdatePostStatus).toHaveBeenCalledWith('test-post-1', 'active');
      expect(mockOnUpdate).toHaveBeenCalled();
    });
  });

  it('displays loading state during post actions', async () => {
    const mockUpdatePostStatus = jest.fn(() => new Promise(resolve => setTimeout(resolve, 100)));
    mockedPostService.updatePostStatus.mockResolvedValue(undefined);

    // Mock window.confirm to return true
    Object.defineProperty(window, 'confirm', { value: jest.fn(() => true) });

    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    const endButton = screen.getByTitle('End Campaign');
    fireEvent.click(endButton);

    // Check for loading overlay
    expect(screen.getByRole('generic', { hidden: true })).toHaveClass('animate-spin');
  });

  it('handles user profile loading failure gracefully', async () => {
    mockedUserService.getUserProfile.mockRejectedValue(new Error('Failed to load profile'));

    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    // Should still render the post content
    expect(screen.getByText('Test Partnership Post')).toBeInTheDocument();
    
    await waitFor(() => {
      // Should show fallback user name
      expect(screen.getByText('Anonymous User')).toBeInTheDocument();
    });
  });

  it('shows view proposals placeholder functionality', () => {
    // Mock window.alert
    const mockAlert = jest.fn();
    Object.defineProperty(window, 'alert', { value: mockAlert });

    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    const viewProposalsButton = screen.getByText('View Proposals');
    fireEvent.click(viewProposalsButton);

    expect(mockAlert).toHaveBeenCalledWith('View Proposals feature will be implemented in a future story');
  });

  it('displays correct date formatting', async () => {
    render(<PostCard post={mockPost} onClick={mockOnClick} type="my-posts" onUpdate={mockOnUpdate} />);

    await waitFor(() => {
      // Should display formatted date
      expect(screen.getByText(/\d{1,2}\/\d{1,2}\/\d{4}/)).toBeInTheDocument();
    });
  });
});