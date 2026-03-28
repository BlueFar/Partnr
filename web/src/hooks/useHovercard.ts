import { useState, useRef, useCallback, useEffect } from 'react';
import { HovercardState, HovercardData, HovercardPosition } from '../types/hovercard';

const SHOW_DELAY = 1000; // 1 second
const HIDE_DELAY = 500; // 0.5 seconds

interface UseHovercardOptions {
  onDataRequest: (userId: string) => Promise<HovercardData | null>;
  disabled?: boolean;
}

interface UseHovercardReturn {
  hovercardState: HovercardState;
  triggerProps: {
    onMouseEnter: (e: React.MouseEvent) => void;
    onMouseLeave: () => void;
    ref: React.RefObject<HTMLElement>;
  };
  hovercardProps: {
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    ref: React.RefObject<HTMLDivElement>;
  };
  closeHovercard: () => void;
}

export const useHovercard = (
  userId: string,
  options: UseHovercardOptions
): UseHovercardReturn => {
  const [hovercardState, setHovercardState] = useState<HovercardState>({
    isVisible: false,
    isLoading: false,
    data: null,
    error: null,
    position: { x: 0, y: 0, placement: 'bottom' }
  });

  // Refs for cleanup and positioning
  const triggerRef = useRef<HTMLElement>(null);
  const hovercardRef = useRef<HTMLDivElement>(null);
  const showTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isMouseOverTrigger = useRef(false);
  const isMouseOverHovercard = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const dataCache = useRef<Map<string, { data: HovercardData | null; timestamp: number }>>(new Map());

  // Cache TTL - 5 minutes
  const CACHE_TTL = 5 * 60 * 1000;

  // Cleanup function - critical for memory leak prevention
  const cleanup = useCallback(() => {
    if (showTimerRef.current) {
      clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  // Position calculation
  const calculatePosition = useCallback((triggerElement: HTMLElement): HovercardPosition => {
    const rect = triggerElement.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const hovercardWidth = 320; // Fixed hovercard width
    const hovercardHeight = 400; // Estimated hovercard height

    let x = rect.left;
    let y = rect.bottom + 8; // 8px gap
    let placement: 'top' | 'bottom' | 'left' | 'right' = 'bottom';

    // Check if hovercard would go off the right edge
    if (x + hovercardWidth > viewportWidth) {
      x = viewportWidth - hovercardWidth - 8;
    }

    // Check if hovercard would go off the bottom edge
    if (y + hovercardHeight > viewportHeight) {
      // Try positioning above
      const topY = rect.top - hovercardHeight - 8;
      if (topY >= 0) {
        y = topY;
        placement = 'top';
      } else {
        // Position to the side if there's space
        if (rect.right + hovercardWidth + 8 <= viewportWidth) {
          x = rect.right + 8;
          y = Math.max(8, rect.top);
          placement = 'right';
        } else if (rect.left - hovercardWidth - 8 >= 0) {
          x = rect.left - hovercardWidth - 8;
          y = Math.max(8, rect.top);
          placement = 'left';
        }
      }
    }

    // Ensure minimum padding from edges
    x = Math.max(8, Math.min(x, viewportWidth - hovercardWidth - 8));
    y = Math.max(8, Math.min(y, viewportHeight - hovercardHeight - 8));

    return { x, y, placement };
  }, []);

  // Data fetching with cache
  const fetchHovercardData = useCallback(async (targetUserId: string) => {
    if (options.disabled) return;

    // Check cache first
    const cached = dataCache.current.get(targetUserId);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      setHovercardState(prev => ({
        ...prev,
        data: cached.data,
        isLoading: false,
        error: null
      }));
      return;
    }

    // Abort any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    setHovercardState(prev => ({
      ...prev,
      isLoading: true,
      error: null
    }));

    try {
      const data = await options.onDataRequest(targetUserId);
      
      // Cache the result
      dataCache.current.set(targetUserId, {
        data,
        timestamp: Date.now()
      });

      // Only update state if this request wasn't aborted
      if (!abortControllerRef.current?.signal.aborted) {
        setHovercardState(prev => ({
          ...prev,
          data,
          isLoading: false,
          error: null
        }));
      }
    } catch (error) {
      // Only update error state if request wasn't aborted
      if (!abortControllerRef.current?.signal.aborted) {
        setHovercardState(prev => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : 'Failed to load profile data'
        }));
      }
    } finally {
      abortControllerRef.current = null;
    }
  }, [userId, options]);

  // Show hovercard
  const showHovercard = useCallback(() => {
    if (!triggerRef.current || options.disabled) return;

    const position = calculatePosition(triggerRef.current);
    setHovercardState(prev => ({
      ...prev,
      isVisible: true,
      position
    }));

    // Fetch data if not already loaded
    if (!hovercardState.data && !hovercardState.isLoading) {
      fetchHovercardData(userId);
    }
  }, [calculatePosition, options.disabled, hovercardState.data, hovercardState.isLoading, fetchHovercardData, userId]);

  // Hide hovercard
  const hideHovercard = useCallback(() => {
    setHovercardState(prev => ({
      ...prev,
      isVisible: false
    }));
    cleanup();
  }, [cleanup]);

  // Check if should hide (when mouse leaves both trigger and hovercard)
  const checkShouldHide = useCallback(() => {
    if (!isMouseOverTrigger.current && !isMouseOverHovercard.current) {
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
      }
      hideTimerRef.current = setTimeout(() => {
        hideHovercard();
      }, HIDE_DELAY);
    }
  }, [hideHovercard]);

  // Mouse event handlers for trigger element
  const onTriggerMouseEnter = useCallback((e: React.MouseEvent) => {
    if (options.disabled) return;

    isMouseOverTrigger.current = true;

    // Clear any pending hide timer
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    // Set show timer if not already visible
    if (!hovercardState.isVisible && !showTimerRef.current) {
      showTimerRef.current = setTimeout(() => {
        showHovercard();
        showTimerRef.current = null;
      }, SHOW_DELAY);
    }
  }, [options.disabled, hovercardState.isVisible, showHovercard]);

  const onTriggerMouseLeave = useCallback(() => {
    isMouseOverTrigger.current = false;

    // Clear show timer if still pending
    if (showTimerRef.current) {
      clearTimeout(showTimerRef.current);
      showTimerRef.current = null;
    }

    checkShouldHide();
  }, [checkShouldHide]);

  // Mouse event handlers for hovercard element
  const onHovercardMouseEnter = useCallback(() => {
    isMouseOverHovercard.current = true;

    // Clear any pending hide timer
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const onHovercardMouseLeave = useCallback(() => {
    isMouseOverHovercard.current = false;
    checkShouldHide();
  }, [checkShouldHide]);

  // Force close hovercard (for programmatic control)
  const closeHovercard = useCallback(() => {
    isMouseOverTrigger.current = false;
    isMouseOverHovercard.current = false;
    cleanup();
    hideHovercard();
  }, [cleanup, hideHovercard]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
      // Clear cache on unmount to prevent memory leaks
      dataCache.current.clear();
    };
  }, [cleanup]);

  // Handle viewport changes
  useEffect(() => {
    if (!hovercardState.isVisible || !triggerRef.current) return;

    const handleResize = () => {
      if (triggerRef.current) {
        const position = calculatePosition(triggerRef.current);
        setHovercardState(prev => ({
          ...prev,
          position
        }));
      }
    };

    const handleScroll = () => {
      closeHovercard();
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [hovercardState.isVisible, calculatePosition, closeHovercard]);

  return {
    hovercardState,
    triggerProps: {
      onMouseEnter: onTriggerMouseEnter,
      onMouseLeave: onTriggerMouseLeave,
      ref: triggerRef,
    },
    hovercardProps: {
      onMouseEnter: onHovercardMouseEnter,
      onMouseLeave: onHovercardMouseLeave,
      ref: hovercardRef,
    },
    closeHovercard,
  };
};