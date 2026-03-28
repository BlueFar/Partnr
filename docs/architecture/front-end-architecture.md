# Partnr Frontend Architecture Document

## 1. Template and Framework Selection

After a thorough review of the `PRD.md` and `front-end-spec.md`, it has been determined that no existing starter template or codebase will be used for this project. The front-end will be built from the ground up to ensure it aligns perfectly with our custom requirements.

The chosen technology stack will be centered around **Next.js**, a React framework that provides a robust set of features for building production-ready applications. Next.js offers server-side rendering, static site generation, and a file-based routing system, which aligns with our project goals of performance and scalability. All subsequent architectural decisions will be based on this foundation.

### Change Log

| Date | Version | Description | Author |
| :--- | :--- | :--- | :--- |
| 2025-08-19 | 1.0 | Initial draft of the Frontend Architecture Document | Winston (Architect) |

## 2. Frontend Tech Stack

This section outlines the specific technologies and libraries that will form the foundation of the front-end application. These choices are designed to be complementary and provide a comprehensive toolset for development.

#### Technology Stack Table

| Category | Technology | Version | Purpose | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| Framework | Next.js | 15.x | Full-stack React framework | Provides server-side rendering, static site generation, and a file-based routing system for performance and scalability. |
| UI Library | None | N/A | N/A | We will use Tailwind CSS for styling, which does not require a separate UI library. |
| State Management | Redux Toolkit | 1.9.x | Global state management | Official, opinionated, and powerful tool for managing complex application state. Simplifies Redux development with best practices built-in. |
| Routing | Next.js Router | 15.x | File-based routing | Integrated with Next.js, providing a simple and powerful routing solution. |
| Build Tool | Next.js CLI | 15.x | Dev server & bundler | Integrated with Next.js, providing a seamless development experience. |
| Styling | Tailwind CSS | 4.x | Utility-first CSS | Enables rapid UI development with a set of pre-defined utility classes. |
| Testing | Jest & React Testing Library | Latest | Unit & component testing | Next.js comes with Jest and React Testing Library pre-configured for a robust testing setup. |
| Form Handling | React Hook Form | 7.x | Form state management | High-performance, flexible, and easy-to-use library for managing form state and validation with minimal re-renders. |
| Animation | Framer Motion | 10.x | Animation library | Provides a simple and powerful API for creating complex animations and gestures. |
| Dev Tools | React DevTools, Redux DevTools | Latest | Debugging & inspection | Essential browser extensions for inspecting the component hierarchy, state, and actions. |

## 3. Project Structure

The following directory structure will be used for the front-end application. This structure is based on the standard Next.js project layout and is designed to be scalable and maintainable, with a clear separation of concerns.

```plaintext
/src
|
|-- /app
|   |-- /api
|   |   |-- /auth
|   |   |   |-- route.ts
|   |-- /[...nextauth]
|   |   |-- route.ts
|   |-- layout.tsx
|   |-- page.tsx
|   |-- globals.css
|
|-- /components
|   |-- /ui               # Reusable, generic UI components (Button, Input, Modal)
|   |-- /layout           # Layout components (Header, Footer, Sidebar)
|   |-- /specific         # Components for specific features or pages
|   |-- /subscription     # Subscription-related components (FeatureGate, SubscriptionPlanCard)
|
|-- /lib
|   |-- /auth             # Authentication related utilities
|   |-- /db               # Database related utilities
|   |-- /utils.ts         # General utility functions
|
|-- /services             # API service classes
|   |-- /subscriptionService.ts  # Subscription management
|   |-- /userService.ts          # User profile management
|   |-- /adminService.ts         # Admin operations
|
|-- /store
|   |-- /slices           # Redux Toolkit slices (e.g., userSlice.js, subscriptionSlice.js)
|   |-- store.ts          # Redux store configuration
|
|-- /styles
|   |-- /themes           # Theming configuration
|
|-- /types
|   |-- /index.d.ts       # Global type definitions
|   |-- /subscription.ts  # Subscription-related types
|   |-- /user.ts          # User profile types
|   |-- /admin.ts         # Admin interface types
|
|-- /hooks                # Custom React hooks
|   |-- /useAuth.ts       # Authentication hook
|   |-- /useUserSubscription.ts  # Subscription status hook
|   |-- /useSubscriptionPlans.ts # Subscription plans hook
|
|-- /utils                # Utility functions
|   |-- /subscriptionHelpers.ts  # Subscription business logic
|   |-- /socialLinkValidator.ts  # Social link validation

```

