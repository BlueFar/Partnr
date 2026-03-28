import React from 'react';
import Image from 'next/image';
import { HovercardData } from '../../types/hovercard';
import { getProjectTypeColor, getProjectTypeName } from '../../constants/projectTypes';
import { getBlockchainDisplayName } from '../../constants/blockchains';
import { validateSocialUrl } from '../../utils/socialUrlValidator';

interface HovercardContentProps {
  data: HovercardData | null;
  isLoading: boolean;
  error: string | null;
  onViewProfile: () => void;
}

const HovercardContent: React.FC<HovercardContentProps> = ({
  data,
  isLoading,
  error,
  onViewProfile
}) => {
  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-24 bg-gray-200 rounded-t-lg"></div>
        <div className="relative px-4 pb-4">
          <div className="w-16 h-16 bg-gray-200 rounded-full -mt-8 border-4 border-white"></div>
          <div className="mt-2 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-3 bg-gray-200 rounded w-full"></div>
            <div className="h-3 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-center">
        <div className="text-red-500 text-sm mb-2">Failed to load profile</div>
        <button
          onClick={onViewProfile}
          className="text-blue-500 hover:text-blue-700 text-sm underline"
        >
          View Full Profile
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-4 text-center text-gray-500 text-sm">
        Profile not found
      </div>
    );
  }

  const projectName = data.projectName || 'Unnamed Project';
  const projectDescription = data.projectDescription || '';
  const shouldTruncate = projectDescription.length > 150; // Approximate character limit for 4 lines
  const truncatedDescription = shouldTruncate ? projectDescription.substring(0, 147) + '...' : projectDescription;

  // Social media links with icons and validation
  const socialLinks = [
    {
      platform: 'website' as const,
      url: data.profile_details?.website,
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
        </svg>
      ),
      label: 'Website'
    },
    {
      platform: 'x' as const,
      url: data.social_links?.x,
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      ),
      label: 'X (Twitter)'
    },
    {
      platform: 'discord' as const,
      url: data.social_links?.discord,
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.317 4.492c-1.53-.69-3.17-1.2-4.885-1.49a.075.075 0 0 0-.079.036c-.21.369-.444.85-.608 1.23a18.566 18.566 0 0 0-5.487 0 12.36 12.36 0 0 0-.617-1.23A.077.077 0 0 0 8.562 3c-1.714.29-3.354.8-4.885 1.491a.07.07 0 0 0-.032.027C.533 9.093-.32 13.555.099 17.961a.08.08 0 0 0 .031.055 20.03 20.03 0 0 0 5.993 2.98.078.078 0 0 0 .084-.026 13.83 13.83 0 0 0 1.226-1.963.074.074 0 0 0-.041-.104 13.201 13.201 0 0 1-1.872-.878.075.075 0 0 1-.008-.125c.126-.093.252-.19.372-.287a.075.075 0 0 1 .078-.01c3.927 1.764 8.18 1.764 12.061 0a.075.075 0 0 1 .079.009c.12.098.246.195.373.288a.075.075 0 0 1-.006.125c-.598.344-1.22.635-1.873.877a.075.075 0 0 0-.041.105c.36.687.772 1.341 1.225 1.962a.077.077 0 0 0 .084.028 19.963 19.963 0 0 0 6.002-2.981.076.076 0 0 0 .032-.054c.5-5.094-.838-9.52-3.549-13.442a.06.06 0 0 0-.031-.028zM8.02 15.278c-1.182 0-2.157-1.069-2.157-2.38 0-1.312.956-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.956 2.38-2.157 2.38zm7.975 0c-1.183 0-2.157-1.069-2.157-2.38 0-1.312.955-2.38 2.157-2.38 1.21 0 2.176 1.077 2.157 2.38 0 1.312-.946 2.38-2.157 2.38z"/>
        </svg>
      ),
      label: 'Discord'
    },
    {
      platform: 'telegram' as const,
      url: data.social_links?.telegram,
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
        </svg>
      ),
      label: 'Telegram'
    }
  ].filter(link => {
    if (!link.url) return false;
    // For website, use basic URL validation; for social media, use specific validation
    if (link.platform === 'website') {
      return link.url.startsWith('http://') || link.url.startsWith('https://');
    }
    const validation = validateSocialUrl(link.url, link.platform);
    return validation.isValid;
  }).map(link => ({
    ...link,
    // Use sanitized URL if available, otherwise original URL for websites
    url: link.platform === 'website' 
      ? link.url 
      : (validateSocialUrl(link.url!, link.platform).sanitizedUrl || link.url)
  }));

  // Tag display logic with truncation
  const projectTypes = data.project_types || [];
  const blockchainSupport = data.blockchain_support || [];
  
  const maxVisibleTags = 4; // Show max 4 tags before "+X more"
  const allTags = [
    ...projectTypes.map(type => ({
      text: getProjectTypeName(type),
      color: getProjectTypeColor(type),
      type: 'project'
    })),
    ...blockchainSupport.map(blockchain => ({
      text: getBlockchainDisplayName(blockchain),
      color: '#6B7280', // Gray color for blockchain tags
      type: 'blockchain'
    }))
  ];

  const visibleTags = allTags.slice(0, maxVisibleTags);
  const remainingTagsCount = allTags.length - maxVisibleTags;

  return (
    <div className="bg-white rounded-lg shadow-xl border overflow-hidden w-96">
      {/* Banner background with profile picture overlay */}
      <div className="relative">
        <div 
          className="h-24 bg-gradient-to-r from-blue-500 to-purple-600"
          style={{
            backgroundImage: data.profile_details?.banner_url 
              ? `url(${data.profile_details.banner_url})`
              : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        />
        <div className="absolute -bottom-8 left-4">
          <div className="relative w-16 h-16">
            {data.photoURL ? (
              <Image
                src={data.photoURL}
                alt={`${projectName}'s profile`}
                fill
                className="rounded-full border-4 border-white object-cover"
                sizes="64px"
              />
            ) : (
              <div className="w-16 h-16 bg-gray-300 rounded-full border-4 border-white flex items-center justify-center">
                <span className="text-gray-600 text-xl font-semibold">
                  {projectName.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="pt-10 px-4 pb-6 min-h-[200px]">
        {/* Project Name */}
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          {projectName}
        </h3>

        {/* Project Description */}
        {projectDescription && (
          <p className="text-sm text-gray-600 mb-3 leading-relaxed">
            {truncatedDescription}
          </p>
        )}

        {/* Social Media Links */}
        {socialLinks.length > 0 && (
          <div className="flex space-x-3 mb-3">
            {socialLinks.map((link) => (
              <a
                key={link.platform}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-600 hover:text-gray-900 transition-colors"
                title={link.label}
              >
                {link.icon}
              </a>
            ))}
          </div>
        )}

        {/* Project Type and Blockchain Tags */}
        {allTags.length > 0 && (
          <div className="mb-3">
            <div className="flex flex-wrap gap-1.5">
              {visibleTags.map((tag, index) => (
                <span
                  key={`${tag.type}-${index}`}
                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium text-white"
                  style={{ backgroundColor: tag.color }}
                >
                  {tag.text}
                </span>
              ))}
              {remainingTagsCount > 0 && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                  +{remainingTagsCount} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* View Full Profile Action */}
        {(shouldTruncate || remainingTagsCount > 0) && (
          <button
            onClick={onViewProfile}
            className="text-blue-500 hover:text-blue-700 text-sm font-medium transition-colors"
          >
            Click to view full profile
          </button>
        )}
      </div>
    </div>
  );
};

export default HovercardContent;