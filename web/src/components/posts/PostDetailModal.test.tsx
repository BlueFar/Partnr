import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PostDetailModal from './PostDetailModal';
import { Post } from '@/types/post';
import { UserService } from '@/services/userService';

// Mock the UserService
jest.mock('@/services/userService', () => ({
  UserService: {
    getUserProfile: jest.fn(),
  },
}));

// Mock the ProfilePicture component
jest.mock('@/components/ui/ProfilePicture', () => {
  return function MockProfilePicture({
    displayName,
    size,
    className
  }: {
    displayName: string;
    size: string;
    className?: string;
  }) {
    return (
      <div
        data-testid="profile-picture"
        className={className}
        data-size={size}
      >
        {displayName}
      </div>
    );
  };
});

const mockPost: Post = {
  id: '1',
  title: 'Test Partnership Post',
  quick_pitch: 'Looking for a strategic partner to help expand our platform.',
  full_details: 'We are seeking a partnership with a company that has expertise in blockchain technology and can help us integrate smart contracts into our existing platform.\n\nThis is a great opportunity for mutual growth and innovation.',
  partnership_type: 'collaboration',
  project_type_tags: ['web3', 'defi', 'platform'],
  blockchain_tags: ['ethereum', 'polygon', 'solana'],
  creator_id: 'user123',
  creator: {
    id: 'user123',
    name: 'John Doe',
    profile_picture: 'https://example.com/avatar.jpg',
    banner_image: 'https://example.com/banner.jpg',
    banner_fallback: false,
  },
  proposal_count: 7,
  status: 'active',
  created_at: new Date('2024-01-15T10:00:00Z'),
  updated_at: new Date('2024-01-15T10:00:00Z'),
};

const mockUserProfile = {
  id: 'user123',
  displayName: 'John Doe',
  firstName: 'John',
  lastName: 'Doe',
  photoURL: 'https://example.com/avatar.jpg',
  banner_image: 'https://example.com/banner.jpg',
  banner_fallback: false,
};

