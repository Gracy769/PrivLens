import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogleAccount,
  signUpWithEmail,
  type AuthUser,
} from '../lib/authService';
import { ReactiveFloatObject } from '../components/ReactiveFloatObjects';

interface AuthPageProps {
  mode: 'login' | 'signup';
  onSwitchMode: (mode: 'login' | 'signup') => void;
  onAuthSuccess: (user: AuthUser) => void;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthPage({ mode, onSwitchMode, onAuthSuccess }: AuthPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const isFormReady =
    mode === 'login'
      ? email.trim().includes('@') && password.length >= 6
      : name.trim().length >= 2 && email.trim().includes('@') && password.length >= 6;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await signInWithEmail(email, password)
          : await signUpWithEmail(name, email, password);
      onAuthSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const message = await sendPasswordReset(email);
      setNotice(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const user = await signInWithGoogleAccount();
      onAuthSuccess(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative min-h-[calc(100vh-80px)] bg-white flex items-center justify-center px-6 py-16 overflow-hidden">
      {/* Subtle reactive floating line-art objects on desktop margins */}
      <div className="hidden xl:block absolute left-14 top-28 w-28 h-28 opacity-75">
        <ReactiveFloatObject kind="keys" direction="left" label="Apartment keys" />
      </div>
      <div className="hidden xl:block absolute right-14 bottom-24 w-28 h-28 opacity-75">
        <ReactiveFloatObject kind="shieldWatch" direction="right" label="On-device privacy shield" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[390px] text-center"
      >
        {/* Centered Lemonade-signature cursive brand mark above form (Img 2) */}
        <h1 className="font-script text-[42px] leading-none text-[#4A4A4A] mb-3">PrivLens</h1>
        <p className="text-[14px] text-[#7A7A7A] mb-8">
          {mode === 'login'
            ? 'Sign in to check your lease with on-device redaction'
            : 'Create your free account to protect your rental lease'}
        </p>

        {/* Minimalist Lemonade-style Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="sr-only">
                Full name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="FULL NAME"
                className="w-full rounded-[4px] border border-[#DEDEDE] bg-white px-4 py-3.5 text-[13px] font-medium tracking-[0.04em] text-[#4A4A4A] placeholder:text-[#A5A5A5] focus:border-[#FF0083] focus:outline-none transition-colors"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="sr-only">
              Email address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="EMAIL ADDRESS"
              className="w-full rounded-[4px] border border-[#DEDEDE] bg-white px-4 py-3.5 text-[13px] font-medium tracking-[0.04em] text-[#4A4A4A] placeholder:text-[#A5A5A5] focus:border-[#FF0083] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="sr-only">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="PASSWORD (MIN 6 CHARACTERS)"
              className="w-full rounded-[4px] border border-[#DEDEDE] bg-white px-4 py-3.5 text-[13px] font-medium tracking-[0.04em] text-[#4A4A4A] placeholder:text-[#A5A5A5] focus:border-[#FF0083] focus:outline-none transition-colors"
            />
          </div>

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={loading}
                onClick={handleForgotPassword}
                className="cursor-pointer text-xs font-semibold text-[#7A7A7A] hover:text-[#FF0083] transition-colors disabled:opacity-60"
              >
                Forgot password?
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 pt-0.5">
              {error}
            </p>
          )}

          {notice && (
            <p role="status" className="text-xs font-semibold text-[#0B9E83] pt-0.5">
              {notice}
            </p>
          )}

          {/* Primary Button — mirrors Lemonade's subtle gray-to-magenta activation */}
          <button
            type="submit"
            disabled={loading}
            className={`w-full cursor-pointer rounded-[4px] py-3.5 text-[12.5px] font-extrabold uppercase tracking-[0.09em] transition-all ${
              isFormReady
                ? 'btn-magenta text-white'
                : 'bg-[#E2E2E2] text-white hover:bg-[#FF0083]'
            } disabled:opacity-60`}
          >
            {loading
              ? mode === 'login'
                ? 'SIGNING IN...'
                : 'CREATING ACCOUNT...'
              : mode === 'login'
              ? 'LOG IN'
              : 'CREATE ACCOUNT'}
          </button>
        </form>

        {/* Clean Divider */}
        <div className="my-6 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.08em] text-[#B0B0B0]">
          <span className="h-px flex-1 bg-[#EAEAEA]" />
          <span>or</span>
          <span className="h-px flex-1 bg-[#EAEAEA]" />
        </div>

        {/* Google Account Auth Button (Firebase GoogleAuthProvider) */}
        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          data-testid="google-auth-btn"
          className="w-full inline-flex items-center justify-center gap-2.5 cursor-pointer rounded-[4px] border border-[#DEDEDE] bg-white px-4 py-3.5 text-[13px] font-bold text-[#4A4A4A] hover:border-[#4A4A4A] hover:bg-[#FAFAFA] transition-colors disabled:opacity-60"
        >
          <GoogleIcon />
          {mode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
        </button>

        {/* Switch Login <-> Sign Up */}
        <p className="mt-7 text-[13.5px] text-[#6E6E6E]">
          {mode === 'login' ? (
            <>
              New to PrivLens?{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  onSwitchMode('signup');
                }}
                className="cursor-pointer font-bold text-[#FF0083] hover:underline"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  onSwitchMode('login');
                }}
                className="cursor-pointer font-bold text-[#FF0083] hover:underline"
              >
                Log in
              </button>
            </>
          )}
        </p>

      </motion.div>
    </section>
  );
}
