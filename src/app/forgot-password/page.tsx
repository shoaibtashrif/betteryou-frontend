'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { requestPasswordResetCode, resetPasswordWithCode } from '@/lib/apiClient';
import { V3AuthMountainPanel } from '@/components/V3AuthVisual';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const preset = new URLSearchParams(window.location.search).get('email');
    if (preset && !email) setEmail(preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setInterval(() => setSeconds((v) => Math.max(0, v - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [seconds]);

  const sendCode = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const result = await requestPasswordResetCode(email);
      setNotice(result.message);
      setSeconds(result.resendAfterSeconds);
      setStep('reset');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to send code');
    } finally {
      setSubmitting(false);
    }
  };

  const submitReset = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await resetPasswordWithCode({ email, code, password });
      router.replace('/login');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to reset password');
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
            <h1>Reset your password.</h1>
            <p>
              {step === 'email'
                ? 'Enter the exact email of the account you want to reset. Codes are only sent to that account’s verified inbox.'
                : `${notice} Resetting password for ${email.trim().toLowerCase()}.`}
            </p>
          </div>

          {step === 'email' ? (
            <form className="v3-auth-form" onSubmit={(e) => void sendCode(e)}>
              <div className="v3-field-group">
                <label htmlFor="reset-email">Email address</label>
                <input
                  id="reset-email"
                  className="v3-auth-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  required
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}
              <button className="v3-auth-submit" type="submit" disabled={submitting}>
                {submitting ? 'Sending…' : 'Send reset code'}
              </button>
            </form>
          ) : (
            <form className="v3-auth-form" onSubmit={submitReset}>
              <div className="v3-field-group">
                <label htmlFor="reset-code">6-digit code</label>
                <input
                  id="reset-code"
                  className="v3-auth-input otp-input"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  required
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
              <div className="v3-field-group">
                <label htmlFor="new-password">New password</label>
                <input
                  id="new-password"
                  className="v3-auth-input"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={password}
                  required
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="v3-field-group">
                <label htmlFor="confirm-new-password">Re-enter password</label>
                <input
                  id="confirm-new-password"
                  className="v3-auth-input"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  value={confirmPassword}
                  required
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}
              <button className="v3-auth-submit" type="submit" disabled={submitting || code.length !== 6}>
                {submitting ? 'Resetting…' : 'Set new password'}
              </button>
              <button
                type="button"
                className="v3-pill-btn"
                style={{ justifyContent: 'center' }}
                disabled={seconds > 0 || submitting}
                onClick={() => void sendCode()}
              >
                {seconds > 0 ? `Resend code in ${seconds}s` : 'Resend code'}
              </button>
            </form>
          )}

          <p className="v3-auth-switch" style={{ marginTop: 18 }}>
            <Link href="/login">Back to log in</Link>
          </p>
        </div>

        <footer className="v3-auth-footer">Private &amp; encrypted · Terms · Privacy</footer>
      </section>
    </div>
  );
}
