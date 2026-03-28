import { configureStore } from '@reduxjs/toolkit';
import postsReducer, {
  fetchActivePosts,
  loadMorePosts,
  fetchPostsCount,
  clearPosts,
  clearError,
  updatePost,
  removePost,
} from './postsSlice';
import { PostService } from '@/services/postService';
import { Post } from '@/types/post';

// Mock the PostService
jest.mock('@/services/postService', () => ({
  PostService: {
    getActivePosts: jest.fn(),
    getActivePostsCount: jest.fn(),
  },
}));

const mockPosts: Post[] = [
  {
    id: '1',
    title: 'Test Post 1',
    quick_pitch: 'This is a test post',
    full_details: 'Full details for test post 1',
    partnership_type: 'collaboration',
    project_type_tags: ['web3', 'defi'],
    blockchain_tags: ['ethereum'],
    creator_id: 'user1',
    creator: {
      id: 'user1',
      name: 'Test User 1',
      profile_picture: 'https://example.com/avatar1.jpg',
      banner_image: 'https://example.com/banner1.jpg',
      banner_fallback: false,
    },
    proposal_count: 5,
    status: 'active',
    created_at: new Date('2024-01-01'),
    updated_at: new Date('2024-01-01'),
  },
  {
    id: '2',
    title: 'Test Post 2',
    quick_pitch: 'Another test post',
    full_details: 'Full details for test post 2',
    partnership_type: 'sponsorship',
    project_type_tags: ['nft'],
    blockchain_tags: ['solana'],
    creator_id: 'user2',
    creator: {
      id: 'user2',
      name: 'Test User 2',
      profile_picture: 'https://example.com/avatar2.jpg',
      banner_image: null,
      banner_fallback: true,
    },
    proposal_count: 3,
    status: 'active',
    created_at: new Date('2024-01-02'),
    updated_at: new Date('2024-01-02'),
  },
];

