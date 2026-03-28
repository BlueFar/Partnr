'use client';

// MUST maintain these exact imports in a Next.js environment
import { useState, useMemo } from 'react';
// import { useRouter } from 'next/navigation'; // Removed for standalone preview
// import Link from 'next/link'; // Removed for standalone preview
import { useForm, SubmitHandler } from 'react-hook-form';
// Assuming useAuth is correctly set up in your project's hooks directory
// import { useAuth } from '@/hooks/useAuth';

// --- MOCK HOOK for standalone functionality ---
// In your actual project, you would remove this and use the real useAuth import.
const useAuth = () => ({
  registerUser: async (email, password, displayName) => {
    console.log('Mock register:', { email, password, displayName });
    await new Promise(resolve => setTimeout(resolve, 1500));
    // Simulate a successful registration
    if (email.includes('error')) {
        throw new Error('This email is already in use.');
    }
    return { uid: '123', email, displayName };
    // To test error state, you can throw an error:
    // throw new Error("This email is already in use.");
  },
  loading: false,
  error: null,
});
// --- END MOCK HOOK ---


// Form Data Structure (DO NOT MODIFY)
interface RegisterFormData {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

// --- Helper Components & Icons (self-contained within this file) ---

const EyeIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" x2="22" y1="2" y2="22" />
  </svg>
);

const CheckCircleIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const SpinnerIcon = () => (
    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

// --- Main Registration Page Component ---

export default function RegisterPage() {
  // Required Hook Integration
  const { register: registerUser, loading, error: authError } = useAuth();
  // const router = useRouter(); // In a real Next.js app, this would be used.
  const { register, handleSubmit, watch, formState: { errors, touchedFields, dirtyFields } } = useForm<RegisterFormData>({
    mode: 'onChange' // Enables real-time validation feedback
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Watch password field for confirmation validation
  const password = watch('password', '');

  const onSubmit: SubmitHandler<RegisterFormData> = async (data) => {
    // Maintain existing authentication flow
    try {
      const registeredUser = await registerUser(data.email, data.password, data.displayName);
      if (registeredUser) {
        // A success message could be shown here before redirecting
        // router.push('/dashboard'); // Original Next.js navigation
        // Using a more subtle notification instead of alert()
        const successMessage = document.getElementById('success-message');
        if(successMessage) {
            successMessage.innerText = 'Successfully registered! Redirecting...';
            successMessage.classList.remove('hidden');
        }
        setTimeout(() => {
            window.location.href = '/dashboard'; // Simulates redirect for preview
        }, 1500);
      }
    } catch (e) {
      // Error is handled by the authError state from the useAuth hook
      console.error("Registration failed:", e);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4 font-sans">
      {/* Sophisticated background treatment */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-100/30 via-gray-50 to-gray-50 -z-10"></div>
      
      <main className="w-full max-w-md mx-auto bg-white p-6 sm:p-8 rounded-2xl shadow-lg border border-gray-200/80">
        <div className="text-center mb-8">
          {/* Subtle branding element */}
          <svg className="mx-auto h-10 w-auto text-indigo-600 mb-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5-10-5-10 5z"/>
          </svg>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Create Your Partner Account</h1>
          <p className="mt-2 text-sm text-gray-600">Join the premier Web3 Partnership Marketplace</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          
          {/* Floating Label Input: Display Name */}
          <div className="relative">
            <input
              id="displayName"
              type="text"
              autoComplete="name"
              placeholder="Full Name"
              {...register('displayName', {
                required: 'Full name is required',
                minLength: { value: 2, message: 'Name must be at least 2 characters' }
              })}
              className={`peer w-full px-4 py-3 rounded-lg border text-gray-900 bg-gray-50 transition-all duration-300 placeholder-transparent
                ${errors.displayName ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'}
                ${dirtyFields.displayName && !errors.displayName ? 'border-green-500 focus:ring-green-500' : ''}
              `}
              aria-invalid={errors.displayName ? "true" : "false"}
              aria-describedby="displayName-error"
            />
            <label 
              htmlFor="displayName" 
              className="absolute left-4 -top-2.5 text-sm text-gray-600 bg-white px-1 transition-all
                         peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-400
                         peer-focus:-top-2.5 peer-focus:text-sm peer-focus:text-indigo-600
                         pointer-events-none">
              Full Name
            </label>
            {dirtyFields.displayName && !errors.displayName && (
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <CheckCircleIcon className="h-5 w-5 text-green-600" />
              </div>
            )}
            {errors.displayName && <p id="displayName-error" className="mt-1.5 text-xs text-red-600 animate-fade-in">{errors.displayName.message}</p>}
          </div>

          {/* Floating Label Input: Email */}
          <div className="relative">
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="Email Address"
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Invalid email address' }
              })}
              className={`peer w-full px-4 py-3 rounded-lg border text-gray-900 bg-gray-50 transition-all duration-300 placeholder-transparent
                ${errors.email ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'}
                ${dirtyFields.email && !errors.email ? 'border-green-500 focus:ring-green-500' : ''}
              `}
              aria-invalid={errors.email ? "true" : "false"}
              aria-describedby="email-error"
            />
            <label 
              htmlFor="email" 
              className="absolute left-4 -top-2.5 text-sm text-gray-600 bg-white px-1 transition-all
                         peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-400
                         peer-focus:-top-2.5 peer-focus:text-sm peer-focus:text-indigo-600
                         pointer-events-none">
              Email Address
            </label>
            {dirtyFields.email && !errors.email && (
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <CheckCircleIcon className="h-5 w-5 text-green-600" />
              </div>
            )}
            {errors.email && <p id="email-error" className="mt-1.5 text-xs text-red-600 animate-fade-in">{errors.email.message}</p>}
          </div>

          {/* Floating Label Input: Password */}
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Password"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Password must be at least 6 characters' }
              })}
              className={`peer w-full px-4 py-3 rounded-lg border text-gray-900 bg-gray-50 transition-all duration-300 placeholder-transparent
                ${errors.password ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'}
                ${dirtyFields.password && !errors.password ? 'border-green-500 focus:ring-green-500' : ''}
              `}
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby="password-error"
            />
            <label 
              htmlFor="password" 
              className="absolute left-4 -top-2.5 text-sm text-gray-600 bg-white px-1 transition-all
                         peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-400
                         peer-focus:-top-2.5 peer-focus:text-sm peer-focus:text-indigo-600
                         pointer-events-none">
              Password
            </label>
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center space-x-2">
                {dirtyFields.password && !errors.password && (
                    <CheckCircleIcon className="h-5 w-5 text-green-600 pointer-events-none" />
                )}
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-gray-500 hover:text-indigo-600">
                    {showPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
            </div>
            {errors.password && <p id="password-error" className="mt-1.5 text-xs text-red-600 animate-fade-in">{errors.password.message}</p>}
          </div>

          {/* Floating Label Input: Confirm Password */}
          <div className="relative">
            <input
              id="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Confirm Password"
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: value => value === password || 'Passwords do not match'
              })}
              className={`peer w-full px-4 py-3 rounded-lg border text-gray-900 bg-gray-50 transition-all duration-300 placeholder-transparent
                ${errors.confirmPassword ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-indigo-500 focus:border-indigo-500'}
                ${dirtyFields.confirmPassword && !errors.confirmPassword ? 'border-green-500 focus:ring-green-500' : ''}
              `}
              aria-invalid={errors.confirmPassword ? "true" : "false"}
              aria-describedby="confirmPassword-error"
            />
            <label 
              htmlFor="confirmPassword" 
              className="absolute left-4 -top-2.5 text-sm text-gray-600 bg-white px-1 transition-all
                         peer-placeholder-shown:top-3.5 peer-placeholder-shown:text-base peer-placeholder-shown:text-gray-400
                         peer-focus:-top-2.5 peer-focus:text-sm peer-focus:text-indigo-600
                         pointer-events-none">
              Confirm Password
            </label>
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center space-x-2">
                {dirtyFields.confirmPassword && !errors.confirmPassword && (
                    <CheckCircleIcon className="h-5 w-5 text-green-600 pointer-events-none" />
                )}
                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="text-gray-500 hover:text-indigo-600">
                    {showConfirmPassword ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                </button>
            </div>
            {errors.confirmPassword && <p id="confirmPassword-error" className="mt-1.5 text-xs text-red-600 animate-fade-in">{errors.confirmPassword.message}</p>}
          </div>

          {/* Server/Success Message Display */}
          <div id="success-message" className="bg-green-50 p-3 rounded-lg hidden">
              <p className="text-sm text-green-700 text-center"></p>
          </div>
          {authError && (
              <div className="bg-red-50 p-3 rounded-lg">
                  <p className="text-sm text-red-600 text-center">{authError.message}</p>
              </div>
          )}

          {/* Submit Button */}
          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors duration-300"
            >
              {loading ? <SpinnerIcon /> : 'Create Account'}
            </button>
          </div>
        </form>

        <p className="mt-8 text-center text-sm text-gray-600">
          Already have an account?{' '}
          {/* Replaced Next.js Link with a standard anchor tag for standalone preview */}
          <a href="/auth/login" className="font-medium text-indigo-600 hover:text-indigo-500">
            Log in
          </a>
        </p>
      </main>
    </div>
  );
}
