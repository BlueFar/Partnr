import React from 'react';
import { useRouter } from 'next/navigation';
import Hovercard from './Hovercard';

interface UserNameProps {
  userId: string;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  showHovercard?: boolean;
  variant?: 'body' | 'subtitle' | 'title';
  className?: string;
  onClick?: () => void;
  asLink?: boolean;
}

const variantStyles = {
  body: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#374151'
  },
  subtitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#1f2937'
  },
  title: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#111827'
  }
};

const UserName: React.FC<UserNameProps> = ({
  userId,
  displayName,
  firstName,
  lastName,
  showHovercard = true,
  variant = 'body',
  className = '',
  onClick,
  asLink = false
}) => {
  const router = useRouter();

  const name = displayName || 
    (firstName && lastName ? `${firstName} ${lastName}` : 
     firstName || lastName) || 
    'Anonymous User';

  const style = variantStyles[variant];

  const nameElement = (
    <span
      onClick={onClick || (asLink ? () => router.push(`/profile/${userId}`) : undefined)}
      className={`${asLink || onClick ? 'cursor-pointer hover:underline' : ''} ${className}`}
      style={style}
    >
      {name}
    </span>
  );

  if (showHovercard && userId) {
    return (
      <Hovercard userId={userId}>
        {nameElement}
      </Hovercard>
    );
  }

  return nameElement;
};

export default UserName;