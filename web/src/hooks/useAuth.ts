import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { setUser, setLoading, setError, clearError, logout as logoutAction } from '@/store/slices/authSlice';
import { auth, db } from '@/lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  User as FirebaseUser
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { createTrialSubscription } from '@/utils/createTrialSubscription';
import { UserService } from '@/services/userService';

export const useAuth = () => {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, loading, error } = useAppSelector((state) => state.auth);

  useEffect(() => {
    console.log('useAuth: Setting up onAuthStateChanged listener');
    
    try {
      const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
        console.log('onAuthStateChanged triggered:', { 
          user: firebaseUser ? { uid: firebaseUser.uid, email: firebaseUser.email } : null,
          timestamp: new Date().toISOString()
        });
        
        try {
          if (firebaseUser) {
            // User is signed in
            const userData = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
              photoURL: firebaseUser.photoURL,
            };
            console.log('Setting user data:', userData);
            dispatch(setUser(userData));
          } else {
            // User is signed out
            console.log('User signed out, clearing user data');
            dispatch(setUser(null));
          }
          dispatch(setLoading(false)); // Set loading to false after auth state is determined
        } catch (error) {
          console.error('Error in onAuthStateChanged callback:', error);
          dispatch(setError(error instanceof Error ? error.message : 'Auth state change error'));
          dispatch(setLoading(false));
        }
      }, (error) => {
        console.error('onAuthStateChanged error callback:', error);
        dispatch(setError(error.message));
        dispatch(setLoading(false));
      });

      return () => {
        console.log('useAuth: Cleaning up onAuthStateChanged listener');
        unsubscribe();
      };
    } catch (error) {
      console.error('Error setting up onAuthStateChanged:', error);
      dispatch(setError(error instanceof Error ? error.message : 'Auth setup error'));
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  const register = async (email: string, password: string, displayName?: string) => {
    dispatch(setLoading(true));
    dispatch(clearError());
    
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Create user document in Firestore with initial data
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: displayName || '',
        photoURL: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        subscription_status: 'trial', // Will be updated by createTrialSubscription
      });
      
      // Create a 3-month trial subscription automatically
      await createTrialSubscription(user.uid, user.email!);
      
      dispatch(setLoading(false)); // Set loading to false on success
      return user;
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      dispatch(setError(errorMessage));
      dispatch(setLoading(false)); // Set loading to false on error
      return null;
    }
  };

  const login = async (emailOrUsername: string, password: string) => {
    dispatch(setLoading(true));
    dispatch(clearError());
    
    try {
      let emailToUse = emailOrUsername;
      
      // Check if input is username (doesn't contain @ symbol)
      if (!emailOrUsername.includes('@')) {
        try {
          const userByUsername = await UserService.getUserByUsername(emailOrUsername);
          if (userByUsername) {
            emailToUse = userByUsername.email;
          } else {
            dispatch(setError('Username not found'));
            dispatch(setLoading(false));
            return null;
          }
        } catch (error) {
          console.error('Error looking up username:', error);
          dispatch(setError('Failed to lookup username'));
          dispatch(setLoading(false));
          return null;
        }
      }
      
      const userCredential = await signInWithEmailAndPassword(auth, emailToUse, password);
      dispatch(setLoading(false)); // Set loading to false on success
      return userCredential.user;
    } catch (error: unknown) {
      let errorMessage = 'An unknown error occurred';
      if (error instanceof Error) {
        if (error.message.includes('user-not-found') || error.message.includes('invalid-credential')) {
          errorMessage = 'Invalid email/username or password';
        } else if (error.message.includes('wrong-password')) {
          errorMessage = 'Invalid email/username or password';
        } else {
          errorMessage = error.message;
        }
      }
      dispatch(setError(errorMessage));
      dispatch(setLoading(false)); // Set loading to false on error
      return null;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      dispatch(logoutAction());
      return { success: true };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      dispatch(setError(errorMessage));
      return { success: false, error: errorMessage };
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!auth.currentUser) {
      return { success: false, error: 'User not authenticated' };
    }

    try {
      dispatch(setLoading(true));
      dispatch(clearError());

      // Re-authenticate user before changing password
      const credential = EmailAuthProvider.credential(
        auth.currentUser.email!,
        currentPassword
      );
      
      await reauthenticateWithCredential(auth.currentUser, credential);
      
      // Update password
      await updatePassword(auth.currentUser, newPassword);
      
      dispatch(setLoading(false));
      return { success: true };
    } catch (error) {
      dispatch(setLoading(false));
      let errorMessage = 'Failed to change password';
      
      if (error instanceof Error) {
        if (error.message.includes('wrong-password') || error.message.includes('invalid-credential')) {
          errorMessage = 'Current password is incorrect';
        } else if (error.message.includes('weak-password')) {
          errorMessage = 'New password is too weak';
        } else {
          errorMessage = error.message;
        }
      }
      
      dispatch(setError(errorMessage));
      return { success: false, error: errorMessage };
    }
  };

  return {
    user,
    isAuthenticated,
    loading,
    error,
    register,
    registerUser: register, // Alias for compatibility with registration page
    login,
    logout,
    changePassword,
    clearError: () => dispatch(clearError()),
  };
};