describe('PostDetailModal', () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (UserService.getUserProfile as jest.Mock).mockResolvedValue(mockUserProfile);

    // Reset document body overflow
    document.body.style.overflow = 'unset';
  });

  afterEach(() => {
    // Clean up any event listeners and body styles
    document.body.style.overflow = 'unset';
  });

  it('does not render when isOpen is false', () => {
    render(<PostDetailModal post={mockPost} isOpen={false} onClose={mockOnClose} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText(mockPost.title)).not.toBeInTheDocument();
  });

  it('renders modal content when isOpen is true', async () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    expect(screen.getByText(mockPost.title)).toBeInTheDocument();
    expect(screen.getByText(mockPost.quick_pitch)).toBeInTheDocument();
    expect(screen.getByText(/We are seeking a partnership/)).toBeInTheDocument();
  });

  it('displays partnership type tag with correct styling', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    const partnershipTag = screen.getByText('Collaboration');
    expect(partnershipTag).toBeInTheDocument();
    expect(partnershipTag).toHaveClass('inline-block', 'px-3', 'py-1', 'rounded-full', 'text-sm', 'font-medium', 'text-white');
  });

  it('displays formatted creation date and proposal count', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    expect(screen.getByText('January 15, 2024')).toBeInTheDocument();
    expect(screen.getByText('7 proposals')).toBeInTheDocument();
  });

  it('displays project type tags when available', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    expect(screen.getByText('Project Types')).toBeInTheDocument();
    expect(screen.getByText('web3')).toBeInTheDocument();
    expect(screen.getByText('defi')).toBeInTheDocument();
    expect(screen.getByText('platform')).toBeInTheDocument();
  });

  it('displays blockchain tags when available', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    expect(screen.getByText('Blockchain Technologies')).toBeInTheDocument();
    expect(screen.getByText('ethereum')).toBeInTheDocument();
    expect(screen.getByText('polygon')).toBeInTheDocument();
    expect(screen.getByText('solana')).toBeInTheDocument();
  });

  it('does not display tag sections when arrays are empty', () => {
    const postWithoutTags = {
      ...mockPost,
      project_type_tags: [],
      blockchain_tags: [],
    };

    render(<PostDetailModal post={postWithoutTags} isOpen={true} onClose={mockOnClose} />);

    expect(screen.queryByText('Project Types')).not.toBeInTheDocument();
    expect(screen.queryByText('Blockchain Technologies')).not.toBeInTheDocument();
  });

  it('fetches and displays user profile information', async () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    await waitFor(() => {
      expect(UserService.getUserProfile).toHaveBeenCalledWith('user123');
    });

    await waitFor(() => {
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });
  });

  it('handles user profile fetch error gracefully', async () => {
    (UserService.getUserProfile as jest.Mock).mockRejectedValue(new Error('Failed to fetch'));
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Error fetching user profile:', expect.any(Error));
    });

    consoleSpy.mockRestore();
  });

  it('calls onClose when close button is clicked', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    const closeButton = screen.getByLabelText('Close modal');
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when footer close button is clicked', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    const footerCloseButton = screen.getByRole('button', { name: 'Close' });
    fireEvent.click(footerCloseButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when ESC key is pressed', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when clicking outside modal', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    // Click on backdrop
    const backdrop = document.querySelector('.fixed.inset-0');
    if (backdrop) {
      fireEvent.mouseDown(backdrop);
    }

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('does not call onClose when clicking inside modal', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    const modalContent = screen.getByText(mockPost.title);
    fireEvent.mouseDown(modalContent);

    expect(mockOnClose).not.toHaveBeenCalled();
  });

  it('prevents body scrolling when modal is open', () => {
    const { rerender } = render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    expect(document.body.style.overflow).toBe('hidden');

    rerender(<PostDetailModal post={mockPost} isOpen={false} onClose={mockOnClose} />);

    expect(document.body.style.overflow).toBe('unset');
  });

  it('displays banner image when available', async () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    await waitFor(() => {
      const bannerElement = document.querySelector('.relative.h-32');
      expect(bannerElement).toHaveStyle({
        backgroundImage: `url(${mockUserProfile.banner_image})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      });
    });
  });

  it('displays default purple background when no banner image', async () => {
    const userProfileWithoutBanner = {
      ...mockUserProfile,
      banner_image: null,
    };
    (UserService.getUserProfile as jest.Mock).mockResolvedValue(userProfileWithoutBanner);

    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    await waitFor(() => {
      const bannerElement = document.querySelector('.relative.h-32');
      expect(bannerElement).toHaveStyle({
        backgroundColor: '#9333EA',
        backgroundImage: 'none',
      });
    });
  });

  it('shows proposal submission placeholder', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    const proposalButton = screen.getByRole('button', { name: 'Submit Proposal' });
    expect(proposalButton).toBeInTheDocument();

    // Test the alert functionality
    window.alert = jest.fn();
    fireEvent.click(proposalButton);
    expect(window.alert).toHaveBeenCalledWith('Proposal submission will be implemented in a future story');
  });

  it('formats full details with line breaks', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    const detailsSection = screen.getByText(/We are seeking a partnership/).parentElement;
    expect(detailsSection?.innerHTML).toContain('<br />');
  });

  it('has correct modal dimensions and styling', () => {
    render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    const modal = document.querySelector('[style*="width: 70%"]');
    expect(modal).toBeInTheDocument();
    expect(modal).toHaveStyle({
      width: '70%',
      height: '70%',
      maxWidth: '1200px',
      maxHeight: '800px',
      minWidth: '320px',
      minHeight: '400px',
    });
  });

  it('has proper animation classes', () => {
    const { rerender } = render(<PostDetailModal post={mockPost} isOpen={true} onClose={mockOnClose} />);

    const modalContent = document.querySelector('.transform.transition-all.duration-300');
    expect(modalContent).toHaveClass('scale-100', 'opacity-100');

    rerender(<PostDetailModal post={mockPost} isOpen={false} onClose={mockOnClose} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});