'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, SubmitHandler } from 'react-hook-form';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface LoginFormData {
  emailOrUsername: string;
  password: string;
}

const LoadingSpinner = () => (
  <svg
    style={{
      animation: 'spin 1s linear infinite',
      width: '20px',
      height: '20px',
      marginRight: '8px'
    }}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      style={{ opacity: 0.25 }}
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      style={{ opacity: 0.75 }}
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    ></path>
  </svg>
);

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const { login, loading, error: authError } = useAuth();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<LoginFormData>({
    mode: 'onBlur',
  });

  const emailOrUsernameValue = watch('emailOrUsername', '');
  const passwordValue = watch('password', '');

  const onSubmit: SubmitHandler<LoginFormData> = async (data) => {
    const loggedInUser = await login(data.emailOrUsername, data.password);
    if (loggedInUser) {
      router.push('/dashboard');
    }
  };

  return (
    <>
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
      <main style={{
      display: 'flex',
      minHeight: '100vh',
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#f9fafb',
      padding: '16px',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '448px'
      }}>
        {/* Header Section */}
        <div style={{
          textAlign: 'center',
          marginBottom: '32px'
        }}>
          <h1 style={{
            fontSize: '30px',
            fontWeight: 'bold',
            color: '#111827',
            letterSpacing: '-0.025em',
            marginBottom: '8px'
          }}>
            Partnr Login
          </h1>
          <p style={{
            marginTop: '8px',
            color: '#6b7280'
          }}>
            Welcome back! Access your partnership dashboard.
          </p>
        </div>

        {/* Login Form Card */}
        <div style={{
          backgroundColor: 'white',
          padding: '32px',
          borderRadius: '12px',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
          border: '1px solid #e5e7eb'
        }}>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              
              {/* Server-side Error Display */}
              {authError && (
                <div role="alert" style={{
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  fontSize: '14px'
                }}>
                  {authError}
                </div>
              )}

              {/* Email Input Field */}
              <div>
                <div style={{
                  position: 'relative',
                  borderRadius: '8px',
                  border: errors.emailOrUsername 
                    ? '1px solid #ef4444' 
                    : emailFocused 
                      ? '1px solid #4f46e5' 
                      : '1px solid #d1d5db',
                  transition: 'all 0.3s ease',
                  boxShadow: errors.emailOrUsername 
                    ? '0 0 0 2px rgba(239, 68, 68, 0.2)'
                    : emailFocused 
                      ? '0 0 0 2px rgba(79, 70, 229, 0.2)'
                      : 'none'
                }}>
                  <input
                    id="emailOrUsername"
                    type="text"
                    autoComplete="username"
                    aria-invalid={!!errors.emailOrUsername}
                    aria-describedby="emailOrUsername-error"
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                    style={{
                      display: 'block',
                      width: '100%',
                      maxWidth: '100%',
                      minWidth: '0',
                      backgroundColor: 'transparent',
                      padding: '12px 16px',
                      color: '#111827',
                      border: 'none',
                      outline: 'none',
                      fontSize: '16px',
                      borderRadius: '8px',
                      boxSizing: 'border-box'
                    }}
                    placeholder=""
                    {...register('emailOrUsername', {
                      required: 'Email or username is required',
                    })}
                  />
                  <label
                    htmlFor="emailOrUsername"
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: emailFocused || emailOrUsernameValue ? '-10px' : '12px',
                      backgroundColor: 'white',
                      padding: '0 4px',
                      fontSize: emailFocused || emailOrUsernameValue ? '14px' : '16px',
                      color: emailFocused 
                        ? (errors.emailOrUsername ? '#dc2626' : '#4f46e5') 
                        : (errors.emailOrUsername ? '#dc2626' : '#6b7280'),
                      transition: 'all 0.3s ease',
                      pointerEvents: 'none',
                      transformOrigin: 'left'
                    }}
                  >
                    Email or Username
                  </label>
                </div>
                {errors.emailOrUsername && (
                  <p id="emailOrUsername-error" role="alert" style={{
                    marginTop: '8px',
                    fontSize: '14px',
                    color: '#dc2626'
                  }}>
                    {errors.emailOrUsername.message}
                  </p>
                )}
              </div>

              {/* Password Input Field */}
              <div>
                <div style={{
                  position: 'relative',
                  borderRadius: '8px',
                  border: errors.password 
                    ? '1px solid #ef4444' 
                    : passwordFocused 
                      ? '1px solid #4f46e5' 
                      : '1px solid #d1d5db',
                  transition: 'all 0.3s ease',
                  boxShadow: errors.password 
                    ? '0 0 0 2px rgba(239, 68, 68, 0.2)'
                    : passwordFocused 
                      ? '0 0 0 2px rgba(79, 70, 229, 0.2)'
                      : 'none'
                }}>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    aria-invalid={!!errors.password}
                    aria-describedby="password-error"
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    data-testid="password-input"
                    style={{
                      display: 'block',
                      width: '100%',
                      maxWidth: '100%',
                      minWidth: '0',
                      backgroundColor: 'transparent',
                      padding: '12px 16px',
                      paddingRight: '48px',
                      color: '#111827',
                      border: 'none',
                      outline: 'none',
                      fontSize: '16px',
                      borderRadius: '8px',
                      boxSizing: 'border-box'
                    }}
                    placeholder=""
                    {...register('password', {
                      required: 'Password is required',
                    })}
                  />
                  <label
                    htmlFor="password"
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: passwordFocused || passwordValue ? '-10px' : '12px',
                      backgroundColor: 'white',
                      padding: '0 4px',
                      fontSize: passwordFocused || passwordValue ? '14px' : '16px',
                      color: passwordFocused 
                        ? (errors.password ? '#dc2626' : '#4f46e5') 
                        : (errors.password ? '#dc2626' : '#6b7280'),
                      transition: 'all 0.3s ease',
                      pointerEvents: 'none',
                      transformOrigin: 'left'
                    }}
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      top: '50%',
                      right: '12px',
                      transform: 'translateY(-50%)',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '4px',
                      color: '#6b7280',
                      backgroundColor: 'transparent',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      transition: 'color 0.3s ease'
                    }}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onMouseOver={(e) => e.currentTarget.style.color = '#4f46e5'}
                    onMouseOut={(e) => e.currentTarget.style.color = '#6b7280'}
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" role="alert" style={{
                    marginTop: '8px',
                    fontSize: '14px',
                    color: '#dc2626'
                  }}>
                    {errors.password.message}
                  </p>
                )}
              </div>
              
              {/* Additional Options */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <input
                    id="remember-me"
                    name="remember-me"
                    type="checkbox"
                    style={{
                      height: '16px',
                      width: '16px',
                      borderRadius: '4px',
                      border: '1px solid #d1d5db',
                      color: '#4f46e5'
                    }}
                  />
                  <label htmlFor="remember-me" style={{
                    marginLeft: '8px',
                    display: 'block',
                    fontSize: '14px',
                    color: '#374151'
                  }}>
                    Remember me
                  </label>
                </div>
                <div style={{ fontSize: '14px' }}>
                  <a href="#" style={{
                    fontWeight: '500',
                    color: '#4f46e5',
                    textDecoration: 'none'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.color = '#4338ca'}
                  onMouseOut={(e) => e.currentTarget.style.color = '#4f46e5'}>
                    Forgot your password?
                  </a>
                </div>
              </div>

              {/* Submit Button */}
              <div>
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    display: 'flex',
                    width: '100%',
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: '8px',
                    backgroundColor: loading ? '#a5b4fc' : '#4f46e5',
                    padding: '12px 16px',
                    fontSize: '16px',
                    fontWeight: '600',
                    color: 'white',
                    boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                    transition: 'all 0.3s ease',
                    border: 'none',
                    cursor: loading ? 'not-allowed' : 'pointer'
                  }}
                  aria-live="polite"
                  onMouseOver={(e) => {
                    if (!loading) e.currentTarget.style.backgroundColor = '#4338ca';
                  }}
                  onMouseOut={(e) => {
                    if (!loading) e.currentTarget.style.backgroundColor = '#4f46e5';
                  }}
                  onMouseDown={(e) => {
                    if (!loading) e.currentTarget.style.backgroundColor = '#3730a3';
                  }}
                  onMouseUp={(e) => {
                    if (!loading) e.currentTarget.style.backgroundColor = '#4338ca';
                  }}
                >
                  {loading ? (
                    <>
                      <LoadingSpinner />
                      Signing in...
                    </>
                  ) : 'Sign in'}
                </button>
              </div>
            </div>
          </form>

          {/* Registration Link */}
          <p style={{
            marginTop: '32px',
            textAlign: 'center',
            fontSize: '14px',
            color: '#6b7280'
          }}>
            Not a member?{' '}
            <Link href="/auth/register" style={{
              fontWeight: '500',
              color: '#4f46e5',
              textDecoration: 'none'
            }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </main>
    </>
  );
}