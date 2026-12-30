'use client';

import Link from 'next/link';
import SocialSignInButtons from '@/components/SocialSignInButtons';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/AppContext';
import { V3AuthMountainPanel } from '@/components/V3AuthVisual';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAppContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      router.replace(!user.onboardingCompleted ? '/onboarding' : user.role === 'admin' ? '/admin' : '/coach');
    } catch {
      setError('Unable to sign in. Check your email and password, then try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="v3-auth-layout">
      <V3AuthMountainPanel />

      <section className="v3-auth-form-col">
        <div className="v3-auth-form-inner">
          <div className="v3-auth-head">
            <h1>Report for duty.</h1>
            <p>Log in to continue with your coach.</p>
          </div>

          <SocialSignInButtons />

          <form className="v3-auth-form" onSubmit={handleSubmit}>
            {error && <div id="login-error" className="auth-error" role="alert">{error}</div>}
            <div className="v3-field-group">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                className="v3-auth-input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="v3-field-group">
              <label htmlFor="password">Password</label>
              <div className="password-field">
                <input
                  id="password"
                  className="v3-auth-input"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error?'login-error':undefined}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-controls="password"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                    {showPassword && <path d="m3 3 18 18" />}
                  </svg>
                </button>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <Link
                href={email.trim() ? `/forgot-password?email=${encodeURIComponent(email.trim())}` : '/forgot-password'}
                className="v3-auth-link"
              >
                Forgot password?
              </Link>
            </div>

            <button type="submit" className="v3-auth-submit" disabled={submitting}>
              {submitting ? 'Logging in…' : 'Log in'}
            </button>

            <p className="v3-auth-switch">
              Don&apos;t have an account? <Link href="/register">Sign up</Link>
            </p>
          </form>
        </div>

        <footer className="v3-auth-footer">Private &amp; encrypted · Terms · Privacy</footer>
      </section>
    </div>
  );
}
