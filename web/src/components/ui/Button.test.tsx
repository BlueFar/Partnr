import { render, screen, fireEvent } from '@testing-library/react';
import Button from './Button';

describe('Button', () => {
  it('renders with the correct label', () => {
    render(<Button label="Click Me" />);
    expect(screen.getByText('Click Me')).toBeInTheDocument();
  });

  it('calls onClick handler when clicked', () => {
    const handleClick = jest.fn();
    render(<Button label="Click Me" onClick={handleClick} />);
    fireEvent.click(screen.getByText('Click Me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('applies primary styling when primary prop is true', () => {
    render(<Button label="Primary Button" primary />);
    const button = screen.getByText('Primary Button');
    expect(button).toHaveClass('bg-blue-600');
    expect(button).toHaveClass('text-white');
  });

  it('applies secondary styling when primary prop is false', () => {
    render(<Button label="Secondary Button" primary={false} />);
    const button = screen.getByText('Secondary Button');
    expect(button).toHaveClass('bg-gray-200');
    expect(button).toHaveClass('text-gray-900');
  });

  it('applies correct size styling', () => {
    render(<Button label="Large Button" size="large" />);
    expect(screen.getByText('Large Button')).toHaveClass('px-6');
    expect(screen.getByText('Large Button')).toHaveClass('py-3');
    expect(screen.getByText('Large Button')).toHaveClass('text-lg');
  });

  it('renders children when label is not provided', () => {
    render(<Button><span>Custom Child</span></Button>);
    expect(screen.getByText('Custom Child')).toBeInTheDocument();
  });

  it('disables the button when disabled prop is true', () => {
    render(<Button label="Disabled Button" disabled />);
    const button = screen.getByText('Disabled Button');
    expect(button).toBeDisabled();
    expect(button).toHaveClass('opacity-50');
    expect(button).toHaveClass('cursor-not-allowed');
  });

  it('does not call onClick when button is disabled', () => {
    const handleClick = jest.fn();
    render(<Button label="Disabled Button" onClick={handleClick} disabled />);
    fireEvent.click(screen.getByText('Disabled Button'));
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('applies custom className', () => {
    render(<Button label="Custom Button" className="custom-class" />);
    expect(screen.getByText('Custom Button')).toHaveClass('custom-class');
  });
});