## 4. Component Standards

Consistent component standards are vital for a maintainable and scalable front-end application. These guidelines ensure uniformity in component creation, making the codebase easier to understand, navigate, and extend for all developers, including AI agents.

#### 4.1. Component Template

This template provides a minimal yet complete structure for a React functional component using TypeScript. It includes proper imports, prop typing, and a basic functional structure.

```typescript
// src/components/common/Button/Button.tsx
import React from 'react';

interface ButtonProps {
  /**
   * The content of the button.
   */
  children: React.ReactNode;
  /**
   * Optional click handler.
   */
  onClick?: () => void;
  /**
   * Is this the principal call to action on the page?
   */
  primary?: boolean;
  /**
   * How large should the button be?
   */
  size?: 'small' | 'medium' | 'large';
  /**
   * Button contents
   */
  label?: string;
  /**
   * Optional custom styles.
   */
  style?: React.CSSProperties;
}

const Button: React.FC<ButtonProps> = ({
  children,
  onClick,
  primary = false,
  size = 'medium',
  label,
  style,
}) => {
  const mode = primary ? 'storybook-button--primary' : 'storybook-button--secondary';
  return (
    <button
      type="button"
      className={['storybook-button', `storybook-button--${size}`, mode].join(' ')}
      onClick={onClick}
      style={style}
    >
      {label || children}
    </button>
  );
};

export default Button;
```

#### 4.2. Naming Conventions

Adhering to consistent naming conventions improves code readability and makes it easier to locate specific files and components within the project.

*   **Components:** PascalCase (e.g., `UserProfileCard`, `Button`). Files should match the component name (e.g., `UserProfileCard.tsx`).
*   **Hooks:** `use` prefix followed by PascalCase (e.g., `useAuth`, `useDebounce`). Files should match the hook name (e.g., `useAuth.ts`).
*   **Redux Slices:** CamelCase (e.g., `userSlice`, `authSlice`). Files should match the slice name (e.g., `userSlice.ts`).
*   **API Services:** CamelCase ending with `Service` (e.g., `userService`, `productService`). Files should match the service name (e.g., `userService.ts`).
*   **Interfaces/Types:** PascalCase, often prefixed with `I` for interfaces (e.g., `IUser`, `IProductProps`) or simply PascalCase for types (e.g., `UserType`, `ProductProps`).
*   **CSS-in-JS (Styled Components):** PascalCase for styled components (e.g., `StyledButton`, `Container`).
*   **Utility Functions:** CamelCase (e.g., `formatDate`, `validateEmail`). Files should match the primary function or a logical grouping (e.g., `dateUtils.ts`, `validation.ts`).

## 5. State Management

This section outlines the approach to state management using Redux Toolkit, which simplifies Redux development by providing opinionated best practices and reducing boilerplate.

#### 5.1. Store Structure

The Redux store will be organized using a "slice" based approach, where each feature or domain has its own slice of the state. This promotes modularity and maintainability.

```plaintext
/src/store
|
|-- /slices
|   |-- authSlice.ts        # Authentication related state
|   |-- userSlice.ts        # User profile and related data
|   |-- postsSlice.ts       # Data for collaboration posts
|   |-- messagesSlice.ts    # Messaging related state
|   |-- subscriptionSlice.ts # Subscription plans and user subscription state
|   |-- uiSlice.ts          # UI-specific state (e.g., loading indicators, modals)
|
|-- index.ts                # Combines all reducers and configures the store
```

#### 5.2. State Management Template

This template provides a basic structure for a Redux Toolkit slice. Each slice will contain its initial state, reducers (for synchronous state updates), and asynchronous thunks (for handling side effects like API calls).

