import { renderHook, act } from '@testing-library/react';
import { useProfile } from './useProfile';
import { useAuth } from './useAuth';
import { updateDoc, getDoc } from 'firebase/firestore';

// Mock dependencies
jest.mock('./useAuth');
jest.mock('firebase/firestore', () => ({
  doc: jest.fn(() => ({ id: 'mock-doc-ref' })),
  updateDoc: jest.fn(),
  getDoc: jest.fn(),
  serverTimestamp: jest.fn(() => 'mocked-timestamp')
}));

jest.mock('@/lib/firebase', () => ({
  db: 'mocked-db'
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUpdateDoc = updateDoc as jest.MockedFunction<typeof updateDoc>;
const mockGetDoc = getDoc as jest.MockedFunction<typeof getDoc>;

describe('useProfile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { uid: 'test-user-123', email: 'test@example.com', displayName: 'Test User' },
      loading: false,
      error: null,
      login: jest.fn(),
      register: jest.fn(),
      logout: jest.fn()
    });
  });

  describe('updateProfile', () => {
    it('should successfully update profile with valid data', async () => {
      mockUpdateDoc.mockResolvedValue(undefined);

      const { result } = renderHook(() => useProfile());

      const profileData = {
        displayName: 'John Doe',
        username: 'johndoe',
        website: 'https://example.com',
        discord: 'https://discord.gg/testinvite',
        x: 'https://x.com/testuser',
        telegram: 'https://t.me/testuser',
        projectName: 'Amazing Project',
        projectDescription: 'A revolutionary DeFi platform',
        project_types: ['DeFi', 'NFT'],
        blockchain_support: ['ETHEREUM', 'BSC']
      };

      let updateResult: { success: boolean; error?: string; };
      await act(async () => {
        updateResult = await result.current.updateProfile(profileData);
      });

      expect(updateResult.success).toBe(true);
      expect(updateResult.error).toBeUndefined();
      expect(mockUpdateDoc).toHaveBeenCalledWith(
        { id: 'mock-doc-ref' },
        expect.objectContaining({
          displayName: profileData.displayName,
          username: profileData.username,
          projectName: profileData.projectName,
          projectDescription: profileData.projectDescription,
          profile_details: {
            website: profileData.website
          },
          social_links: {
            discord: profileData.discord,
            x: profileData.x,
            telegram: profileData.telegram
          },
          project_types: profileData.project_types,
          blockchain_support: profileData.blockchain_support,
          updated_at: 'mocked-timestamp'
        })
      );
    });

    it('should handle empty optional fields correctly', async () => {
      mockUpdateDoc.mockResolvedValue(undefined);

      const { result } = renderHook(() => useProfile());

      const profileData = {
        displayName: 'John Doe',
        username: 'johndoe',
        website: '',
        discord: '',
        x: '',
        telegram: '',
        projectName: '',
        projectDescription: '',
        project_types: [],
        blockchain_support: []
      };

      await act(async () => {
        await result.current.updateProfile(profileData);
      });

      expect(mockUpdateDoc).toHaveBeenCalledWith(
        { id: 'mock-doc-ref' },
        expect.objectContaining({
          displayName: profileData.displayName,
          username: profileData.username,
          profile_details: {},
          social_links: {},
          project_types: [],
          blockchain_support: [],
          updated_at: 'mocked-timestamp'
        })
      );
    });

    it('should return error when user is not authenticated', async () => {
      mockUseAuth.mockReturnValue({
        user: null,
        loading: false,
        error: null,
        login: jest.fn(),
        register: jest.fn(),
        logout: jest.fn()
      });

      const { result } = renderHook(() => useProfile());

      const profileData = {
        displayName: 'Test User',
        username: 'testuser',
        bio: 'This is a test bio',
        website: '',
        discord: '',
        x: '',
        telegram: '',
        projectName: '',
        projectDescription: '',
        project_types: [],
        blockchain_support: []
      };

      let updateResult: { success: boolean; error?: string; };
      await act(async () => {
        updateResult = await result.current.updateProfile(profileData);
      });

      expect(updateResult.success).toBe(false);
      expect(updateResult.error).toBe('User not authenticated');
      expect(mockUpdateDoc).not.toHaveBeenCalled();
    });

    it('should handle Firebase permission-denied error', async () => {
      const permissionError = new Error('permission-denied: User does not have permission');
      mockUpdateDoc.mockRejectedValue(permissionError);

      const { result } = renderHook(() => useProfile());

      const profileData = {
        displayName: 'Test User',
        username: 'testuser', 
        bio: 'This is a test bio',
        website: '',
        discord: '',
        x: '',
        telegram: '',
        projectName: '',
        projectDescription: '',
        project_types: [],
        blockchain_support: []
      };

      let updateResult: { success: boolean; error?: string; };
      await act(async () => {
        updateResult = await result.current.updateProfile(profileData);
      });

      expect(updateResult.success).toBe(false);
      expect(updateResult.error).toBe('Permission denied. Please check your authentication.');
    });

    it('should handle Firebase invalid-argument error', async () => {
      const invalidError = new Error('invalid-argument: Invalid data provided');
      mockUpdateDoc.mockRejectedValue(invalidError);

      const { result } = renderHook(() => useProfile());

      const profileData = {
        displayName: 'Test User',
        username: 'testuser',
        bio: 'This is a test bio',
        website: '',
        discord: '',
        x: '',
        telegram: '',
        projectName: '',
        projectDescription: '',
        project_types: [],
        blockchain_support: []
      };

      let updateResult: { success: boolean; error?: string; };
      await act(async () => {
        updateResult = await result.current.updateProfile(profileData);
      });

      expect(updateResult.success).toBe(false);
      expect(updateResult.error).toBe('Invalid profile data. Please check your inputs.');
    });

    it('should set loading state correctly during update', async () => {
      mockUpdateDoc.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

      const { result } = renderHook(() => useProfile());

      expect(result.current.isLoading).toBe(false);

      const profileData = {
        displayName: 'Test User',
        username: 'testuser',
        bio: 'This is a test bio',
        website: '',
        discord: '',
        x: '',
        telegram: '',
        projectName: '',
        projectDescription: '',
        project_types: [],
        blockchain_support: []
      };

      act(() => {
        result.current.updateProfile(profileData);
      });

      expect(result.current.isLoading).toBe(true);

      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 150));
      });

      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('fetchProfile', () => {
    const mockFirebaseProfileData = {
      displayName: 'John Doe',
      username: 'johndoe',
      projectName: 'Amazing Project',
      projectDescription: 'A revolutionary DeFi platform',
      profile_details: {
        website: 'https://johndoe.com'
      },
      social_links: {
        discord: 'https://discord.gg/johndoe',
        x: 'https://x.com/johndoe',
        telegram: 'https://t.me/johndoe'
      },
      project_types: ['DeFi', 'NFT'],
      blockchain_support: ['ETHEREUM', 'BSC']
    };

    it('should successfully fetch complete profile data', async () => {
      const mockUserDoc = {
        exists: () => true,
        data: () => mockFirebaseProfileData
      };
      mockGetDoc.mockResolvedValueOnce(mockUserDoc as any);

      const { result } = renderHook(() => useProfile());

      let response;
      await act(async () => {
        response = await result.current.fetchProfile();
      });

      expect(response).toEqual({
        success: true,
        data: {
          displayName: 'John Doe',
          username: 'johndoe',
          website: 'https://johndoe.com',
          discord: 'https://discord.gg/johndoe',
          x: 'https://x.com/johndoe',
          telegram: 'https://t.me/johndoe',
          projectName: 'Amazing Project',
          projectDescription: 'A revolutionary DeFi platform',
          project_types: ['DeFi', 'NFT'],
          blockchain_support: ['ETHEREUM', 'BSC']
        }
      });
    });

    it('should handle missing nested fields gracefully', async () => {
      const mockUserDocWithMissingFields = {
        exists: () => true,
        data: () => ({
          displayName: 'John Doe',
          username: 'johndoe'
          // Missing profile_details, social_links, project fields
        })
      };
      mockGetDoc.mockResolvedValueOnce(mockUserDocWithMissingFields as any);

      const { result } = renderHook(() => useProfile());

      let response;
      await act(async () => {
        response = await result.current.fetchProfile();
      });

      expect(response).toEqual({
        success: true,
        data: {
          displayName: 'John Doe',
          username: 'johndoe',
          website: '',
          discord: '',
          x: '',
          telegram: '',
          projectName: '',
          projectDescription: '',
          project_types: [],
          blockchain_support: []
        }
      });
    });

    it('should handle non-existent profile document', async () => {
      const mockUserDoc = {
        exists: () => false
      };
      mockGetDoc.mockResolvedValueOnce(mockUserDoc as any);

      const { result } = renderHook(() => useProfile());

      let response;
      await act(async () => {
        response = await result.current.fetchProfile();
      });

      expect(response).toEqual({
        success: false,
        error: 'Profile not found'
      });
    });

    it('should return error when user is not authenticated', async () => {
      mockUseAuth.mockReturnValue({
        user: null,
        loading: false,
        error: null,
        login: jest.fn(),
        register: jest.fn(),
        logout: jest.fn()
      });

      const { result } = renderHook(() => useProfile());

      let response;
      await act(async () => {
        response = await result.current.fetchProfile();
      });

      expect(response).toEqual({
        success: false,
        error: 'User not authenticated'
      });
      expect(mockGetDoc).not.toHaveBeenCalled();
    });

    it('should handle fetch errors', async () => {
      const fetchError = new Error('Network error');
      mockGetDoc.mockRejectedValueOnce(fetchError);

      const { result } = renderHook(() => useProfile());

      let response;
      await act(async () => {
        response = await result.current.fetchProfile();
      });

      expect(response).toEqual({
        success: false,
        error: 'Network error'
      });
    });
  });
});