describe('postsSlice', () => {
  let store: ReturnType<typeof configureStore>;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        posts: postsReducer,
      },
    });
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('initial state', () => {
    it('should have correct initial state', () => {
      const state = store.getState().posts;
      expect(state).toEqual({
        posts: [],
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: null,
      });
    });
  });

  describe('synchronous actions', () => {
    it('should clear posts', () => {
      // First add some posts
      store.dispatch(updatePost(mockPosts[0]));

      // Then clear them
      store.dispatch(clearPosts());

      const state = store.getState().posts;
      expect(state.posts).toEqual([]);
      expect(state.error).toBeNull();
      expect(state.hasMore).toBe(true);
      expect(state.currentPage).toBe(0);
      expect(state.lastFetchTimestamp).toBeNull();
    });

    it('should clear error', () => {
      // Manually set an error state
      const initialState = {
        posts: [],
        loading: false,
        error: 'Test error',
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: null,
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      store.dispatch(clearError());

      const state = store.getState().posts;
      expect(state.error).toBeNull();
    });

    it('should update a specific post', () => {
      // First set initial posts
      const initialState = {
        posts: [mockPosts[0]],
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: null,
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      const updatedPost = { ...mockPosts[0], title: 'Updated Title' };
      store.dispatch(updatePost(updatedPost));

      const state = store.getState().posts;
      expect(state.posts[0].title).toBe('Updated Title');
    });

    it('should not update post if id not found', () => {
      const initialState = {
        posts: [mockPosts[0]],
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: null,
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      const differentPost = { ...mockPosts[1], title: 'Updated Title' };
      store.dispatch(updatePost(differentPost));

      const state = store.getState().posts;
      expect(state.posts.length).toBe(1);
      expect(state.posts[0].title).toBe('Test Post 1'); // Unchanged
    });

    it('should remove a post', () => {
      const initialState = {
        posts: mockPosts,
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: null,
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      store.dispatch(removePost('1'));

      const state = store.getState().posts;
      expect(state.posts.length).toBe(1);
      expect(state.posts[0].id).toBe('2');
    });
  });

  describe('fetchActivePosts async thunk', () => {
    it('should handle fetchActivePosts.pending', () => {
      store.dispatch(fetchActivePosts.pending('', undefined));

      const state = store.getState().posts;
      expect(state.loading).toBe(true);
      expect(state.error).toBeNull();
    });

    it('should handle fetchActivePosts.fulfilled', async () => {
      (PostService.getActivePosts as jest.Mock).mockResolvedValue(mockPosts);

      await store.dispatch(fetchActivePosts());

      const state = store.getState().posts;
      expect(state.loading).toBe(false);
      expect(state.posts).toEqual(mockPosts);
      expect(state.hasMore).toBe(true);
      expect(state.error).toBeNull();
      expect(state.lastFetchTimestamp).toBeGreaterThan(0);
    });

    it('should handle fetchActivePosts.rejected', async () => {
      const errorMessage = 'Failed to fetch posts';
      (PostService.getActivePosts as jest.Mock).mockRejectedValue(new Error(errorMessage));

      await store.dispatch(fetchActivePosts());

      const state = store.getState().posts;
      expect(state.loading).toBe(false);
      expect(state.error).toBe(errorMessage);
      expect(state.posts).toEqual([]);
    });

    it('should return cached data when within cache timeout', async () => {
      const now = Date.now();
      const initialState = {
        posts: mockPosts,
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: now - (2 * 60 * 1000), // 2 minutes ago (within 5 min cache)
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      jest.setSystemTime(now);

      await store.dispatch(fetchActivePosts());

      // Should not call PostService since data is cached
      expect(PostService.getActivePosts).not.toHaveBeenCalled();

      const state = store.getState().posts;
      expect(state.posts).toEqual(mockPosts);
    });

    it('should fetch fresh data when cache is expired', async () => {
      const now = Date.now();
      const initialState = {
        posts: [mockPosts[0]],
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: now - (6 * 60 * 1000), // 6 minutes ago (expired cache)
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      (PostService.getActivePosts as jest.Mock).mockResolvedValue(mockPosts);
      jest.setSystemTime(now);

      await store.dispatch(fetchActivePosts());

      expect(PostService.getActivePosts).toHaveBeenCalled();

      const state = store.getState().posts;
      expect(state.posts).toEqual(mockPosts);
    });

    it('should refresh data when refresh flag is true', async () => {
      const now = Date.now();
      const initialState = {
        posts: [mockPosts[0]],
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: now - (1 * 60 * 1000), // 1 minute ago (within cache)
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      (PostService.getActivePosts as jest.Mock).mockResolvedValue(mockPosts);
      jest.setSystemTime(now);

      await store.dispatch(fetchActivePosts({ refresh: true }));

      expect(PostService.getActivePosts).toHaveBeenCalled();

      const state = store.getState().posts;
      expect(state.posts).toEqual(mockPosts);
    });

    it('should handle custom page size', async () => {
      (PostService.getActivePosts as jest.Mock).mockResolvedValue(mockPosts);

      await store.dispatch(fetchActivePosts({ pageSize: 10 }));

      expect(PostService.getActivePosts).toHaveBeenCalledWith(10, undefined);
    });
  });

  describe('loadMorePosts async thunk', () => {
    it('should handle loadMorePosts.fulfilled', async () => {
      const initialState = {
        posts: [mockPosts[0]],
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: Date.now(),
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      const newPosts = [mockPosts[1]];
      (PostService.getActivePosts as jest.Mock).mockResolvedValue(newPosts);

      await store.dispatch(loadMorePosts(20));

      const state = store.getState().posts;
      expect(state.posts).toEqual([mockPosts[0], mockPosts[1]]);
      expect(state.currentPage).toBe(1);
      expect(state.hasMore).toBe(false); // Since newPosts.length < pageSize
    });

    it('should handle loadMorePosts.rejected', async () => {
      const initialState = {
        posts: [mockPosts[0]],
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: Date.now(),
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      const errorMessage = 'Failed to load more posts';
      (PostService.getActivePosts as jest.Mock).mockRejectedValue(new Error(errorMessage));

      await store.dispatch(loadMorePosts(20));

      const state = store.getState().posts;
      expect(state.error).toBe(errorMessage);
      expect(state.posts).toEqual([mockPosts[0]]); // Unchanged
    });

    it('should not fetch when hasMore is false', async () => {
      const initialState = {
        posts: [mockPosts[0]],
        loading: false,
        error: null,
        hasMore: false,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: Date.now(),
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      await store.dispatch(loadMorePosts(20));

      expect(PostService.getActivePosts).not.toHaveBeenCalled();
    });

    it('should not fetch when loading is true', async () => {
      const initialState = {
        posts: [mockPosts[0]],
        loading: true,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: Date.now(),
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      await store.dispatch(loadMorePosts(20));

      expect(PostService.getActivePosts).not.toHaveBeenCalled();
    });

    it('should filter duplicate posts', async () => {
      const initialState = {
        posts: [mockPosts[0]],
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        totalCount: 0,
        lastFetchTimestamp: Date.now(),
      };

      const store = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: { posts: initialState },
      });

      // Return the same post that's already in the state
      (PostService.getActivePosts as jest.Mock).mockResolvedValue([mockPosts[0], mockPosts[1]]);

      await store.dispatch(loadMorePosts(20));

      const state = store.getState().posts;
      // Should only have 2 posts total (no duplicates)
      expect(state.posts.length).toBe(2);
      expect(state.posts[0].id).toBe('1');
      expect(state.posts[1].id).toBe('2');
    });
  });

  describe('fetchPostsCount async thunk', () => {
    it('should handle fetchPostsCount.fulfilled', async () => {
      (PostService.getActivePostsCount as jest.Mock).mockResolvedValue(42);

      await store.dispatch(fetchPostsCount());

      const state = store.getState().posts;
      expect(state.totalCount).toBe(42);
    });

    it('should handle fetchPostsCount.rejected', async () => {
      const errorMessage = 'Failed to fetch posts count';
      (PostService.getActivePostsCount as jest.Mock).mockRejectedValue(new Error(errorMessage));

      await store.dispatch(fetchPostsCount());

      // Error is handled but doesn't update state since it's not critical data
      const state = store.getState().posts;
      expect(state.totalCount).toBe(0); // Unchanged
    });
  });

  describe('loading states', () => {
    it('should set loading to true only for initial fetch', () => {
      store.dispatch(fetchActivePosts.pending('', undefined));

      let state = store.getState().posts;
      expect(state.loading).toBe(true);

      // Simulate having posts already
      const storeWithPosts = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: {
          posts: {
            posts: mockPosts,
            loading: false,
            error: null,
            hasMore: true,
            currentPage: 0,
            totalCount: 0,
            lastFetchTimestamp: Date.now(),
          },
        },
      });

      storeWithPosts.dispatch(fetchActivePosts.pending('', { refresh: false }));

      state = storeWithPosts.getState().posts;
      expect(state.loading).toBe(false); // Should not show loading for pagination
    });

    it('should set loading to true for refresh', () => {
      const storeWithPosts = configureStore({
        reducer: { posts: postsReducer },
        preloadedState: {
          posts: {
            posts: mockPosts,
            loading: false,
            error: null,
            hasMore: true,
            currentPage: 0,
            totalCount: 0,
            lastFetchTimestamp: Date.now(),
          },
        },
      });

      storeWithPosts.dispatch(fetchActivePosts.pending('', { refresh: true }));

      const state = storeWithPosts.getState().posts;
      expect(state.loading).toBe(true);
    });
  });
});