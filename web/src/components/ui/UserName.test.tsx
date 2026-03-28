import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import UserName from './UserName';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn()
}));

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

const mockPush = jest.fn();
const mockUseRouter = useRouter as jest.MockedFunction<typeof useRouter>;

describe('UserName', () => {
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
  });

  const defaultProps = {
    userId: 'user123',
    displayName: 'John Doe'
  };

  it('should render display name when provided', () => {
    render(<UserName {...defaultProps} />);

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should render first and last name when displayName is not provided', () => {
    render(
      <UserName 
        userId="user123" 
        firstName="John" 
        lastName="Doe" 
      />
    );

    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('should render first name only when last name is not provided', () => {
    render(
      <UserName 
        userId="user123" 
        firstName="John" 
      />
    );

    expect(screen.getByText('John')).toBeInTheDocument();
  });

  it('should render last name only when first name is not provided', () => {
    render(
      <UserName 
        userId="user123" 
        lastName="Doe" 
      />
    );

    expect(screen.getByText('Doe')).toBeInTheDocument();
  });

  it('should render fallback name when no name is provided', () => {
    render(<UserName userId="user123" />);

    expect(screen.getByText('Anonymous User')).toBeInTheDocument();
  });

  it('should prioritize displayName over first/last name', () => {
    render(
      <UserName 
        userId="user123"
        displayName="Display Name"
        firstName="First"
        lastName="Last"
      />
    );

    expect(screen.getByText('Display Name')).toBeInTheDocument();
    expect(screen.queryByText('First Last')).not.toBeInTheDocument();
  });

  it('should apply correct styles for body variant', () => {
    render(<UserName {...defaultProps} variant="body" />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).toHaveStyle({
      fontSize: '14px',
      fontWeight: '500',
      color: '#374151'
    });
  });

  it('should apply correct styles for subtitle variant', () => {
    render(<UserName {...defaultProps} variant="subtitle" />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).toHaveStyle({
      fontSize: '16px',
      fontWeight: '600',
      color: '#1f2937'
    });
  });

  it('should apply correct styles for title variant', () => {
    render(<UserName {...defaultProps} variant="title" />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).toHaveStyle({
      fontSize: '18px',
      fontWeight: '700',
      color: '#111827'
    });
  });

  it('should wrap with Hovercard by default', () => {
    render(<UserName {...defaultProps} />);

    const hovercard = screen.getByTestId('hovercard');
    expect(hovercard).toBeInTheDocument();
    expect(hovercard).toHaveAttribute('data-user-id', 'user123');
  });

  it('should not wrap with Hovercard when showHovercard is false', () => {
    render(<UserName {...defaultProps} showHovercard={false} />);

    expect(screen.queryByTestId('hovercard')).not.toBeInTheDocument();
  });

  it('should not wrap with Hovercard when userId is empty', () => {
    render(<UserName userId="" displayName="John" showHovercard={true} />);

    expect(screen.queryByTestId('hovercard')).not.toBeInTheDocument();
  });

  it('should handle click events', () => {
    const onClick = jest.fn();
    render(<UserName {...defaultProps} onClick={onClick} />);

    const nameElement = screen.getByText('John Doe');
    fireEvent.click(nameElement);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should navigate to profile when asLink is true', () => {
    render(<UserName {...defaultProps} asLink={true} />);

    const nameElement = screen.getByText('John Doe');
    fireEvent.click(nameElement);

    expect(mockPush).toHaveBeenCalledWith('/profile/user123');
  });

  it('should not navigate when asLink is false', () => {
    render(<UserName {...defaultProps} asLink={false} />);

    const nameElement = screen.getByText('John Doe');
    fireEvent.click(nameElement);

    expect(mockPush).not.toHaveBeenCalled();
  });

  it('should prefer custom onClick over asLink navigation', () => {
    const customOnClick = jest.fn();
    render(<UserName {...defaultProps} onClick={customOnClick} asLink={true} />);

    const nameElement = screen.getByText('John Doe');
    fireEvent.click(nameElement);

    expect(customOnClick).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('should apply cursor-pointer class when clickable', () => {
    render(<UserName {...defaultProps} onClick={jest.fn()} />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).toHaveClass('cursor-pointer');
  });

  it('should apply hover:underline class when clickable', () => {
    render(<UserName {...defaultProps} asLink={true} />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).toHaveClass('hover:underline');
  });

  it('should apply custom className', () => {
    render(<UserName {...defaultProps} className="custom-class" />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).toHaveClass('custom-class');
  });

  it('should not have cursor-pointer class when not clickable', () => {
    render(<UserName {...defaultProps} />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).not.toHaveClass('cursor-pointer');
  });

  it('should handle long names without breaking layout', () => {
    render(
      <UserName 
        userId="user123" 
        displayName="This Is A Very Long Display Name That Should Not Break The Layout" 
      />
    );

    const nameElement = screen.getByText('This Is A Very Long Display Name That Should Not Break The Layout');
    expect(nameElement).toBeInTheDocument();
  });

  it('should handle special characters in names', () => {
    render(
      <UserName 
        userId="user123" 
        displayName="José María González-Pérez" 
      />
    );

    expect(screen.getByText('José María González-Pérez')).toBeInTheDocument();
  });

  it('should handle empty string names', () => {
    render(
      <UserName 
        userId="user123" 
        displayName=""
        firstName=""
        lastName=""
      />
    );

    expect(screen.getByText('Anonymous User')).toBeInTheDocument();
  });

  it('should handle whitespace-only names', () => {
    render(
      <UserName 
        userId="user123" 
        displayName="   "
        firstName="  "
        lastName="  "
      />
    );

    expect(screen.getByText('Anonymous User')).toBeInTheDocument();
  });

  it('should default to body variant', () => {
    render(<UserName {...defaultProps} />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).toHaveStyle({
      fontSize: '14px',
      fontWeight: '500',
      color: '#374151'
    });
  });

  it('should render as span element', () => {
    render(<UserName {...defaultProps} />);

    const nameElement = screen.getByText('John Doe');
    expect(nameElement.tagName).toBe('SPAN');
  });

  it('should handle mixed case names correctly', () => {
    render(
      <UserName 
        userId="user123" 
        firstName="john" 
        lastName="DOE" 
      />
    );

    expect(screen.getByText('john DOE')).toBeInTheDocument();
  });

  it('should combine styles and custom className correctly', () => {
    render(
      <UserName 
        {...defaultProps} 
        variant="title"
        className="text-red-500 custom-class"
        asLink={true}
      />
    );

    const nameElement = screen.getByText('John Doe');
    expect(nameElement).toHaveClass('cursor-pointer', 'hover:underline', 'text-red-500', 'custom-class');
    expect(nameElement).toHaveStyle({
      fontSize: '18px',
      fontWeight: '700',
      color: '#111827'
    });
  });
});