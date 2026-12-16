'use client';

import Link from 'next/link';
import SocialSignInButtons from '@/components/SocialSignInButtons';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/AppContext';
import { registerWithEmail, resendVerificationCode } from '@/lib/apiClient';
import { V3AuthMountainPanel } from '@/components/V3AuthVisual';

export default function RegisterPage() {
  const router = useRouter();
  const { verifyRegistration } = useAppContext();
  const [step, setStep] = useState<'details' | 'verify'>('details');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    gender: '',
    birthday: '',
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setInterval(() => setSeconds((v) => Math.max(0, v - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [seconds]);

  const submitDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await registerWithEmail({
        name: form.name,
        phone: form.phone || undefined,
        gender: form.gender,
        birthday: form.birthday,
        email: form.email,
        password: form.password,
      });
      setForm((current) => ({ ...current, email: result.email }));
      setSeconds(result.resendAfterSeconds);
      setNotice(`We sent a 6-digit code to ${result.email}.`);
      setStep('verify');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create account');
    } finally {
      setSubmitting(false);
    }
  };

  const submitCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await verifyRegistration(form.email, code);
      router.replace('/onboarding');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to verify email');
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    setSubmitting(true);
    setError('');
    try {
      const result = await resendVerificationCode(form.email);
      setSeconds(result.resendAfterSeconds);
      setNotice('A fresh code has been sent.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to resend code');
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
            <h1>{step === 'details' ? 'Create your account.' : 'Verify your email.'}</h1>
            <p>
              {step === 'details'
                ? 'Build better habits, one day at a time.'
                : notice || 'Enter the 6-digit verification code sent to your inbox.'}
            </p>
          </div>

          {step === 'details' && <SocialSignInButtons />}

          {step === 'details' ? (
            <form className="v3-auth-form" onSubmit={submitDetails}>
              <div className="v3-field-group">
                <label htmlFor="reg-name">Full name</label>
                <input id="reg-name" className="v3-auth-input" type="text" autoComplete="name" value={form.name} minLength={2} maxLength={80} required onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>

              <div className="v3-form-grid-2">
                <div className="v3-field-group">
                  <label htmlFor="reg-gender">Gender (optional)</label>
                  <input id="reg-gender" className="v3-auth-input" autoComplete="sex" maxLength={80} placeholder="How you describe yourself" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} />
                </div>
                <div className="v3-field-group">
                  <label htmlFor="reg-birthday">Birthday (optional)</label>
                  <input id="reg-birthday" className="v3-auth-input" type="date" autoComplete="bday" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} />
                </div>
              </div>

              <div className="v3-field-group">
                <label htmlFor="reg-email">Email address</label>
                <input
                  id="reg-email"
                  className="v3-auth-input"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  required
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="v3-field-group">
                <label htmlFor="reg-pass">Password</label>
                <div className="password-field">
                  <input id="reg-pass" className="v3-auth-input" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} maxLength={256} value={form.password} required onChange={(e) => setForm({ ...form, password: e.target.value })} />
                  <button type="button" className="password-toggle" aria-controls="reg-pass" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button>
                </div>
                <small className="v3-password-hint">Use at least 8 characters.</small>
              </div>
              <details className="v3-optional-profile">
                <summary>Add a phone number (optional)</summary>
                <div className="v3-field-group">
                  <label htmlFor="reg-phone">Phone</label>
                  <input id="reg-phone" className="v3-auth-input" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
              </details>

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="v3-auth-submit" disabled={submitting}>
                {submitting ? 'Creating account…' : 'Continue'}
              </button>

              <p className="v3-auth-switch">
                Already have an account? <Link href="/login">Log in</Link>
              </p>
            </form>
          ) : (
            <form className="v3-auth-form" onSubmit={submitCode}>
              <div className="v3-field-group">
                <label htmlFor="reg-otp">6-digit code</label>
                <input
                  id="reg-otp"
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

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="v3-auth-submit" disabled={submitting || code.length !== 6}>
                {submitting ? 'Verifying…' : 'Verify & continue'}
              </button>

              <button
                type="button"
                className="v3-pill-btn"
                style={{ justifyContent: 'center' }}
                disabled={seconds > 0 || submitting}
                onClick={() => void resend()}
              >
                {seconds > 0 ? `Resend code in ${seconds}s` : 'Resend code'}
              </button>
            </form>
          )}
        </div>

        <footer className="v3-auth-footer">Private &amp; encrypted · Terms · Privacy</footer>
      </section>
    </div>
  );
}
