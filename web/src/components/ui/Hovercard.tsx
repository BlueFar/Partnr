import React, { useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { useHovercard } from '../../hooks/useHovercard';
import HovercardContent from './HovercardContent';
import { HovercardTriggerProps } from '../../types/hovercard';
import { UserService } from '../../services/userService';

const Hovercard: React.FC<HovercardTriggerProps> = ({
  userId,
  children,
  disabled = false
}) => {
  const router = useRouter();

  // Check if device is mobile/touch - disable hovercard on mobile
  const isMobileDevice = useCallback(() => {
    if (typeof window === 'undefined') return false;
    
    // Check for touch support and small screen size
    const hasTouchSupport = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isSmallScreen = window.innerWidth < 768; // Below md breakpoint
    
    return hasTouchSupport && isSmallScreen;
  }, []);

  // Data fetching function
  const fetchHovercardData = useCallback(async (targetUserId: string) => {
    try {
      const profile = await UserService.getUserProfile(targetUserId);
      return profile ? {
        id: profile.id,
        displayName: profile.displayName,
        firstName: profile.firstName,
        lastName: profile.lastName,
        photoURL: profile.photoURL,
        projectName: profile.projectName,
        projectDescription: profile.projectDescription,
        profile_details: profile.profile_details,
        social_links: profile.social_links,
        project_types: profile.project_types,
        blockchain_support: profile.blockchain_support
      } : null;
    } catch (error) {
      console.error('Failed to fetch hovercard data:', error);
      throw error;
    }
  }, []);

  // Navigation handler
  const handleViewProfile = useCallback(() => {
    router.push(`/profile/${userId}`);
  }, [router, userId]);

  const {
    hovercardState,
    triggerProps,
    hovercardProps
  } = useHovercard(userId, {
    onDataRequest: fetchHovercardData,
    disabled: disabled || isMobileDevice()
  });

  // Clone children with trigger props
  const triggerElement = React.cloneElement(
    React.Children.only(children) as React.ReactElement<React.HTMLAttributes<HTMLElement>>,
    {
      ...triggerProps,
      ref: (node: HTMLElement) => {
        // Handle both function and object refs
        if (typeof triggerProps.ref === 'function') {
          triggerProps.ref(node);
        } else if (triggerProps.ref) {
          (triggerProps.ref as React.MutableRefObject<HTMLElement>).current = node;
        }
        
        // If the child has its own ref, preserve it
        const childRef = (children as React.ReactElement).ref;
        if (childRef) {
          if (typeof childRef === 'function') {
            childRef(node);
          } else {
            (childRef as React.MutableRefObject<HTMLElement>).current = node;
          }
        }
      }
    }
  );

  // Render hovercard in portal if visible
  const hovercardElement = hovercardState.isVisible && (
    <div
      className="fixed z-50 pointer-events-auto"
      style={{
        left: hovercardState.position.x,
        top: hovercardState.position.y,
        animation: 'fadeIn 0.2s ease-out'
      }}
      {...hovercardProps}
    >
      <HovercardContent
        data={hovercardState.data}
        isLoading={hovercardState.isLoading}
        error={hovercardState.error}
        onViewProfile={handleViewProfile}
      />
    </div>
  );

  return (
    <>
      {triggerElement}
      {typeof document !== 'undefined' && createPortal(
        hovercardElement,
        document.body
      )}
      {/* Add global styles for animations */}
      <style jsx global>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fadeOut {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(-4px);
          }
        }
      `}</style>
    </>
  );
};

export default Hovercard;