// Mock Firebase modules
jest.mock('firebase/auth', () => ({
  createUserWithEmailAndPassword: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(),
  updatePassword: jest.fn(),
  reauthenticateWithCredential: jest.fn(),
  EmailAuthProvider: {
    credential: jest.fn(),
  },
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn(),
  setDoc: jest.fn(),
}));

jest.mock('@/lib/firebase', () => ({
  auth: {},
  db: {},
}));

// Mock UserService
jest.mock('@/services/userService', () => ({
  UserService: {
    getUserByUsername: jest.fn(),
  },
}));

import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useAuth } from './useAuth';
import authSlice from '@/store/slices/authSlice';

// Get mocked functions
import * as firebaseAuth from 'firebase/auth';
import * as firebaseFirestore from 'firebase/firestore';
import { UserService } from '@/services/userService';

const mockCreateUserWithEmailAndPassword = jest.mocked(firebaseAuth.createUserWithEmailAndPassword);
const mockSignInWithEmailAndPassword = jest.mocked(firebaseAuth.signInWithEmailAndPassword);
const mockSignOut = jest.mocked(firebaseAuth.signOut);
const mockOnAuthStateChanged = jest.mocked(firebaseAuth.onAuthStateChanged);
const mockSetDoc = jest.mocked(firebaseFirestore.setDoc);
const mockGetUserByUsername = jest.mocked(UserService.getUserByUsername);

// Test store setup
const createTestStore = () => {
  return configureStore({
    reducer: {
      auth: authSlice,
    },
  });
};

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const store = createTestStore();
  return <Provider store={store}>{children}</Provider>;
};

describe('useAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock successful auth state change
    mockOnAuthStateChanged.mockImplementation((auth, callback) => {
      callback(null); // Start with no user
      return jest.fn(); // Return unsubscribe function
    });
  });

  describe('register', () => {
    it('should register a user successfully', async () => {
      const mockUser = { uid: 'test-uid', email: 'test@example.com' };
      const mockUserCredential = { user: mockUser };
      
      mockCreateUserWithEmailAndPassword.mockResolvedValue(mockUserCredential);
      mockSetDoc.mockResolvedValue(undefined);

      const { result } = renderHook(() => useAuth(), { wrapper });

      let registerResult;
      await act(async () => {
        registerResult = await result.current.register('test@example.com', 'password123', 'Test User');
      });

      expect(registerResult).toEqual({ success: true });
      expect(mockCreateUserWithEmailAndPassword).toHaveBeenCalledWith({}, 'test@example.com', 'password123');
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          uid: 'test-uid',
          email: 'test@example.com',
          displayName: 'Test User',
          subscription_status: 'free',
        })
      );
    });

    it('should handle registration errors', async () => {
      const errorMessage = 'Registration failed';
      mockCreateUserWithEmailAndPassword.mockRejectedValue(new Error(errorMessage));

      const { result } = renderHook(() => useAuth(), { wrapper });

      let registerResult;
      await act(async () => {
        registerResult = await result.current.register('test@example.com', 'password123');
      });

      expect(registerResult).toEqual({ success: false, error: errorMessage });
    });
  });

  describe('login', () => {
    it('should login a user successfully', async () => {
      mockSignInWithEmailAndPassword.mockResolvedValue({});

      const { result } = renderHook(() => useAuth(), { wrapper });

      let loginResult;
      await act(async () => {
        loginResult = await result.current.login('test@example.com', 'password123');
      });

      expect(loginResult).toEqual({ success: true });
      expect(mockSignInWithEmailAndPassword).toHaveBeenCalledWith({}, 'test@example.com', 'password123');
    });

    it('should handle login errors', async () => {
      const errorMessage = 'Invalid credentials';
      mockSignInWithEmailAndPassword.mockRejectedValue(new Error(errorMessage));

      const { result } = renderHook(() => useAuth(), { wrapper });

      let loginResult;
      await act(async () => {
        loginResult = await result.current.login('test@example.com', 'wrongpassword');
      });

      expect(loginResult).toBe(null);
    });

    it('should login with username by looking up email', async () => {
      const mockUser = { uid: 'test-uid', email: 'test@example.com' };
      mockGetUserByUsername.mockResolvedValue({ uid: 'test-uid', email: 'test@example.com' });
      mockSignInWithEmailAndPassword.mockResolvedValue({ user: mockUser });

      const { result } = renderHook(() => useAuth(), { wrapper });

      let loginResult;
      await act(async () => {
        loginResult = await result.current.login('testuser', 'password123');
      });

      expect(mockGetUserByUsername).toHaveBeenCalledWith('testuser');
      expect(mockSignInWithEmailAndPassword).toHaveBeenCalledWith({}, 'test@example.com', 'password123');
      expect(loginResult).toEqual(mockUser);
    });

    it('should handle username not found error', async () => {
      mockGetUserByUsername.mockResolvedValue(null);

      const { result } = renderHook(() => useAuth(), { wrapper });

      let loginResult;
      await act(async () => {
        loginResult = await result.current.login('nonexistentuser', 'password123');
      });

      expect(mockGetUserByUsername).toHaveBeenCalledWith('nonexistentuser');
      expect(mockSignInWithEmailAndPassword).not.toHaveBeenCalled();
      expect(loginResult).toBe(null);
    });

    it('should handle username lookup service error', async () => {
      mockGetUserByUsername.mockRejectedValue(new Error('Service unavailable'));

      const { result } = renderHook(() => useAuth(), { wrapper });

      let loginResult;
      await act(async () => {
        loginResult = await result.current.login('testuser', 'password123');
      });

      expect(mockGetUserByUsername).toHaveBeenCalledWith('testuser');
      expect(mockSignInWithEmailAndPassword).not.toHaveBeenCalled();
      expect(loginResult).toBe(null);
    });
  });

  describe('logout', () => {
    it('should logout a user successfully', async () => {
      mockSignOut.mockResolvedValue(undefined);

      const { result } = renderHook(() => useAuth(), { wrapper });

      let logoutResult;
      await act(async () => {
        logoutResult = await result.current.logout();
      });

      expect(logoutResult).toEqual({ success: true });
      expect(mockSignOut).toHaveBeenCalledWith({});
    });

    it('should handle logout errors', async () => {
      const errorMessage = 'Logout failed';
      mockSignOut.mockRejectedValue(new Error(errorMessage));

      const { result } = renderHook(() => useAuth(), { wrapper });

      let logoutResult;
      await act(async () => {
        logoutResult = await result.current.logout();
      });

      expect(logoutResult).toEqual({ success: false, error: errorMessage });
    });
  });

  describe('auth state management', () => {
    it('should update user state when auth state changes', async () => {
      const mockUser = {
        uid: 'test-uid',
        email: 'test@example.com',
        displayName: 'Test User',
        photoURL: null,
      };

      // Mock auth state change with user
      mockOnAuthStateChanged.mockImplementation((auth, callback) => {
        callback(mockUser);
        return jest.fn();
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      // Wait for auth state to update
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.user).toEqual({
        uid: 'test-uid',
        email: 'test@example.com',
        displayName: 'Test User',
        photoURL: null,
      });
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('should clear user state when auth state changes to null', async () => {
      // Start with a user, then sign out
      mockOnAuthStateChanged.mockImplementation((auth, callback) => {
        callback(null); // No user initially
        return jest.fn();
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      expect(result.current.user).toBe(null);
      expect(result.current.isAuthenticated).toBe(false);
    });
  });
});