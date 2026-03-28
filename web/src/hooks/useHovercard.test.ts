import { renderHook, act } from '@testing-library/react';
import { useHovercard } from './useHovercard';
import { HovercardData } from '../types/hovercard';

// Mock timers
jest.useFakeTimers();

// Mock data fetcher
const mockDataFetcher = jest.fn();
const mockHovercardData: HovercardData = {
  id: 'user123',
  displayName: 'John Doe',
  firstName: 'John',
  lastName: 'Doe',
  photoURL: 'https://example.com/photo.jpg',
  profile_details: {
    bio: 'Test bio for user',
    banner_url: 'https://example.com/banner.jpg'
  },
  social_links: {
    x: 'https://x.com/johndoe',
    discord: 'https://discord.gg/test',
    telegram: 'https://t.me/johndoe'
  },
  project_types: ['DeFi', 'Web3'],
  blockchain_support: ['ETHEREUM', 'POLYGON']
};

describe('useHovercard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.clearAllTimers();
    mockDataFetcher.mockResolvedValue(mockHovercardData);
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.useFakeTimers();
  });

  it('should initialize with correct default state', () => {
    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    expect(result.current.hovercardState.isVisible).toBe(false);
    expect(result.current.hovercardState.isLoading).toBe(false);
    expect(result.current.hovercardState.data).toBeNull();
    expect(result.current.hovercardState.error).toBeNull();
  });

  it('should show hovercard after 2 second delay', async () => {
    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    // Create mock trigger element
    const mockTriggerElement = document.createElement('div');
    mockTriggerElement.getBoundingClientRect = jest.fn(() => ({
      left: 100,
      top: 100,
      right: 140,
      bottom: 140,
      width: 40,
      height: 40,
      x: 100,
      y: 100,
      toJSON: () => {}
    }));

    // Set up trigger ref
    act(() => {
      if (result.current.triggerProps.ref && 'current' in result.current.triggerProps.ref) {
        result.current.triggerProps.ref.current = mockTriggerElement;
      }
    });

    // Simulate mouse enter
    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    // Should not be visible immediately
    expect(result.current.hovercardState.isVisible).toBe(false);

    // Fast-forward 2 seconds
    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Should be visible now
    expect(result.current.hovercardState.isVisible).toBe(true);
  });

  it('should cancel show timer on mouse leave before delay completes', () => {
    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    // Simulate mouse enter then leave quickly
    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      result.current.triggerProps.onMouseLeave();
    });

    // Fast-forward 2 seconds
    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Should not be visible
    expect(result.current.hovercardState.isVisible).toBe(false);
  });

  it('should hide hovercard after 1 second delay when leaving both trigger and hovercard', () => {
    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    const mockTriggerElement = document.createElement('div');
    mockTriggerElement.getBoundingClientRect = jest.fn(() => ({
      left: 100,
      top: 100,
      right: 140,
      bottom: 140,
      width: 40,
      height: 40,
      x: 100,
      y: 100,
      toJSON: () => {}
    }));

    act(() => {
      if (result.current.triggerProps.ref && 'current' in result.current.triggerProps.ref) {
        result.current.triggerProps.ref.current = mockTriggerElement;
      }
    });

    // Show hovercard first
    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(result.current.hovercardState.isVisible).toBe(true);

    // Leave trigger
    act(() => {
      result.current.triggerProps.onMouseLeave();
    });

    // Should still be visible immediately
    expect(result.current.hovercardState.isVisible).toBe(true);

    // Fast-forward 1 second
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    // Should be hidden now
    expect(result.current.hovercardState.isVisible).toBe(false);
  });

  it('should not hide if hovering over hovercard after leaving trigger', () => {
    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    const mockTriggerElement = document.createElement('div');
    mockTriggerElement.getBoundingClientRect = jest.fn(() => ({
      left: 100,
      top: 100,
      right: 140,
      bottom: 140,
      width: 40,
      height: 40,
      x: 100,
      y: 100,
      toJSON: () => {}
    }));

    act(() => {
      if (result.current.triggerProps.ref && 'current' in result.current.triggerProps.ref) {
        result.current.triggerProps.ref.current = mockTriggerElement;
      }
    });

    // Show hovercard
    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(result.current.hovercardState.isVisible).toBe(true);

    // Leave trigger
    act(() => {
      result.current.triggerProps.onMouseLeave();
    });

    // Enter hovercard before hide delay completes
    act(() => {
      result.current.hovercardProps.onMouseEnter();
    });

    // Fast-forward 1 second
    act(() => {
      jest.advanceTimersByTime(1000);
    });

    // Should still be visible
    expect(result.current.hovercardState.isVisible).toBe(true);
  });

  it('should fetch data when hovercard becomes visible', async () => {
    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    const mockTriggerElement = document.createElement('div');
    mockTriggerElement.getBoundingClientRect = jest.fn(() => ({
      left: 100,
      top: 100,
      right: 140,
      bottom: 140,
      width: 40,
      height: 40,
      x: 100,
      y: 100,
      toJSON: () => {}
    }));

    act(() => {
      if (result.current.triggerProps.ref && 'current' in result.current.triggerProps.ref) {
        result.current.triggerProps.ref.current = mockTriggerElement;
      }
    });

    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Wait for async data fetch
    await act(async () => {
      await Promise.resolve();
    });

    expect(mockDataFetcher).toHaveBeenCalledWith('user123');
    expect(result.current.hovercardState.data).toEqual(mockHovercardData);
  });

  it('should handle data fetch errors', async () => {
    const errorMessage = 'Failed to fetch user data';
    mockDataFetcher.mockRejectedValue(new Error(errorMessage));

    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    const mockTriggerElement = document.createElement('div');
    mockTriggerElement.getBoundingClientRect = jest.fn(() => ({
      left: 100,
      top: 100,
      right: 140,
      bottom: 140,
      width: 40,
      height: 40,
      x: 100,
      y: 100,
      toJSON: () => {}
    }));

    act(() => {
      if (result.current.triggerProps.ref && 'current' in result.current.triggerProps.ref) {
        result.current.triggerProps.ref.current = mockTriggerElement;
      }
    });

    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Wait for async error handling
    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.hovercardState.error).toBe(errorMessage);
    expect(result.current.hovercardState.data).toBeNull();
  });

  it('should be disabled when disabled option is true', () => {
    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher, disabled: true })
    );

    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    expect(result.current.hovercardState.isVisible).toBe(false);
    expect(mockDataFetcher).not.toHaveBeenCalled();
  });

  it('should cleanup timers on unmount', () => {
    const { result, unmount } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    // Unmount before timer completes
    unmount();

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Should not fetch data after unmount
    expect(mockDataFetcher).not.toHaveBeenCalled();
  });

  it('should calculate position correctly for edge cases', () => {
    // Mock window dimensions
    Object.defineProperty(window, 'innerWidth', { value: 800, writable: true });
    Object.defineProperty(window, 'innerHeight', { value: 600, writable: true });

    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    // Mock trigger element near right edge
    const mockTriggerElement = document.createElement('div');
    mockTriggerElement.getBoundingClientRect = jest.fn(() => ({
      left: 750,
      top: 100,
      right: 790,
      bottom: 140,
      width: 40,
      height: 40,
      x: 750,
      y: 100,
      toJSON: () => {}
    }));

    act(() => {
      if (result.current.triggerProps.ref && 'current' in result.current.triggerProps.ref) {
        result.current.triggerProps.ref.current = mockTriggerElement;
      }
    });

    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Position should be adjusted to prevent overflow
    expect(result.current.hovercardState.position.x).toBeLessThan(750);
  });

  it('should use cached data for subsequent requests', async () => {
    const { result } = renderHook(() =>
      useHovercard('user123', { onDataRequest: mockDataFetcher })
    );

    const mockTriggerElement = document.createElement('div');
    mockTriggerElement.getBoundingClientRect = jest.fn(() => ({
      left: 100,
      top: 100,
      right: 140,
      bottom: 140,
      width: 40,
      height: 40,
      x: 100,
      y: 100,
      toJSON: () => {}
    }));

    act(() => {
      if (result.current.triggerProps.ref && 'current' in result.current.triggerProps.ref) {
        result.current.triggerProps.ref.current = mockTriggerElement;
      }
    });

    // First request
    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(mockDataFetcher).toHaveBeenCalledTimes(1);

    // Hide and show again
    act(() => {
      result.current.triggerProps.onMouseLeave();
    });

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    act(() => {
      result.current.triggerProps.onMouseEnter({} as React.MouseEvent);
    });

    act(() => {
      jest.advanceTimersByTime(2000);
    });

    // Should use cached data, not make another request
    expect(mockDataFetcher).toHaveBeenCalledTimes(1);
    expect(result.current.hovercardState.data).toEqual(mockHovercardData);
  });
});