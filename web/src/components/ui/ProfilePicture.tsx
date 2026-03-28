import React from 'react';
import Image from 'next/image';
import Hovercard from './Hovercard';

interface ProfilePictureProps {
  userId: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  photoURL?: string;
  displayName?: string;
  showHovercard?: boolean;
  className?: string;
  onClick?: () => void;
}

const sizeMap = {
  sm: { width: '32px', height: '32px', fontSize: '12px' },
  md: { width: '40px', height: '40px', fontSize: '16px' },
  lg: { width: '48px', height: '48px', fontSize: '18px' },
  xl: { width: '64px', height: '64px', fontSize: '24px' }
};

const ProfilePicture: React.FC<ProfilePictureProps> = ({
  userId,
  size = 'md',
  photoURL,
  displayName,
  showHovercard = true,
  className = '',
  onClick
}) => {
  const { width, height, fontSize } = sizeMap[size];

  const picture = (
    <div 
      onClick={onClick}
      className={`rounded-full overflow-hidden bg-gray-200 flex items-center justify-center cursor-pointer transition-transform hover:scale-105 ${className}`}
      style={{ 
        width, 
        height,
        backgroundColor: '#e5e7eb'
      }}
    >
      {photoURL ? (
        <Image
          src={photoURL}
          alt={`${displayName || 'User'}'s profile`}
          width={parseInt(width)}
          height={parseInt(height)}
          className="object-cover w-full h-full"
        />
      ) : (
        <span 
          style={{ fontSize, fontWeight: '600', color: '#374151' }}
          className="text-gray-700"
        >
          {displayName ? displayName.charAt(0).toUpperCase() : 'U'}
        </span>
      )}
    </div>
  );

  if (showHovercard && userId) {
    return (
      <Hovercard userId={userId}>
        {picture}
      </Hovercard>
    );
  }

  return picture;
};

export default ProfilePicture;