```typescript
// src/store/slices/exampleSlice.ts
import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import { RootState } from '../index'; // Assuming index.ts exports RootState

// Define a type for the slice state
interface ExampleState {
  value: number;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

// Define the initial state using that type
const initialState: ExampleState = {
  value: 0,
  status: 'idle',
  error: null,
};

// Async thunk example
export const fetchExampleData = createAsyncThunk(
  'example/fetchData',
  async (arg, { rejectWithValue }) => {
    try {
      // Simulate an API call
      const response = await new Promise<number>((resolve) =>
        setTimeout(() => resolve(arg as number), 1000)
      );
      return response;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

export const exampleSlice = createSlice({
  name: 'example',
  initialState,
  reducers: {
    increment: (state) => {
      state.value += 1;
    },
    decrement: (state) => {
      state.value -= 1;
    },
    incrementByAmount: (state, action: PayloadAction<number>) => {
      state.value += action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchExampleData.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchExampleData.fulfilled, (state, action: PayloadAction<number>) => {
        state.status = 'succeeded';
        state.value = action.payload;
      })
      .addCase(fetchExampleData.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      });
  },
});

// Action creators are generated for each case reducer function
export const { increment, decrement, incrementByAmount } = exampleSlice.actions;

// Selectors
export const selectExampleValue = (state: RootState) => state.example.value;
export const selectExampleStatus = (state: RootState) => state.example.status;

export default exampleSlice.reducer;
```

## 6. API Integration

This section defines the patterns for interacting with the backend API, ensuring a consistent and robust approach to data fetching and submission.

#### 6.1. Service Template

This template provides a standard structure for creating API service modules. Each service will encapsulate API calls related to a specific resource (e.g., users, posts), promoting modularity and reusability. It includes proper TypeScript types, error handling, and asynchronous patterns.

```typescript
// src/api/services/userService.ts
import apiClient from '../apiClient'; // Our configured Axios instance
import { User } from '../../types'; // Assuming a types.ts file for shared types

const USER_BASE_URL = '/users';

export const userService = {
  /**
   * Fetches a list of all users.
   * @returns A promise that resolves to an array of User objects.
   */
  getAllUsers: async (): Promise<User[]> => {
    try {
      const response = await apiClient.get<User[]>(USER_BASE_URL);
      return response.data;
    } catch (error) {
      // Centralized error handling will be done in apiClient, but specific
      // service-level error handling can be added here if needed.
      console.error('Error fetching all users:', error);
      throw error; // Re-throw to allow calling component/thunk to handle
    }
  },

  /**
   * Fetches a single user by ID.
   * @param id The ID of the user to fetch.
   * @returns A promise that resolves to a User object.
   */
  getUserById: async (id: string): Promise<User> => {
    try {
      const response = await apiClient.get<User>(`${USER_BASE_URL}/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching user with ID ${id}:`, error);
      throw error;
    }
  },

  /**
   * Creates a new user.
   * @param userData The data for the new user.
   * @returns A promise that resolves to the created User object.
   */
  createUser: async (userData: Omit<User, 'id'>): Promise<User> => {
    try {
      const response = await apiClient.post<User>(USER_BASE_URL, userData);
      return response.data;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  },

  // Add more methods for update, delete, etc.
};
```

#### 6.2. API Client Configuration

The `apiClient.ts` file will configure our `axios` instance, including base URL, headers, and interceptors for authentication and centralized error handling.

```typescript
// src/api/apiClient.ts
import axios, { AxiosInstance, AxiosError, AxiosResponse } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds
});

// Request interceptor for adding authentication token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken'); // Or from Redux state
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for centralized error handling
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error: AxiosError) => {
    if (error.response) {
      // The request was made and the server responded with a status code
      // that falls out of the range of 2xx
      console.error('API Error Response:', error.response.data);
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);

      if (error.response.status === 401) {
        // Handle unauthorized errors, e.g., redirect to login
        console.warn('Unauthorized: Redirecting to login...');
        // Example: window.location.href = '/login';
      }
      // You might want to show a global toast notification here
      // toast.error(error.response.data.message || 'An unexpected error occurred.');
    } else if (error.request) {
      // The request was made but no response was received
      console.error('API Error Request:', error.request);
      // toast.error('No response from server. Please check your internet connection.');
    } else {
      // Something happened in setting up the request that triggered an Error
      console.error('API Error Message:', error.message);
      // toast.error('An error occurred while setting up the request.');
    }
    return Promise.reject(error); // Re-throw the error for specific handling in components/thunks
  }
);

export default apiClient;
```

## 7. Routing

This section outlines the routing strategy for the front-end application using the built-in Next.js App Router. This approach provides a declarative way to manage navigation and ensures a consistent user experience.

#### 7.1. Route Configuration

