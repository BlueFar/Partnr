import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ExplorePage from './page';
import postsReducer, { fetchActivePosts } from '@/store/slices/postsSlice';
import { Post } from '@/types/post';

// Mock the next/navigation module
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    back: jest.fn(),
    forward: jest.fn(),
    refresh: jest.fn(),
  })),
  useSearchParams: jest.fn(() => ({
    get: jest.fn(),
  })),
}));

// Mock the layout component
jest.mock('@/components/layouts/AppLayout', () => {
  return function MockAppLayout({ children, title }: { children: React.ReactNode; title: string }) {
    return <div data-testid="app-layout" title={title}>{children}</div>;
  };
});

// Mock the post components
jest.mock('@/components/posts/PostSearchBar', () => {
  return function MockPostSearchBar() {
    return <div data-testid="post-search-bar">Search Bar</div>;
  };
});

jest.mock('@/components/posts/PostFilterPanel', () => {
  return function MockPostFilterPanel() {
    return <div data-testid="post-filter-panel">Filter Panel</div>;
  };
});

jest.mock('@/components/posts/PostCard', () => {
  return function MockPostCard({ post, onClick }: { post: Post; onClick: () => void }) {
    return (
      <div data-testid={`post-card-${post.id}`} onClick={onClick}>
        <h3>{post.title}</h3>
        <p>{post.quick_pitch}</p>
      </div>
    );
  };
});

jest.mock('@/components/posts/PostDetailModal', () => {
  return function MockPostDetailModal({ post, isOpen, onClose }: { post: Post; isOpen: boolean; onClose: () => void }) {
    if (!isOpen) return null;
    return (
      <div data-testid="post-detail-modal">
        <button data-testid="close-modal" onClick={onClose}>Close</button>
        <h2>{post.title}</h2>
        <p>{post.full_details}</p>
      </div>
    );
  };
});

// Mock data
const mockPosts: Post[] = [
  {
    id: '1',
    title: 'Test Post 1',
    quick_pitch: 'This is a test post',
    full_details: 'Full details for test post 1',
    partnership_type: 'collaboration',
    project_type_tags: ['web3', 'defi'],
    blockchain_tags: ['ethereum', 'polygon'],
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

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      posts: postsReducer,
    },
    preloadedState: {
      posts: {
        posts: [],
        loading: false,
        error: null,
        pagination: {
          currentPage: 1,
          hasMore: true,
          lastDoc: null,
        },
        cache: {
          data: [],
          timestamp: null,
          ttl: 5 * 60 * 1000, // 5 minutes
        },
        ...initialState,
      },
    },
  });
};

const renderWithProvider = (component: React.ReactElement, store: any) => {
  return render(
    <Provider store={store}>
      {component}
    </Provider>
  );
};

describe('ExplorePage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the explore page with correct layout', () => {
    const store = createMockStore();
    renderWithProvider(<ExplorePage />, store);

    expect(screen.getByTestId('app-layout')).toBeInTheDocument();
    expect(screen.getByTestId('post-search-bar')).toBeInTheDocument();
    expect(screen.getByTestId('post-filter-panel')).toBeInTheDocument();
  });

  it('shows loading state when posts are being fetched', () => {
    const store = createMockStore({ loading: true });
    renderWithProvider(<ExplorePage />, store);

    expect(screen.getByText('Loading posts...')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { hidden: true })).toBeInTheDocument();
  });

  it('shows error state when posts fail to load', () => {
    const store = createMockStore({ error: 'Failed to fetch posts' });
    renderWithProvider(<ExplorePage />, store);

    expect(screen.getByText('Error loading posts: Failed to fetch posts')).toBeInTheDocument();
  });

  it('shows empty state when no posts are available', () => {
    const store = createMockStore({ posts: [] });
    renderWithProvider(<ExplorePage />, store);

    expect(screen.getByText('No posts found')).toBeInTheDocument();
    expect(screen.getByText('There are no active partnership posts to display.')).toBeInTheDocument();
  });

  it('renders posts grid when posts are available', () => {
    const store = createMockStore({ posts: mockPosts });
    renderWithProvider(<ExplorePage />, store);

    expect(screen.getByTestId('post-card-1')).toBeInTheDocument();
    expect(screen.getByTestId('post-card-2')).toBeInTheDocument();
    expect(screen.getByText('Test Post 1')).toBeInTheDocument();
    expect(screen.getByText('Test Post 2')).toBeInTheDocument();
  });

  it('opens modal when post card is clicked', async () => {
    const store = createMockStore({ posts: mockPosts });
    renderWithProvider(<ExplorePage />, store);

    const postCard = screen.getByTestId('post-card-1');
    fireEvent.click(postCard);

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-modal')).toBeInTheDocument();
      expect(screen.getByText('Full details for test post 1')).toBeInTheDocument();
    });
  });

  it('closes modal when close button is clicked', async () => {
    const store = createMockStore({ posts: mockPosts });
    renderWithProvider(<ExplorePage />, store);

    // Open modal
    const postCard = screen.getByTestId('post-card-1');
    fireEvent.click(postCard);

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-modal')).toBeInTheDocument();
    });

    // Close modal
    const closeButton = screen.getByTestId('close-modal');
    fireEvent.click(closeButton);

    await waitFor(() => {
      expect(screen.queryByTestId('post-detail-modal')).not.toBeInTheDocument();
    });
  });

  it('has responsive grid layout classes', () => {
    const store = createMockStore({ posts: mockPosts });
    renderWithProvider(<ExplorePage />, store);

    const grid = screen.getByTestId('post-card-1').parentElement;
    expect(grid).toHaveClass('grid', 'grid-cols-1', 'md:grid-cols-2', 'xl:grid-cols-3', 'gap-6');
  });

  it('shows filter panel on desktop and mobile toggle', () => {
    const store = createMockStore();
    renderWithProvider(<ExplorePage />, store);

    // Desktop filter panel (hidden on mobile)
    const desktopFilter = screen.getByTestId('post-filter-panel').parentElement;
    expect(desktopFilter).toHaveClass('hidden', 'lg:block');

    // Mobile filter toggle
    const mobileToggle = screen.getByText('Filters').parentElement;
    expect(mobileToggle?.parentElement).toHaveClass('lg:hidden');
  });

  it('dispatches fetchActivePosts on mount', () => {
    const store = createMockStore();
    const dispatch = jest.spyOn(store, 'dispatch');

    renderWithProvider(<ExplorePage />, store);

    expect(dispatch).toHaveBeenCalledWith(expect.any(Function));
  });

  it('handles modal state correctly', async () => {
    const store = createMockStore({ posts: mockPosts });
    renderWithProvider(<ExplorePage />, store);

    // Initial state - modal should be closed
    expect(screen.queryByTestId('post-detail-modal')).not.toBeInTheDocument();

    // Click first post
    fireEvent.click(screen.getByTestId('post-card-1'));

    await waitFor(() => {
      expect(screen.getByTestId('post-detail-modal')).toBeInTheDocument();
    });

    // Click second post while modal is open
    fireEvent.click(screen.getByTestId('post-card-2'));

    await waitFor(() => {
      expect(screen.getByText('Full details for test post 2')).toBeInTheDocument();
    });
  });
});