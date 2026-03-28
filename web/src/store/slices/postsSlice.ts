import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Post } from '@/types/post';
import { PostService } from '@/services/postService';

interface PostsState {
  posts: Post[];
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  currentPage: number;
  totalCount: number;
  lastFetchTimestamp: number | null;
}

const initialState: PostsState = {
  posts: [],
  loading: false,
  error: null,
  hasMore: true,
  currentPage: 0,
  totalCount: 0,
  lastFetchTimestamp: null,
};

// Async thunk for fetching active posts with pagination
// Addresses QA concerns: PERF-001, TECH-002 through pagination and caching
export const fetchActivePosts = createAsyncThunk(
  'posts/fetchActivePosts',
  async (params?: { refresh?: boolean; pageSize?: number }, { getState, rejectWithValue }) => {
    try {
      const { refresh = false, pageSize = 20 } = params || {};
      const state = getState() as { posts: PostsState };
      
      // Implement client-side caching to reduce server load (PERF-001)
      const now = Date.now();
      const cacheTimeout = 5 * 60 * 1000; // 5 minutes cache
      
      if (!refresh && 
          state.posts.posts.length > 0 && 
          state.posts.lastFetchTimestamp && 
          (now - state.posts.lastFetchTimestamp) < cacheTimeout) {
        // Return cached data if within cache timeout
        return {
          posts: state.posts.posts,
          hasMore: state.posts.hasMore,
          isFromCache: true
        };
      }

      let lastPost: Post | undefined;
      if (!refresh && state.posts.posts.length > 0) {
        lastPost = state.posts.posts[state.posts.posts.length - 1];
      }

      // Fetch posts with pagination (TECH-002 optimization)
      const posts = await PostService.getActivePosts(pageSize, lastPost);
      
      return {
        posts,
        hasMore: posts.length === pageSize,
        isFromCache: false
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch posts');
    }
  }
);

// Async thunk for loading more posts (infinite scroll)
export const loadMorePosts = createAsyncThunk(
  'posts/loadMorePosts',
  async (pageSize: number = 20, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { posts: PostsState };
      
      if (!state.posts.hasMore || state.posts.loading) {
        return { posts: [], hasMore: false };
      }

      const lastPost = state.posts.posts[state.posts.posts.length - 1];
      const posts = await PostService.getActivePosts(pageSize, lastPost);
      
      return {
        posts,
        hasMore: posts.length === pageSize
      };
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to load more posts');
    }
  }
);

// Async thunk for getting total count (for analytics)
export const fetchPostsCount = createAsyncThunk(
  'posts/fetchPostsCount',
  async (_, { rejectWithValue }) => {
    try {
      const count = await PostService.getActivePostsCount();
      return count;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch posts count');
    }
  }
);

const postsSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    // Clear posts and reset state
    clearPosts: (state) => {
      state.posts = [];
      state.error = null;
      state.hasMore = true;
      state.currentPage = 0;
      state.lastFetchTimestamp = null;
    },
    
    // Clear error state
    clearError: (state) => {
      state.error = null;
    },
    
    // Update a specific post (for optimistic updates)
    updatePost: (state, action: PayloadAction<Post>) => {
      const index = state.posts.findIndex(post => post.id === action.payload.id);
      if (index !== -1) {
        state.posts[index] = action.payload;
      }
    },
    
    // Remove a post (for deletions)
    removePost: (state, action: PayloadAction<string>) => {
      state.posts = state.posts.filter(post => post.id !== action.payload);
    }
  },
  extraReducers: (builder) => {
    builder
      // fetchActivePosts
      .addCase(fetchActivePosts.pending, (state, action) => {
        // Only show loading for initial fetch or refresh
        const refresh = action.meta.arg?.refresh;
        if (refresh || state.posts.length === 0) {
          state.loading = true;
        }
        state.error = null;
      })
      .addCase(fetchActivePosts.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;
        
        if (action.payload.isFromCache) {
          // Data is from cache, no need to update
          return;
        }
        
        const refresh = action.meta.arg?.refresh;
        if (refresh || state.posts.length === 0) {
          // Replace posts for refresh or initial load
          state.posts = action.payload.posts;
        } else {
          // This shouldn't happen with current logic, but handle gracefully
          state.posts = [...state.posts, ...action.payload.posts];
        }
        
        state.hasMore = action.payload.hasMore;
        state.lastFetchTimestamp = Date.now();
      })
      .addCase(fetchActivePosts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      
      // loadMorePosts
      .addCase(loadMorePosts.pending, (state) => {
        // Don't set loading to true for load more to avoid UI jumping
        state.error = null;
      })
      .addCase(loadMorePosts.fulfilled, (state, action) => {
        state.error = null;
        
        // Append new posts
        const newPosts = action.payload.posts.filter(
          newPost => !state.posts.some(existingPost => existingPost.id === newPost.id)
        );
        state.posts = [...state.posts, ...newPosts];
        state.hasMore = action.payload.hasMore;
        state.currentPage += 1;
      })
      .addCase(loadMorePosts.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      
      // fetchPostsCount
      .addCase(fetchPostsCount.fulfilled, (state, action) => {
        state.totalCount = action.payload;
      });
  },
});

export const { clearPosts, clearError, updatePost, removePost } = postsSlice.actions;
export default postsSlice.reducer;