Next.js uses a file-system based router. Pages are automatically created for files in the `src/app` directory. For example, `src/app/dashboard/page.tsx` will create a page at the `/dashboard` route.

Dynamic routes are created by using brackets in the filename, e.g., `src/app/users/[id]/page.tsx` will create a dynamic route that can be accessed at `/users/1`, `/users/2`, etc.

Layouts can be defined in `layout.tsx` files, which will be shared across multiple pages.

Protected routes can be handled by using a higher-order component (HOC) or by checking for authentication in a layout component.


## 8. Styling Guidelines

This section outlines the strategy for styling the front-end application, ensuring visual consistency, maintainability, and flexibility for future design changes, including theming.

#### 8.1. Styling Approach

We will primarily use **Tailwind CSS** for styling. This utility-first CSS framework allows us to build complex designs directly in our markup, providing several benefits:

*   **Rapid Prototyping:** Quickly build and style components without writing custom CSS.
*   **Consistency:** A constrained set of utilities ensures visual consistency.
*   **Performance:** Tailwind CSS is highly optimized and purges unused styles in production.

For global styles and resets, we will use `src/app/globals.css`.

#### 8.2. Global Theme Variables

A global theme system will be implemented using **CSS Custom Properties (CSS Variables)** within the `tailwind.config.ts` file. This allows for centralized management of design tokens (colors, spacing, typography, etc.) and facilitates easy theming, including dark mode.

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#007bff',
        secondary: '#6c757d',
        success: '#28a745',
        danger: '#dc3545',
        warning: '#ffc107',
        info: '#17a2b8',
        light: '#f8f9fa',
        dark: '#343a40',
      },
      spacing: {
        '8': '2rem',
        '12': '3rem',
        '16': '4rem',
      },
      borderRadius: {
        'xl': '1rem',
      },
    },
  },
  plugins: [],
}
export default config
```


## 9. Testing Requirements

This section defines the testing strategy and requirements for the front-end application. A comprehensive testing suite ensures code quality, prevents regressions, and facilitates confident refactoring and feature development.

#### 9.1. Component Test Template

This template provides a basic structure for testing a React component using Jest and React Testing Library. It includes examples of rendering tests, user interaction tests, and mocking.

```typescript
// src/components/common/Button/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import Button from './Button';

