'use client';

import { useState, useEffect, useRef } from 'react';
import { Post, PARTNERSHIP_TYPES } from '@/types/post';
import { UserService } from '@/services/userService';
import { UserProfile } from '@/types/user';
import ProfilePicture from '@/components/ui/ProfilePicture';

interface PostDetailModalProps {
  post: Post;
  isOpen: boolean;
  onClose: () => void;
}

export default function PostDetailModal({ post, isOpen, onClose }: PostDetailModalProps) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  
  const partnershipType = PARTNERSHIP_TYPES.find(t => t.value === post.partnership_type);
  const createdDate = new Date(post.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const profile = await UserService.getUserProfile(post.creator_id);
        setUserProfile(profile);
      } catch (error) {
        console.error('Error fetching user profile:', error);
      }
    };

    if (post.creator_id) {
      fetchUserProfile();
    }
  }, [post.creator_id]);

  // Handle click outside modal
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.body.style.overflow = 'hidden'; // Prevent background scrolling

      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.body.style.overflow = 'unset';
      };
    }

    // Ensure cleanup when modal is closed
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Handle ESC key
  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscKey);
    }

    return () => {
      document.removeEventListener('keydown', handleEscKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop with animation */}
      <div 
        className={`absolute inset-0 bg-black transition-opacity duration-300 ${
          isOpen ? 'opacity-50' : 'opacity-0'
        }`}
      />
      
      {/* Modal Content - 70% of screen from center */}
      <div 
        ref={modalRef}
        className={`relative bg-white rounded-xl shadow-2xl overflow-hidden transform transition-all duration-300 ${
          isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
        style={{ 
          width: '70%', 
          height: '70%',
          maxWidth: '1200px',
          maxHeight: '800px',
          minWidth: '320px',
          minHeight: '400px'
        }}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-white bg-opacity-90 hover:bg-opacity-100 rounded-full shadow-md transition-all duration-200 group"
          aria-label="Close modal"
        >
          <svg 
            className="w-6 h-6 text-gray-600 group-hover:text-gray-800 transition-colors" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Banner Header */}
        <div 
          className="relative h-32 sm:h-40"
          style={{ 
            backgroundColor: userProfile?.banner_image ? 'transparent' : '#9333EA',
            backgroundImage: userProfile?.banner_image ? `url(${userProfile.banner_image})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          {/* Overlay for better text contrast */}
          <div className="absolute inset-0 bg-black bg-opacity-30"></div>
          
          {/* Profile Picture - positioned at bottom left like social media */}
          <div className="absolute bottom-0 left-6 z-10 transform translate-y-1/2">
            <ProfilePicture
              userId={post.creator_id}
              size="xl"
              photoURL={userProfile?.photoURL}
              displayName={userProfile?.displayName || userProfile?.firstName || 'User'}
              showHovercard={true}
              className="ring-4 ring-white shadow-lg"
            />
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex flex-col h-[calc(100%-8rem)] sm:h-[calc(100%-10rem)]">
          {/* Header Info */}
          <div className="px-6 py-4 border-b border-gray-200">
            {/* Partnership Type Tag - moved below banner */}
            <div className="mb-4">
              <span 
                className="inline-block px-3 py-1 rounded-full text-sm font-medium text-white shadow-sm"
                style={{ backgroundColor: partnershipType?.color || '#6B7280' }}
              >
                {partnershipType?.label || post.partnership_type}
              </span>
            </div>

            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 pr-4">
                {post.title}
              </h2>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-2 text-sm text-gray-600 ml-16 sm:ml-20">
                <span className="font-medium">
                  {userProfile?.displayName || userProfile?.firstName || 'Anonymous User'}
                </span>
                <span>•</span>
                <span>{createdDate}</span>
                <span>•</span>
                <span>{post.proposal_count} proposals</span>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-auto">
            <div className="px-6 py-4">
              {/* Quick Pitch */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Overview</h3>
                <p className="text-gray-700 text-base leading-relaxed">{post.quick_pitch}</p>
              </div>

              {/* Full Details */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Details</h3>
                <div className="prose prose-gray max-w-none">
                  <div 
                    className="text-gray-700 text-base leading-relaxed whitespace-pre-wrap"
                    dangerouslySetInnerHTML={{ 
                      __html: post.full_details.replace(/\n/g, '<br />') 
                    }}
                  />
                </div>
              </div>

              {/* Tags Section */}
              <div className="space-y-4">
                {/* Project Type Tags */}
                {post.project_type_tags && post.project_type_tags.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-2">Project Types</h4>
                    <div className="flex flex-wrap gap-2">
                      {post.project_type_tags.map((tag, index) => (
                        <span 
                          key={index}
                          className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Blockchain Tags */}
                {post.blockchain_tags && post.blockchain_tags.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-900 mb-2">Blockchain Technologies</h4>
                    <div className="flex flex-wrap gap-2">
                      {post.blockchain_tags.map((tag, index) => (
                        <span 
                          key={index}
                          className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
            <div className="flex flex-col sm:flex-row gap-3 sm:justify-end">
              <button
                onClick={() => {
                  // TODO: Implement proposal functionality in future story
                  alert('Proposal submission will be implemented in a future story');
                }}
                className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Submit Proposal
              </button>
              <button
                onClick={onClose}
                className="px-6 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}