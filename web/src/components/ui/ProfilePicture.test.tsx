import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ProfilePicture from './ProfilePicture';

// Mock the Hovercard component
jest.mock('./Hovercard', () => {
  return function MockHovercard({ userId, children }: { userId: string; children: React.ReactNode }) {
    return (
      <div data-testid="hovercard" data-user-id={userId}>
        {children}
      </div>
    );
  };
});

// Mock Next.js Image component
jest.mock('next/image', () => {
  return function MockImage({ src, alt, width, height, className, ...props }: any) {
    return (
      <img 
        src={src} 
        alt={alt} 
        width={width}
        height={height}
        className={className}
        {...props}
      />
    );
  };
});

describe('ProfilePicture', () => {
  const defaultProps = {
    userId: 'user123',
    displayName: 'John Doe',
    photoURL: 'https://example.com/photo.jpg'
  };

  it('should render profile picture with image when photoURL is provided', () => {
    render(<ProfilePicture {...defaultProps} />);

    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('src', 'https://example.com/photo.jpg');
    expect(image).toHaveAttribute('alt', "John Doe's profile");
  });

  it('should render fallback avatar when photoURL is not provided', () => {
    render(<ProfilePicture userId="user123" displayName="John Doe" />);

    expect(screen.getByText('J')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('should render "U" when no displayName is provided', () => {
    render(<ProfilePicture userId="user123" />);

    expect(screen.getByText('U')).toBeInTheDocument();
  });

  it('should apply correct size styles', () => {
    const { rerender } = render(
      <ProfilePicture {...defaultProps} size="sm" />
    );

    let container = screen.getByRole('img').parentElement;
    expect(container).toHaveStyle({ width: '32px', height: '32px' });

    rerender(<ProfilePicture {...defaultProps} size="md" />);
    container = screen.getByRole('img').parentElement;
    expect(container).toHaveStyle({ width: '40px', height: '40px' });

    rerender(<ProfilePicture {...defaultProps} size="lg" />);
    container = screen.getByRole('img').parentElement;
    expect(container).toHaveStyle({ width: '48px', height: '48px' });

    rerender(<ProfilePicture {...defaultProps} size="xl" />);
    container = screen.getByRole('img').parentElement;
    expect(container).toHaveStyle({ width: '64px', height: '64px' });
  });

  it('should apply correct font size for fallback avatars', () => {
    const { rerender } = render(
      <ProfilePicture userId="user123" displayName="John" size="sm" />
    );

    let fallback = screen.getByText('J');
    expect(fallback).toHaveStyle({ fontSize: '12px' });

    rerender(<ProfilePicture userId="user123" displayName="John" size="md" />);
    fallback = screen.getByText('J');
    expect(fallback).toHaveStyle({ fontSize: '16px' });

    rerender(<ProfilePicture userId="user123" displayName="John" size="lg" />);
    fallback = screen.getByText('J');
    expect(fallback).toHaveStyle({ fontSize: '18px' });

    rerender(<ProfilePicture userId="user123" displayName="John" size="xl" />);
    fallback = screen.getByText('J');
    expect(fallback).toHaveStyle({ fontSize: '24px' });
  });

  it('should wrap with Hovercard by default', () => {
    render(<ProfilePicture {...defaultProps} />);

    const hovercard = screen.getByTestId('hovercard');
    expect(hovercard).toBeInTheDocument();
    expect(hovercard).toHaveAttribute('data-user-id', 'user123');
  });

  it('should not wrap with Hovercard when showHovercard is false', () => {
    render(<ProfilePicture {...defaultProps} showHovercard={false} />);

    expect(screen.queryByTestId('hovercard')).not.toBeInTheDocument();
  });

  it('should not wrap with Hovercard when userId is empty', () => {
    render(<ProfilePicture userId="" displayName="John" showHovercard={true} />);

    expect(screen.queryByTestId('hovercard')).not.toBeInTheDocument();
  });

  it('should handle click events', () => {
    const onClick = jest.fn();
    render(<ProfilePicture {...defaultProps} onClick={onClick} />);

    const profilePicture = screen.getByRole('img').parentElement;
    fireEvent.click(profilePicture!);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should apply custom className', () => {
    render(<ProfilePicture {...defaultProps} className="custom-class" />);

    const container = screen.getByRole('img').parentElement;
    expect(container).toHaveClass('custom-class');
  });

  it('should have cursor-pointer class by default', () => {
    render(<ProfilePicture {...defaultProps} />);

    const container = screen.getByRole('img').parentElement;
    expect(container).toHaveClass('cursor-pointer');
  });

  it('should have hover scale effect', () => {
    render(<ProfilePicture {...defaultProps} />);

    const container = screen.getByRole('img').parentElement;
    expect(container).toHaveClass('hover:scale-105');
  });

  it('should have rounded-full class for circular shape', () => {
    render(<ProfilePicture {...defaultProps} />);

    const container = screen.getByRole('img').parentElement;
    expect(container).toHaveClass('rounded-full');
  });

  it('should handle long display names by showing first letter', () => {
    render(<ProfilePicture userId="user123" displayName="Very Long Display Name" />);

    expect(screen.getByText('V')).toBeInTheDocument();
  });

  it('should be case insensitive for first letter display', () => {
    render(<ProfilePicture userId="user123" displayName="john doe" />);

    expect(screen.getByText('J')).toBeInTheDocument();
  });

  it('should use correct image dimensions based on size', () => {
    const { rerender } = render(<ProfilePicture {...defaultProps} size="sm" />);
    
    let image = screen.getByRole('img');
    expect(image).toHaveAttribute('width', '32');
    expect(image).toHaveAttribute('height', '32');

    rerender(<ProfilePicture {...defaultProps} size="xl" />);
    image = screen.getByRole('img');
    expect(image).toHaveAttribute('width', '64');
    expect(image).toHaveAttribute('height', '64');
  });

  it('should have object-cover class for images', () => {
    render(<ProfilePicture {...defaultProps} />);

    const image = screen.getByRole('img');
    expect(image).toHaveClass('object-cover', 'w-full', 'h-full');
  });

  it('should have proper accessibility attributes', () => {
    render(<ProfilePicture {...defaultProps} />);

    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('alt', "John Doe's profile");
  });

  it('should handle special characters in display name', () => {
    render(<ProfilePicture userId="user123" displayName="José María" />);

    expect(screen.getByText('J')).toBeInTheDocument();
  });

  it('should handle empty string display name', () => {
    render(<ProfilePicture userId="user123" displayName="" />);

    expect(screen.getByText('U')).toBeInTheDocument();
  });

  it('should maintain aspect ratio with overflow hidden', () => {
    render(<ProfilePicture {...defaultProps} />);

    const container = screen.getByRole('img').parentElement;
    expect(container).toHaveClass('overflow-hidden');
  });
});