describe('Button', () => {
  it('renders with the correct label', () => {
    render(<Button label="Click Me" />);
    expect(screen.getByText('Click Me')).toBeInTheDocument();
  });

  it('calls onClick handler when clicked', () => {
    const handleClick = jest.fn(); // Mock function
    render(<Button label="Click Me" onClick={handleClick} />);
    fireEvent.click(screen.getByText('Click Me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('applies primary styling when primary prop is true', () => {
    render(<Button label="Primary Button" primary />);
    const button = screen.getByText('Primary Button');
    expect(button).toHaveClass('storybook-button--primary');
    expect(button).not.toHaveClass('storybook-button--secondary');
  });

  it('applies correct size styling', () => {
    render(<Button label="Large Button" size="large" />);
    expect(screen.getByText('Large Button')).toHaveClass('storybook-button--large');
  });

  it('renders children when label is not provided', () => {
    render(<Button><span>Custom Child</span></Button>);
    expect(screen.getByText('Custom Child')).toBeInTheDocument();
  });
});
```

#### 9.2. Testing Best Practices

Adhering to these best practices will ensure a robust and effective testing strategy:

*   **Unit Tests**: Test individual components, functions, or modules in isolation. Focus on the smallest testable units.
*   **Integration Tests**: Test the interaction between multiple components or modules. This ensures that different parts of the application work correctly together.
*   **End-to-End (E2E) Tests**: These tests will validate critical user journeys of our application, from the front-end to the back-end. Tools like Cypress or Playwright will be considered for simulating user interactions in a real browser.
*   **Coverage Goals**: Aim for a reasonable code coverage percentage (e.g., 80%) for unit and integration tests. This provides a metric for test suite completeness, though it should not be the sole focus.
*   **Test Structure**: Follow the Arrange-Act-Assert (AAA) pattern for clear and readable tests:
    *   **Arrange**: Set up the test data, environment, and component.
    *   **Act**: Perform the action or trigger the event being tested.
    *   **Assert**: Verify the outcome or expected behavior.
*   **Mock External Dependencies**: When testing components or functions that interact with external services (e.g., API calls, browser APIs, Redux store), mock these dependencies to ensure tests are fast, isolated, and deterministic.
*   **User-Centric Testing**: With React Testing Library, focus on testing how users interact with your components, rather than internal implementation details. Use queries that mimic how a user would find elements (e.g., `getByRole`, `getByLabelText`, `getByText`).

## 10. Environment Configuration

Environment variables allow us to customize application behavior based on the deployment environment (e.g., development, staging, production) without changing the codebase. For Vite-based React applications, environment variables are exposed to the client-side code if they are prefixed with `VITE_`.

#### 10.1. Required Environment Variables

The following environment variables will be used in the project:

*   **`VITE_API_BASE_URL`**: The base URL for the backend API.
    *   **Purpose**: Specifies the endpoint for all API requests.
    *   **Example**: `http://localhost:3000/api` (development), `https://api.yourdomain.com/api` (production)
*   **`VITE_AUTH_TOKEN_KEY`**: The key used to store the authentication token in local storage or session storage.
    *   **Purpose**: Provides a consistent key for retrieving and storing user authentication tokens.
    *   **Example**: `authToken`
*   **`VITE_ENABLE_FEATURE_X`**: A boolean flag to enable or disable specific features.
    *   **Purpose**: Allows for feature toggling without code deployments, useful for A/B testing or phased rollouts.
    *   **Example**: `true` or `false`
*   **`VITE_GA_TRACKING_ID`**: Google Analytics tracking ID.
    *   **Purpose**: Used for integrating Google Analytics to track user behavior.
    *   **Example**: `UA-XXXXX-Y`

#### 10.2. Configuration Files

Environment variables will be managed using `.env` files in the project root. Vite loads environment variables from the following files, in order of precedence:

*   `.env.local`: Local overrides (never committed to Git).
*   `.env.<mode>`: Mode-specific environment variables (e.g., `.env.development`, `.env.production`).
*   `.env.<mode>.local`: Mode-specific local overrides.
*   `.env`: Default environment variables.

**Example `.env.development` file:**

```dotenv
VITE_API_BASE_URL=http://localhost:3000/api
VITE_AUTH_TOKEN_KEY=devAuthToken
VITE_ENABLE_FEATURE_X=true
```

**Example `.env.production` file:**

```dotenv
VITE_API_BASE_URL=https://api.yourdomain.com/api
VITE_AUTH_TOKEN_KEY=authToken
VITE_ENABLE_FEATURE_X=false
VITE_GA_TRACKING_ID=UA-12345-6
```

**Usage in code:**

Environment variables can be accessed in your application code using `import.meta.env.<VARIABLE_NAME>`.

```typescript
// Example usage in src/api/apiClient.ts
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

// Example usage in a component
if (import.meta.env.VITE_ENABLE_FEATURE_X === 'true') {
  // Render feature X
}
```

## 11. Frontend Developer Standards

This section provides essential guidelines and a quick reference for developers working on the front-end, ensuring consistency, maintainability, and adherence to best practices.

#### 11.1. Critical Coding Rules

These rules are designed to prevent common pitfalls and ensure a high standard of code quality. They apply universally and are also tailored to the React/TypeScript environment.

*   **Immutability**: Always treat state (Redux, React component state) as immutable. When updating state, create new objects/arrays instead of modifying existing ones. This prevents unexpected side effects and makes debugging easier.
*   **Single Responsibility Principle (SRP)**: Each component, function, or module should have one, and only one, reason to change. This leads to more modular, testable, and understandable code.
*   **DRY (Don't Repeat Yourself)**: Avoid code duplication. Extract reusable logic into custom hooks, utility functions, or higher-order components.
*   **Clear Prop Drilling**: Avoid excessive prop drilling. For deeply nested components requiring the same data, consider using React Context or Redux for global state management.
*   **Error Handling**: Implement robust error handling for API calls, form submissions, and unexpected scenarios. Provide meaningful feedback to the user.
*   **Accessibility (A11y)**: Design and develop with accessibility in mind from the start. Use semantic HTML, provide `alt` text for images, ensure keyboard navigability, and maintain sufficient color contrast.
*   **Performance Optimization**: Be mindful of performance. Use `React.memo`, `useCallback`, `useMemo` judiciously to prevent unnecessary re-renders. Optimize image loading and large lists.
*   **Type Safety**: Leverage TypeScript fully. Define clear interfaces and types for props, state, and API responses to catch errors early.
*   **Code Formatting & Linting**: Adhere to consistent code formatting (e.g., Prettier) and linting rules (e.g., ESLint). Automate these checks in pre-commit hooks or CI/CD pipelines.
*   **Meaningful Naming**: Use descriptive names for variables, functions, and components that clearly convey their purpose.
*   **Comments**: Write comments to explain *why* a piece of code exists or *why* a particular decision was made, rather than *what* the code does (which should be self-evident).

#### 11.2. Quick Reference

This cheat sheet provides a quick overview of common commands and patterns for the Next.js/TypeScript stack.

**Common Commands:**

*   **Start Development Server**: `npm run dev` or `yarn dev`
*   **Build for Production**: `npm run build` or `yarn build`
*   **Run Tests**: `npm run test` or `yarn test`
*   **Run Linting**: `npm run lint` or `yarn lint`
*   **Start Production Server**: `npm run start` or `yarn start`

**Key Import Patterns:**

*   **Components**: `import Button from '@/components/ui/Button';`
*   **Hooks**: `import { useAuth } from '@/lib/auth';`
*   **Redux Selectors**: `import { selectCurrentUser } from '@/store/slices/userSlice';`
*   **API Services**: `import { userService } from '@/lib/services/userService';`

**File Naming Conventions (as per Project Structure):**

*   Components: `ComponentName.tsx` (e.g., `Button.tsx`)
*   Hooks: `useHookName.ts` (e.g., `useAuth.ts`)
*   Redux Slices: `sliceNameSlice.ts` (e.g., `userSlice.ts`)
*   API Services: `serviceNameService.ts` (e.g., `userService.ts`)
*   Pages: `page.tsx` (e.g., `app/dashboard/page.tsx`)

**Project-Specific Patterns & Utilities:**

*   **API Calls in Redux Thunks**: Use `createAsyncThunk` to manage API call lifecycle (pending, fulfilled, rejected).
*   **Global State Access**: Use `useSelector` to read from Redux store, `useDispatch` to dispatch actions.
*   **Form Handling**: Utilize `React Hook Form` for efficient form management and validation.
*   **Styling**: Use `Tailwind CSS` for component-level styling, leveraging global CSS variables for theme consistency.
*   **Subscription Features**: Use `<FeatureGate>` components to control feature access based on subscription status.

## 12. Subscription System Architecture

The subscription system is implemented as a comprehensive feature that manages user subscriptions, feature access control, and admin operations.

#### 12.1. Core Components

*   **MembershipPage** (`/membership`): Single-page unified subscription experience that displays subscription status, trial information, and upgrade options
*   **SubscriptionPlansGrid**: Displays available subscription plans with pricing and feature comparison
*   **FeatureGate**: Higher-order component that controls access to features based on subscription status
*   **AdminSubscriptionManager**: Administrative interface for managing user subscriptions with audit trail

#### 12.2. Architecture Decisions

*   **Single-Page Experience**: The subscription system uses a unified `/membership` page instead of separate pages for better UX
*   **Server-Side Validation**: All subscription status checks and feature access control happen server-side for security
*   **Real-Time Status**: Subscription status is checked in real-time using custom hooks (`useUserSubscription`)
*   **Feature Gates**: Components are wrapped with `<FeatureGate>` to control access based on subscription features

#### 12.3. Security Model

*   **Zero Trust**: Client-side components never make subscription decisions - only display appropriate UI
*   **Middleware Validation**: All API endpoints use subscription validation middleware
*   **Rate Limiting**: Comprehensive rate limiting prevents API abuse
*   **Audit Trails**: All admin actions are logged for compliance and security

#### 12.4. State Management

Subscription state is managed through Redux Toolkit with the following structure:

```typescript
interface SubscriptionState {
  plans: SubscriptionPlan[];
  userSubscription: UserSubscription | null;
  loading: boolean;
  error: string | null;
}
```

#### 12.5. Integration Points

*   **Firebase Functions**: Server-side subscription validation middleware
*   **Firestore Collections**: `subscription_plans`, `user_subscriptions`, `admin_audit_logs`
*   **Feature System**: Components integrate with `<FeatureGate>` for access control
*   **Payment Ready**: Architecture prepared for Stripe integration
