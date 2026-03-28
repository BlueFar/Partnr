'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm, SubmitHandler } from 'react-hook-form';
import { useAuth } from '@/hooks/useAuth';

interface RegisterFormData {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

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

export default function RegisterPage() {
  const { registerUser, loading, error: authError } = useAuth();
  const router = useRouter();
  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterFormData>({
    mode: 'onChange'
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  
  // Focus states for floating labels
  const [displayNameFocused, setDisplayNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);

  // Watch field values for floating labels
  const displayNameValue = watch('displayName', '');
  const emailValue = watch('email', '');
  const passwordValue = watch('password', '');
  const confirmPasswordValue = watch('confirmPassword', '');
  const password = watch('password', '');

  const onSubmit: SubmitHandler<RegisterFormData> = async (data) => {
    try {
      const registeredUser = await registerUser(data.email, data.password, data.displayName);
      if (registeredUser) {
        setSuccessMessage('Successfully registered! Redirecting...');
        setTimeout(() => {
          router.push('/dashboard');
        }, 1500);
      }
    } catch (e) {
      console.error("Registration failed:", e);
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
        background: 'radial-gradient(circle at center, rgba(99, 102, 241, 0.1) 0%, rgba(249, 250, 251, 1) 50%, rgba(249, 250, 251, 1) 100%)',
        padding: '16px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        position: 'relative'
      }}>
        {/* Background overlay */}
        <div style={{
          position: 'absolute',
          inset: '0',
          background: 'radial-gradient(circle at center, rgba(99, 102, 241, 0.08) 0%, rgba(249, 250, 251, 1) 70%)',
          zIndex: -1
        }} />
        
        <div style={{
          width: '100%',
          maxWidth: '448px'
        }}>
          {/* Header Section */}
          <div style={{
            textAlign: 'center',
            marginBottom: '32px'
          }}>
            {/* Branding Icon */}
            <svg style={{
              margin: '0 auto 16px auto',
              height: '40px',
              width: 'auto',
              color: '#4f46e5'
            }} viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5-10-5-10 5z"/>
            </svg>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 'bold',
              color: '#111827',
              letterSpacing: '-0.025em',
              marginBottom: '8px'
            }}>
              Create Your Partnr Account
            </h1>
            <p style={{
              marginTop: '8px',
              color: '#6b7280',
              fontSize: '14px'
            }}>
              Join the premier Web3 Partnership Marketplace
            </p>
          </div>

          {/* Registration Form Card */}
          <div style={{
            backgroundColor: 'white',
            padding: '32px',
            borderRadius: '16px',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            border: '1px solid rgba(229, 231, 235, 0.8)'
          }}>
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                
                {/* Success Message */}
                {successMessage && (
                  <div style={{
                    backgroundColor: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    color: '#065f46',
                    padding: '12px 16px',
                    borderRadius: '8px',
                    fontSize: '14px',
                    textAlign: 'center'
                  }}>
                    {successMessage}
                  </div>
                )}

                {/* Server Error Display */}
                {authError && (
                  <div role="alert" style={{
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    padding: '12px 16px',
                    borderRadius: '8px',
                    fontSize: '14px',
                    textAlign: 'center'
                  }}>
                    {authError}
                  </div>
                )}

                {/* Display Name Input */}
                <div>
                  <div style={{
                    position: 'relative',
                    borderRadius: '8px',
                    border: errors.displayName 
                      ? '1px solid #ef4444' 
                      : displayNameFocused 
                        ? '1px solid #4f46e5' 
                        : '1px solid #d1d5db',
                    transition: 'all 0.3s ease',
                    boxShadow: errors.displayName 
                      ? '0 0 0 2px rgba(239, 68, 68, 0.2)'
                      : displayNameFocused 
                        ? '0 0 0 2px rgba(79, 70, 229, 0.2)'
                        : 'none',
                    backgroundColor: '#f9fafb'
                  }}>
                    <input
                      id="displayName"
                      type="text"
                      autoComplete="name"
                      onFocus={() => setDisplayNameFocused(true)}
                      onBlur={() => setDisplayNameFocused(false)}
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
                      {...register('displayName', {
                        required: 'Full name is required',
                        minLength: { value: 2, message: 'Name must be at least 2 characters' }
                      })}
                    />
                    <label
                      htmlFor="displayName"
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: displayNameFocused || displayNameValue ? '-10px' : '12px',
                        backgroundColor: 'white',
                        padding: '0 4px',
                        fontSize: displayNameFocused || displayNameValue ? '14px' : '16px',
                        color: displayNameFocused 
                          ? (errors.displayName ? '#dc2626' : '#4f46e5') 
                          : (errors.displayName ? '#dc2626' : '#6b7280'),
                        transition: 'all 0.3s ease',
                        pointerEvents: 'none',
                        transformOrigin: 'left'
                      }}
                    >
                      Full Name
                    </label>
                  </div>
                  {errors.displayName && (
                    <p style={{
                      marginTop: '8px',
                      fontSize: '12px',
                      color: '#dc2626'
                    }}>
                      {errors.displayName.message}
                    </p>
                  )}
                </div>

                {/* Email Input */}
                <div>
                  <div style={{
                    position: 'relative',
                    borderRadius: '8px',
                    border: errors.email 
                      ? '1px solid #ef4444' 
                      : emailFocused 
                        ? '1px solid #4f46e5' 
                        : '1px solid #d1d5db',
                    transition: 'all 0.3s ease',
                    boxShadow: errors.email 
                      ? '0 0 0 2px rgba(239, 68, 68, 0.2)'
                      : emailFocused 
                        ? '0 0 0 2px rgba(79, 70, 229, 0.2)'
                        : 'none',
                    backgroundColor: '#f9fafb'
                  }}>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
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
                      {...register('email', {
                        required: 'Email is required',
                        pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Invalid email address' }
                      })}
                    />
                    <label
                      htmlFor="email"
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: emailFocused || emailValue ? '-10px' : '12px',
                        backgroundColor: 'white',
                        padding: '0 4px',
                        fontSize: emailFocused || emailValue ? '14px' : '16px',
                        color: emailFocused 
                          ? (errors.email ? '#dc2626' : '#4f46e5') 
                          : (errors.email ? '#dc2626' : '#6b7280'),
                        transition: 'all 0.3s ease',
                        pointerEvents: 'none',
                        transformOrigin: 'left'
                      }}
                    >
                      Email Address
                    </label>
                  </div>
                  {errors.email && (
                    <p style={{
                      marginTop: '8px',
                      fontSize: '12px',
                      color: '#dc2626'
                    }}>
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* Password Input */}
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
                        : 'none',
                    backgroundColor: '#f9fafb'
                  }}>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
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
                        minLength: { value: 6, message: 'Password must be at least 6 characters' }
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
                    <div style={{
                      position: 'absolute',
                      top: '50%',
                      right: '12px',
                      transform: 'translateY(-50%)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <button 
                        type="button" 
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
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
                        onMouseOver={(e) => e.currentTarget.style.color = '#4f46e5'}
                        onMouseOut={(e) => e.currentTarget.style.color = '#6b7280'}
                      >
                        {showPassword ? <EyeOffIcon style={{ width: '20px', height: '20px' }} /> : <EyeIcon style={{ width: '20px', height: '20px' }} />}
                      </button>
                    </div>
                  </div>
                  {errors.password && (
                    <p style={{
                      marginTop: '8px',
                      fontSize: '12px',
                      color: '#dc2626'
                    }}>
                      {errors.password.message}
                    </p>
                  )}
                </div>

                {/* Confirm Password Input */}
                <div>
                  <div style={{
                    position: 'relative',
                    borderRadius: '8px',
                    border: errors.confirmPassword 
                      ? '1px solid #ef4444' 
                      : confirmPasswordFocused 
                        ? '1px solid #4f46e5' 
                        : '1px solid #d1d5db',
                    transition: 'all 0.3s ease',
                    boxShadow: errors.confirmPassword 
                      ? '0 0 0 2px rgba(239, 68, 68, 0.2)'
                      : confirmPasswordFocused 
                        ? '0 0 0 2px rgba(79, 70, 229, 0.2)'
                        : 'none',
                    backgroundColor: '#f9fafb'
                  }}>
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      onFocus={() => setConfirmPasswordFocused(true)}
                      onBlur={() => setConfirmPasswordFocused(false)}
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
                      {...register('confirmPassword', {
                        required: 'Please confirm your password',
                        validate: value => value === password || 'Passwords do not match'
                      })}
                    />
                    <label
                      htmlFor="confirmPassword"
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: confirmPasswordFocused || confirmPasswordValue ? '-10px' : '12px',
                        backgroundColor: 'white',
                        padding: '0 4px',
                        fontSize: confirmPasswordFocused || confirmPasswordValue ? '14px' : '16px',
                        color: confirmPasswordFocused 
                          ? (errors.confirmPassword ? '#dc2626' : '#4f46e5') 
                          : (errors.confirmPassword ? '#dc2626' : '#6b7280'),
                        transition: 'all 0.3s ease',
                        pointerEvents: 'none',
                        transformOrigin: 'left'
                      }}
                    >
                      Confirm Password
                    </label>
                    <div style={{
                      position: 'absolute',
                      top: '50%',
                      right: '12px',
                      transform: 'translateY(-50%)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <button 
                        type="button" 
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        style={{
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
                        onMouseOver={(e) => e.currentTarget.style.color = '#4f46e5'}
                        onMouseOut={(e) => e.currentTarget.style.color = '#6b7280'}
                      >
                        {showConfirmPassword ? <EyeOffIcon style={{ width: '20px', height: '20px' }} /> : <EyeIcon style={{ width: '20px', height: '20px' }} />}
                      </button>
                    </div>
                  </div>
                  {errors.confirmPassword && (
                    <p style={{
                      marginTop: '8px',
                      fontSize: '12px',
                      color: '#dc2626'
                    }}>
                      {errors.confirmPassword.message}
                    </p>
                  )}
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
                        Creating Account...
                      </>
                    ) : 'Create Account'}
                  </button>
                </div>
              </div>
            </form>

            {/* Login Link */}
            <p style={{
              marginTop: '32px',
              textAlign: 'center',
              fontSize: '14px',
              color: '#6b7280'
            }}>
              Already have an account?{' '}
              <Link href="/auth/login" style={{
                fontWeight: '500',
                color: '#4f46e5',
                textDecoration: 'none'
              }}>
                Log in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </>
  );
}