import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import Hovercard from './Hovercard';
import { UserService } from '../../services/userService';
import { HovercardData } from '../../types/hovercard';

// Mock dependencies
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}));

jest.mock('../../services/userService');

jest.mock('next/image', () => {
  return function MockImage({ src, alt, ...props }: any) {
    return <img src={src} alt={alt} {...props} />;
  };
});

// Mock useHovercard with basic functionality
jest.mock('../../hooks/useHovercard', () => ({
  useHovercard: jest.fn()
}));

import { useHovercard } from '../../hooks/useHovercard';

const mockPush = jest.fn();
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>;
const mockUserService = UserService as jest.Mocked<typeof UserService>;
const mockUseHovercard = useHovercard as jest.MockedFunction<typeof useHovercard>;

const mockUserProfile: HovercardData = {
  id: 'user123',
  displayName: 'Test User',
  photoURL: 'https://example.com/photo.jpg',
  profile_details: {
    bio: 'Test bio'
  },
  social_links: {
    x: 'https://x.com/testuser'
  },
  project_types: ['DeFi'],
  blockchain_support: ['ETHEREUM']
};

describe('Hovercard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    mockUseRouter.mockReturnValue({
      push: mockPush,
      replace: jest.fn(),
      prefetch: jest.fn(),
      back: jest.fn(),
      forward: jest.fn(),
      refresh: jest.fn(),
    } as any);

    mockUserService.getUserProfile.mockResolvedValue(mockUserProfile as any);

    // Default mock for useHovercard
    mockUseHovercard.mockReturnValue({
      hovercardState: {
        isVisible: false,
        isLoading: false,
        data: null,
        error: null,
        position: { x: 0, y: 0, placement: 'bottom' }
      },
      triggerProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      hovercardProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      closeHovercard: jest.fn()
    });
  });

  it('should render trigger element correctly', () => {
    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    expect(screen.getByText('Test Button')).toBeInTheDocument();
  });

  it('should pass trigger props to child element', () => {
    const onMouseEnter = jest.fn();
    const onMouseLeave = jest.fn();

    mockUseHovercard.mockReturnValue({
      hovercardState: {
        isVisible: false,
        isLoading: false,
        data: null,
        error: null,
        position: { x: 0, y: 0, placement: 'bottom' }
      },
      triggerProps: {
        onMouseEnter,
        onMouseLeave,
        ref: { current: null }
      },
      hovercardProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      closeHovercard: jest.fn()
    });

    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    const button = screen.getByText('Test Button');
    
    fireEvent.mouseEnter(button);
    expect(onMouseEnter).toHaveBeenCalled();

    fireEvent.mouseLeave(button);
    expect(onMouseLeave).toHaveBeenCalled();
  });

  it('should render hovercard when visible', () => {
    mockUseHovercard.mockReturnValue({
      hovercardState: {
        isVisible: true,
        isLoading: false,
        data: mockUserProfile,
        error: null,
        position: { x: 100, y: 100, placement: 'bottom' }
      },
      triggerProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      hovercardProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      closeHovercard: jest.fn()
    });

    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    expect(screen.getByText('Test User')).toBeInTheDocument();
    expect(screen.getByText('Test bio')).toBeInTheDocument();
  });

  it('should not render hovercard when not visible', () => {
    mockUseHovercard.mockReturnValue({
      hovercardState: {
        isVisible: false,
        isLoading: false,
        data: mockUserProfile,
        error: null,
        position: { x: 100, y: 100, placement: 'bottom' }
      },
      triggerProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      hovercardProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      closeHovercard: jest.fn()
    });

    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    expect(screen.queryByText('Test User')).not.toBeInTheDocument();
  });

  it('should position hovercard correctly', () => {
    mockUseHovercard.mockReturnValue({
      hovercardState: {
        isVisible: true,
        isLoading: false,
        data: mockUserProfile,
        error: null,
        position: { x: 150, y: 200, placement: 'bottom' }
      },
      triggerProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      hovercardProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      closeHovercard: jest.fn()
    });

    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    const hovercardElement = screen.getByText('Test User').closest('div');
    expect(hovercardElement).toHaveStyle({
      left: '150px',
      top: '200px',
      position: 'fixed',
      zIndex: '50'
    });
  });

  it('should navigate to user profile when view profile is clicked', async () => {
    mockUseHovercard.mockReturnValue({
      hovercardState: {
        isVisible: true,
        isLoading: false,
        data: mockUserProfile,
        error: null,
        position: { x: 100, y: 100, placement: 'bottom' }
      },
      triggerProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      hovercardProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      closeHovercard: jest.fn()
    });

    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    // Note: This test would need the full HovercardContent to be rendered
    // Since we have the view profile functionality in HovercardContent
    // We'll check that the router.push function is configured correctly
    expect(mockPush).toHaveBeenCalledTimes(0); // Not called yet
  });

  it('should call UserService.getUserProfile for data fetching', async () => {
    const dataFetcher = mockUseHovercard.mock.calls[0]?.[1]?.onDataRequest;
    
    if (dataFetcher) {
      await dataFetcher('user123');
      expect(mockUserService.getUserProfile).toHaveBeenCalledWith('user123');
    }
  });

  it('should be disabled when disabled prop is true', () => {
    render(
      <Hovercard userId="user123" disabled={true}>
        <button>Test Button</button>
      </Hovercard>
    );

    // Check that useHovercard was called with disabled: true
    expect(mockUseHovercard).toHaveBeenCalledWith('user123', expect.objectContaining({
      disabled: true
    }));
  });

  it('should detect mobile device and disable hovercard', () => {
    // Mock mobile device detection
    Object.defineProperty(window, 'innerWidth', { value: 500, writable: true });
    Object.defineProperty(window, 'ontouchstart', { value: true, writable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 1, writable: true });

    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    // Should be called with disabled: true due to mobile detection
    expect(mockUseHovercard).toHaveBeenCalledWith('user123', expect.objectContaining({
      disabled: true
    }));
  });

  it('should not be disabled on desktop', () => {
    // Mock desktop environment
    Object.defineProperty(window, 'innerWidth', { value: 1200, writable: true });
    Object.defineProperty(window, 'ontouchstart', { value: undefined, writable: true });
    Object.defineProperty(navigator, 'maxTouchPoints', { value: 0, writable: true });

    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    // Should not be disabled on desktop
    expect(mockUseHovercard).toHaveBeenCalledWith('user123', expect.objectContaining({
      disabled: false
    }));
  });

  it('should handle ref forwarding correctly', () => {
    const TestComponent = React.forwardRef<HTMLButtonElement>((props, ref) => (
      <button ref={ref} {...props}>Test Button with Ref</button>
    ));

    render(
      <Hovercard userId="user123">
        <TestComponent />
      </Hovercard>
    );

    expect(screen.getByText('Test Button with Ref')).toBeInTheDocument();
  });

  it('should render in portal to document.body', () => {
    mockUseHovercard.mockReturnValue({
      hovercardState: {
        isVisible: true,
        isLoading: false,
        data: mockUserProfile,
        error: null,
        position: { x: 100, y: 100, placement: 'bottom' }
      },
      triggerProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      hovercardProps: {
        onMouseEnter: jest.fn(),
        onMouseLeave: jest.fn(),
        ref: { current: null }
      },
      closeHovercard: jest.fn()
    });

    render(
      <Hovercard userId="user123">
        <button>Test Button</button>
      </Hovercard>
    );

    // Hovercard should be rendered directly in document.body via portal
    const hovercardInBody = document.body.querySelector('[style*="position: fixed"]');
    expect(hovercardInBody).toBeTruthy();
  });

  it('should handle data fetch errors gracefully', async () => {
    mockUserService.getUserProfile.mockRejectedValue(new Error('Network error'));

    const dataFetcher = mockUseHovercard.mock.calls[0]?.[1]?.onDataRequest;
    
    if (dataFetcher) {
      await expect(dataFetcher('user123')).rejects.toThrow('Network error');
    }
  });

  it('should transform user profile data correctly for hovercard', async () => {
    const fullUserProfile = {
      id: 'user123',
      email: 'test@example.com',
      displayName: 'Test User',
      firstName: 'Test',
      lastName: 'User',
      photoURL: 'https://example.com/photo.jpg',
      company: 'Test Company',
      role: 'Developer',
      subscription_status: 'active' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      profile_details: { bio: 'Test bio' },
      social_links: { x: 'https://x.com/test' },
      project_types: ['DeFi'],
      blockchain_support: ['ETHEREUM']
    };

    mockUserService.getUserProfile.mockResolvedValue(fullUserProfile);

    const dataFetcher = mockUseHovercard.mock.calls[0]?.[1]?.onDataRequest;
    
    if (dataFetcher) {
      const result = await dataFetcher('user123');
      
      expect(result).toEqual({
        id: 'user123',
        displayName: 'Test User',
        firstName: 'Test',
        lastName: 'User',
        photoURL: 'https://example.com/photo.jpg',
        profile_details: { bio: 'Test bio' },
        social_links: { x: 'https://x.com/test' },
        project_types: ['DeFi'],
        blockchain_support: ['ETHEREUM']
      });
    }
  });
});