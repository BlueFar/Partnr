import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import HovercardContent from './HovercardContent';
import { HovercardData } from '../../types/hovercard';

// Mock Next.js Image component
jest.mock('next/image', () => {
  return function MockImage({ src, alt, ...props }: any) {
    return <img src={src} alt={alt} {...props} />;
  };
});

const mockHovercardData: HovercardData = {
  id: 'user123',
  displayName: 'John Doe',
  firstName: 'John',
  lastName: 'Doe',
  photoURL: 'https://example.com/photo.jpg',
  profile_details: {
    bio: 'I am a Web3 developer passionate about DeFi and blockchain technology. Building the future of finance.',
    banner_url: 'https://example.com/banner.jpg'
  },
  social_links: {
    x: 'https://x.com/johndoe',
    discord: 'https://discord.gg/test',
    telegram: 'https://t.me/johndoe'
  },
  project_types: ['DeFi', 'Web3', 'NFT', 'DAO'],
  blockchain_support: ['ETHEREUM', 'POLYGON', 'BSC', 'ARBITRUM', 'OPTIMISM']
};

const mockOnViewProfile = jest.fn();

describe('HovercardContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should display loading state', () => {
    render(
      <HovercardContent
        data={null}
        isLoading={true}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    expect(screen.getByText('Loading Dashboard...')).toBeInTheDocument();
  });

  it('should display error state', () => {
    render(
      <HovercardContent
        data={null}
        isLoading={false}
        error="Failed to load profile"
        onViewProfile={mockOnViewProfile}
      />
    );

    expect(screen.getByText('Failed to load profile')).toBeInTheDocument();
    expect(screen.getByText('View Full Profile')).toBeInTheDocument();
  });

  it('should display user profile data correctly', () => {
    render(
      <HovercardContent
        data={mockHovercardData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    // Check name display
    expect(screen.getByText('John Doe')).toBeInTheDocument();

    // Check bio display
    expect(screen.getByText(/I am a Web3 developer/)).toBeInTheDocument();

    // Check social media icons
    expect(screen.getByTitle('X (Twitter)')).toBeInTheDocument();
    expect(screen.getByTitle('Discord')).toBeInTheDocument();
    expect(screen.getByTitle('Telegram')).toBeInTheDocument();
  });

  it('should display project type tags with correct colors', () => {
    render(
      <HovercardContent
        data={mockHovercardData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    // Check for project type tags
    expect(screen.getByText('DeFi')).toBeInTheDocument();
    expect(screen.getByText('Web3')).toBeInTheDocument();

    // Check if DeFi tag has correct color
    const defiTag = screen.getByText('DeFi');
    expect(defiTag).toHaveStyle('background-color: #26A17B');
  });

  it('should display blockchain support tags', () => {
    render(
      <HovercardContent
        data={mockHovercardData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    // Check for blockchain tags
    expect(screen.getByText('Ethereum')).toBeInTheDocument();
    expect(screen.getByText('Polygon')).toBeInTheDocument();
  });

  it('should truncate tags and show +X more', () => {
    render(
      <HovercardContent
        data={mockHovercardData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    // Should show first 4 tags and +X more for remaining
    const totalTags = (mockHovercardData.project_types?.length || 0) + 
                     (mockHovercardData.blockchain_support?.length || 0);
    
    if (totalTags > 4) {
      expect(screen.getByText(/\+\d+ more/)).toBeInTheDocument();
    }
  });

  it('should truncate long bio and show view profile action', () => {
    const longBioData = {
      ...mockHovercardData,
      profile_details: {
        ...mockHovercardData.profile_details,
        bio: 'This is a very long bio that exceeds the character limit for display in the hovercard. It should be truncated and show an action to view the full profile. This text is intentionally long to test the truncation functionality.'
      }
    };

    render(
      <HovercardContent
        data={longBioData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    expect(screen.getByText(/This is a very long bio.../)).toBeInTheDocument();
    expect(screen.getByText('Click to view full profile')).toBeInTheDocument();
  });

  it('should handle missing profile data gracefully', () => {
    const incompleteData: HovercardData = {
      id: 'user123',
      // Missing most fields
    };

    render(
      <HovercardContent
        data={incompleteData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    expect(screen.getByText('Anonymous User')).toBeInTheDocument();
    expect(screen.queryByText('Discord')).not.toBeInTheDocument();
    expect(screen.queryByText('X (Twitter)')).not.toBeInTheDocument();
  });

  it('should only show social media icons for available platforms', () => {
    const partialSocialData = {
      ...mockHovercardData,
      social_links: {
        x: 'https://x.com/johndoe'
        // Only X, no Discord or Telegram
      }
    };

    render(
      <HovercardContent
        data={partialSocialData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    expect(screen.getByTitle('X (Twitter)')).toBeInTheDocument();
    expect(screen.queryByTitle('Discord')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Telegram')).not.toBeInTheDocument();
  });

  it('should call onViewProfile when clicking view profile action', () => {
    render(
      <HovercardContent
        data={mockHovercardData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    const viewProfileButton = screen.getByText('Click to view full profile');
    fireEvent.click(viewProfileButton);

    expect(mockOnViewProfile).toHaveBeenCalledTimes(1);
  });

  it('should open social media links in new tab with proper security attributes', () => {
    render(
      <HovercardContent
        data={mockHovercardData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    const twitterLink = screen.getByTitle('X (Twitter)');
    expect(twitterLink).toHaveAttribute('target', '_blank');
    expect(twitterLink).toHaveAttribute('rel', 'noopener noreferrer');
    expect(twitterLink).toHaveAttribute('href', 'https://x.com/johndoe');
  });

  it('should display fallback avatar for users without profile picture', () => {
    const dataWithoutPhoto = {
      ...mockHovercardData,
      photoURL: undefined
    };

    render(
      <HovercardContent
        data={dataWithoutPhoto}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    // Should show first letter of display name as fallback
    expect(screen.getByText('J')).toBeInTheDocument();
  });

  it('should use banner image as background when available', () => {
    render(
      <HovercardContent
        data={mockHovercardData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    const bannerElement = screen.getByRole('img', { name: /John Doe's profile/ }).parentElement?.parentElement;
    expect(bannerElement).toHaveStyle(`background-image: url(${mockHovercardData.profile_details?.banner_url})`);
  });

  it('should handle invalid social media URLs gracefully', () => {
    // Mock console.error to avoid noise in tests
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const dataWithInvalidUrls = {
      ...mockHovercardData,
      social_links: {
        x: 'invalid-url',
        discord: 'https://malicious-site.com/fake-discord',
        telegram: 'javascript:alert("xss")'
      }
    };

    render(
      <HovercardContent
        data={dataWithInvalidUrls}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    // Should not display any social media icons due to URL validation
    expect(screen.queryByTitle('X (Twitter)')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Discord')).not.toBeInTheDocument();
    expect(screen.queryByTitle('Telegram')).not.toBeInTheDocument();

    consoleSpy.mockRestore();
  });

  it('should preserve project type tag colors when truncating', () => {
    render(
      <HovercardContent
        data={mockHovercardData}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    // Check that visible project type tags have their specific colors
    const defiTag = screen.getByText('DeFi');
    const web3Tag = screen.getByText('Web3');
    
    expect(defiTag).toHaveStyle('background-color: #26A17B');
    expect(web3Tag).toHaveStyle('background-color: #0077B6');
  });

  it('should handle empty project types and blockchain arrays', () => {
    const dataWithEmptyArrays = {
      ...mockHovercardData,
      project_types: [],
      blockchain_support: []
    };

    render(
      <HovercardContent
        data={dataWithEmptyArrays}
        isLoading={false}
        error={null}
        onViewProfile={mockOnViewProfile}
      />
    );

    // Should not display any tags section
    expect(screen.queryByText('DeFi')).not.toBeInTheDocument();
    expect(screen.queryByText('Ethereum')).not.toBeInTheDocument();
    expect(screen.queryByText(/\+\d+ more/)).not.toBeInTheDocument();
  });
});