// Mock Next.js router
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: mockPush,
  })),
}));

// Mock useAuth hook
jest.mock('@/hooks/useAuth', () => ({
  useAuth: jest.fn(),
}));

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import LoginPage from './page';
import authSlice from '@/store/slices/authSlice';
import { useAuth } from '@/hooks/useAuth';

// Test store setup
const createTestStore = () => {
  return configureStore({
    reducer: {
      auth: authSlice,
    },
  });
};

const renderWithProvider = (component: React.ReactElement) => {
  const store = createTestStore();
  return render(
    <Provider store={store}>
      {component}
    </Provider>
  );
};

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

describe('LoginPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      login: jest.fn(),
      loading: false,
      error: null,
    });
  });

  it('renders login form correctly', () => {
    renderWithProvider(<LoginPage />);

    expect(screen.getByText('Partnr Login')).toBeInTheDocument();
    expect(screen.getByLabelText(/email or username/i)).toBeInTheDocument();
    expect(screen.getByTestId('password-input')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByText(/create an account/i)).toBeInTheDocument();
  });

  it('displays validation errors for empty fields', async () => {
    renderWithProvider(<LoginPage />);

    const submitButton = screen.getByRole('button', { name: /sign in/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Email or username is required')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });
  });

  it('accepts both email and username input', async () => {
    const mockLoginFn = jest.fn().mockResolvedValue({ success: true });
    mockUseAuth.mockReturnValue({
      login: mockLoginFn,
      loading: false,
      error: null,
    });
    
    renderWithProvider(<LoginPage />);

    const emailOrUsernameInput = screen.getByLabelText(/email or username/i);
    const passwordInput = screen.getByTestId('password-input');
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    // Test with email
    fireEvent.change(emailOrUsernameInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockLoginFn).toHaveBeenCalledWith('test@example.com', 'password123');
    });
    
    // Clear and test with username
    mockLoginFn.mockClear();
    fireEvent.change(emailOrUsernameInput, { target: { value: 'testuser' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockLoginFn).toHaveBeenCalledWith('testuser', 'password123');
    });
  });

  it('calls login function with correct credentials', async () => {
    const mockLoginFn = jest.fn().mockResolvedValue({ success: true });
    mockUseAuth.mockReturnValue({
      login: mockLoginFn,
      loading: false,
      error: null,
    });

    renderWithProvider(<LoginPage />);

    const emailOrUsernameInput = screen.getByLabelText(/email or username/i);
    const passwordInput = screen.getByTestId('password-input');
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    fireEvent.change(emailOrUsernameInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockLoginFn).toHaveBeenCalledWith('test@example.com', 'password123');
    });
  });

  it('redirects to dashboard on successful login', async () => {
    const mockLoginFn = jest.fn().mockResolvedValue({ success: true });
    mockUseAuth.mockReturnValue({
      login: mockLoginFn,
      loading: false,
      error: null,
    });

    renderWithProvider(<LoginPage />);

    const emailOrUsernameInput = screen.getByLabelText(/email or username/i);
    const passwordInput = screen.getByTestId('password-input');
    const submitButton = screen.getByRole('button', { name: /sign in/i });

    fireEvent.change(emailOrUsernameInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('displays error message when login fails', () => {
    const errorMessage = 'Invalid credentials';
    mockUseAuth.mockReturnValue({
      login: jest.fn(),
      loading: false,
      error: errorMessage,
    });

    renderWithProvider(<LoginPage />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('disables submit button during loading', () => {
    mockUseAuth.mockReturnValue({
      login: jest.fn(),
      loading: true,
      error: null,
    });

    renderWithProvider(<LoginPage />);

    const submitButton = screen.getByRole('button', { name: /signing in/i });
    expect(submitButton).toBeDisabled();
  });

  it('shows loading state when loading is true', () => {
    mockUseAuth.mockReturnValue({
      login: jest.fn(),
      loading: true,
      error: null,
    });

    renderWithProvider(<LoginPage />);

    // Should show loading state
    expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled();
  });
});