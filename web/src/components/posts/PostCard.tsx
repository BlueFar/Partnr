'use client';

import { useState, useEffect } from 'react';
import { Post, PARTNERSHIP_TYPES } from '@/types/post';
import { UserService } from '@/services/userService';
import { UserProfile } from '@/types/user';
import ProfilePicture from '@/components/ui/ProfilePicture';

interface PostCardProps {
  post: Post;
  onClick: () => void;
  type?: 'explore' | 'my-posts';
  onUpdate?: () => void;
}

export default function PostCard({ post, onClick, type = 'explore', onUpdate }: PostCardProps) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const partnershipType = PARTNERSHIP_TYPES.find(t => t.value === post.partnership_type);
  const createdDate = new Date(post.created_at).toLocaleDateString();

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

  // For Explore page cards
  if (type === 'explore') {
    return (
      <div 
        onClick={onClick}
        className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-lg hover:scale-[1.02] transition-all duration-200 cursor-pointer group"
        style={{ aspectRatio: '5/7' }}
      >
        {/* Banner Background */}
        <div 
          className="relative h-28"
          style={{ 
            backgroundColor: post.banner_image ? 'transparent' : '#9333EA',
            backgroundImage: post.banner_image ? `url(${post.banner_image})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          {/* Overlay for better text contrast */}
          <div className="absolute inset-0 bg-black bg-opacity-20"></div>
          
          {/* Profile Picture - positioned at bottom left like social media */}
          <div className="absolute bottom-0 left-4 z-10 transform translate-y-1/2">
            <ProfilePicture
              userId={post.creator_id}
              size="lg"
              photoURL={userProfile?.photoURL}
              displayName={userProfile?.displayName || userProfile?.firstName || 'User'}
              showHovercard={true}
              className="ring-4 ring-white shadow-lg"
            />
          </div>
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col h-[calc(100%-7rem)]">
          {/* Partnership Type Tag - moved below banner and offset to avoid profile picture */}
          <div className="mb-3 ml-12">
            <span 
              className="inline-block px-2 py-1 rounded-full text-xs font-medium text-white shadow-sm"
              style={{ backgroundColor: partnershipType?.color || '#6B7280' }}
            >
              {partnershipType?.label || post.partnership_type}
            </span>
          </div>

          {/* Creator Name and Date */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 truncate">
              {userProfile?.displayName || userProfile?.firstName || 'Anonymous User'}
            </span>
            <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
              {createdDate}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-base font-semibold text-gray-900 mb-2 leading-tight line-clamp-2 group-hover:text-blue-700 transition-colors">
            {post.title}
          </h3>

          {/* Quick Pitch */}
          <div className="flex-1 mb-3">
            <p className="text-sm text-gray-600 line-clamp-3">{post.quick_pitch}</p>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between text-xs text-gray-500 mt-auto">
            <div className="flex items-center gap-1">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>{post.proposal_count} proposals</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // For My Posts page (existing functionality) - preserve original behavior
  const handleEditPost = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (typeof window !== 'undefined') {
        window.location.href = `/posts/create?edit=${post.id}`;
      }
    } catch (error) {
      console.error('Error navigating to edit post:', error);
    }
  };

  const handleEndCampaign = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to end this campaign? This action cannot be undone.')) {
      try {
        const { PostService } = await import('@/services/postService');
        await PostService.updatePostStatus(post.id, 'ended');
        if (onUpdate) {
          onUpdate();
        }
      } catch (error) {
        console.error('Error ending campaign:', error);
        alert('Failed to end campaign. Please try again.');
      }
    }
  };

  const handleRevivePost = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to revive this post? It will become active again.')) {
      try {
        const { PostService } = await import('@/services/postService');
        await PostService.updatePostStatus(post.id, 'active');
        if (onUpdate) {
          onUpdate();
        }
      } catch (error) {
        console.error('Error reviving post:', error);
        alert('Failed to revive post. Please try again.');
      }
    }
  };

  const handleDeletePost = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this post? This action cannot be undone.')) {
      try {
        const { PostService } = await import('@/services/postService');
        await PostService.deletePost(post.id);
        if (onUpdate) {
          onUpdate();
        }
      } catch (error) {
        console.error('Error deleting post:', error);
        alert('Failed to delete post. Please try again.');
      }
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 hover:shadow-md transition-shadow relative h-80 flex flex-col">
      {/* Original My Posts card implementation */}
      <div 
        className="h-3 rounded-t-lg mb-4 -mx-6 -mt-6"
        style={{ backgroundColor: partnershipType?.color || '#6B7280' }}
      ></div>

      {/* Action buttons for active posts */}
      {post.status === 'active' && (
        <div className="absolute top-4 right-4 flex gap-2">
          {/* Edit Post Button */}
          <button
            onClick={handleEditPost}
            className="p-3 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors shadow-sm border border-gray-200"
            title="Edit Post"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          
          {/* End Campaign Button */}
          <button
            onClick={handleEndCampaign}
            className="p-3 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shadow-sm border border-gray-200"
            title="End Campaign"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
              <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zM12 6a.75.75 0 01.75.75v6a.75.75 0 01-1.5 0V6.75A.75.75 0 0112 6zm0 10.5a.75.75 0 100 1.5.75.75 0 000-1.5z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      )}

      {/* Action buttons for past posts */}
      {post.status === 'ended' && (
        <div className="absolute top-4 right-4 flex gap-2">
          {/* Revive Post Button */}
          <button
            onClick={handleRevivePost}
            className="p-3 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors shadow-sm border border-gray-200"
            title="Revive Post"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
          
          {/* Delete Post Button */}
          <button
            onClick={handleDeletePost}
            className="p-3 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shadow-sm border border-gray-200"
            title="Delete Post"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )}

      <div className="flex flex-col h-full">
        <div className="flex items-start gap-3 mb-3">
          <div className="flex-shrink-0">
            <ProfilePicture
              userId={post.creator_id}
              size="md"
              photoURL={userProfile?.photoURL}
              displayName={userProfile?.displayName || userProfile?.firstName || 'User'}
              showHovercard={true}
            />
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-medium text-gray-700">
                {userProfile?.displayName || userProfile?.firstName || 'Anonymous User'}
              </span>
              <span className="text-xs text-gray-500">•</span>
              <span className="text-xs text-gray-500">{createdDate}</span>
            </div>
            <h3 className="text-base font-semibold text-gray-900 mb-2 leading-tight line-clamp-2">{post.title}</h3>
          </div>
        </div>

        <div className="flex-1 mb-3">
          <p className="text-gray-600 text-sm line-clamp-4">{post.quick_pitch}</p>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
          <div className="flex items-center gap-1">
            <div 
              className="w-3 h-3 rounded"
              style={{ backgroundColor: partnershipType?.color || '#6B7280' }}
            ></div>
            <span className="text-xs">{partnershipType?.label || post.partnership_type}</span>
          </div>
          
          <div className="flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span className="text-xs">{post.proposal_count} proposals</span>
          </div>
        </div>
      </div>
    </div>
  );
}