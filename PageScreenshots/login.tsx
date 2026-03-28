'use client';

import { useState } from 'react';
// import { useRouter } from 'next/navigation'; // Removed for standalone compatibility
// import Link from 'next/link'; // Removed for standalone compatibility
import { useForm, SubmitHandler } from 'react-hook-form';
import { Eye, EyeOff } from 'lucide-react';

// ============================================================================
// MOCK HOOKS & COMPONENTS (for standalone demonstration)
// In your actual app, you would remove these and use your real imports from Next.js.
// ============================================================================
interface LoginFormData {
  email: string;
  password: string;
}

const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    console.log('Attempting login with:', { email, password });
    return new Promise(resolve => {
      setTimeout(() => {
        if (email === 'test@example.com' && password === 'password123') {
          console.log('Login successful');
          setLoading(false);
          resolve(true);
        } else {
          console.log('Login failed');
          setLoading(false);
          setError('Invalid email or password. Please try again.');
          resolve(false);
        }
      }, 1500);
    });
  };

  return { login, loading, error };
};

// Mock useRouter
const useRouter = () => ({
  push: (path: string) => {
    console.log(`Navigating to ${path}`);
    alert(`Login successful! Redirecting to ${path}...`);
  },
});

// Mock Link component
const Link = ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: any }) => (
  <a href={href} {...props}>
    {children}
  </a>
);

// ============================================================================
// END MOCK HOOKS & COMPONENTS
// ============================================================================


/**
 * Renders a loading spinner SVG.
 * This is used to indicate processing states, like during form submission.
 */
const LoadingSpinner = () => (
  <svg
    className="animate-spin h-5 w-5 text-white"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    ></path>
  </svg>
);

/**
 * The main login page component.
 * Features a modern, mobile-first design with enhanced UX and accessibility.
 */
export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { login, loading, error: authError } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    mode: 'onBlur', // Validate fields when they lose focus
  });

  const onSubmit: SubmitHandler<LoginFormData> = async (data) => {
    const loggedInUser = await login(data.email, data.password);
    if (loggedInUser) {
      // This will now use the mocked router for demonstration
      router.push('/dashboard');
    }
  };

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-gray-50 p-4 font-sans">
      <div className="w-full max-w-md">
        {/* Header Section */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight sm:text-4xl">
            Partnr Login
          </h1>
          <p className="mt-2 text-gray-600">
            Welcome back! Access your partnership dashboard.
          </p>
        </div>

        {/* Login Form Card */}
        <div className="bg-white p-6 sm:p-8 rounded-xl shadow-lg border border-gray-200">
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="space-y-6">
              
              {/* Server-side Error Display */}
              {authError && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {authError}
                </div>
              )}

              {/* Email Input Field */}
              <div>
                <div
                  className={`group relative rounded-lg border transition-colors duration-300
                    ${errors.email
                      ? 'border-red-500'
                      : 'border-gray-300'
                    }
                    focus-within:ring-2
                    ${errors.email
                      ? 'focus-within:border-red-500 focus-within:ring-red-500'
                      : 'focus-within:border-indigo-600 focus-within:ring-indigo-600'
                    }
                  `}
                >
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    aria-describedby="email-error"
                    className="peer block w-full bg-transparent px-4 py-3 text-gray-900 placeholder-transparent focus:outline-none focus:ring-0"
                    placeholder="Email address"
                    {...register('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address',
                      },
                    })}
                  />
                  <label
                    htmlFor="email"
                    className={`absolute left-3 -top-2.5 bg-white px-1 text-sm transition-all duration-300
                      peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base
                      peer-focus:-top-2.5 peer-focus:text-sm
                      ${errors.email
                        ? 'text-red-600'
                        : 'text-gray-600 group-focus-within:text-indigo-600'
                      }
                    `}
                  >
                    Email address
                  </label>
                </div>
                {errors.email && (
                  <p id="email-error" role="alert" className="mt-2 text-sm text-red-600 animate-fadeIn">
                    {errors.email.message}
                  </p>
                )}
              </div>

              {/* Password Input Field */}
              <div>
                <div
                  className={`group relative rounded-lg border transition-colors duration-300
                    ${errors.password
                      ? 'border-red-500'
                      : 'border-gray-300'
                    }
                    focus-within:ring-2
                    ${errors.password
                      ? 'focus-within:border-red-500 focus-within:ring-red-500'
                      : 'focus-within:border-indigo-600 focus-within:ring-indigo-600'
                    }
                  `}
                >
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    aria-invalid={!!errors.password}
                    aria-describedby="password-error"
                    className="peer block w-full bg-transparent px-4 py-3 pr-12 text-gray-900 placeholder-transparent focus:outline-none focus:ring-0"
                    placeholder="Password"
                    {...register('password', {
                      required: 'Password is required',
                    })}
                  />
                  <label
                    htmlFor="password"
                    className={`absolute left-3 -top-2.5 bg-white px-1 text-sm transition-all duration-300
                      peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base
                      peer-focus:-top-2.5 peer-focus:text-sm
                      ${errors.password
                        ? 'text-red-600'
                        : 'text-gray-600 group-focus-within:text-indigo-600'
                      }
                    `}
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-500 rounded-r-lg transition-colors duration-300 ease-in-out hover:text-indigo-600 focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" role="alert" className="mt-2 text-sm text-red-600 animate-fadeIn">
                    {errors.password.message}
                  </p>
                )}
              </div>
              
              {/* Additional Options */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center">
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                  />
                  <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                    Remember me
                  </label>
                </div>
                <div className="text-sm">
                  <a href="#" className="font-medium text-indigo-600 hover:text-indigo-700">
                    Forgot your password?
                  </a>
                </div>
              </div>

              {/* Submit Button */}
              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full justify-center items-center rounded-lg bg-indigo-600 px-4 py-3 text-base font-semibold text-white shadow-sm
                    transition-all duration-300
                    hover:bg-indigo-700
                    active:bg-indigo-800
                    focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
                    disabled:bg-indigo-400 disabled:cursor-not-allowed"
                  aria-live="polite"
                >
                  {loading ? <LoadingSpinner /> : 'Sign in'}
                </button>
              </div>
            </div>
          </form>

          {/* Registration Link */}
          <p className="mt-8 text-center text-sm text-gray-600">
            Not a member?{' '}
            <Link href="/auth/register" className="font-medium text-indigo-600 hover:text-indigo-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
