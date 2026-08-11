'use client';

import { useState } from 'react';
import { Inter } from 'next/font/google';
import { Building2, User, Phone, Mail, Lock, Loader2, Eye, EyeOff } from 'lucide-react';
import { supabaseBrowserClient } from '@/lib/supabase/client';

const inter = Inter({ subsets: ['latin'] });

export default function SignupPage() {
  const [churchName, setChurchName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ churchName, adminName, phone, email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error ?? 'Signup failed.');
      }

      const { error: signInError } = await supabaseBrowserClient.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw signInError;
      }

      setSuccess('Account created! You are now signed in.');
      setChurchName('');
      setAdminName('');
      setPhone('');
      setEmail('');
      setPassword('');
    } catch (submitError: any) {
      setError(submitError?.message ?? 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`${inter.className} min-h-screen bg-zinc-50 flex items-center justify-center p-6`}>
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-zinc-200/50 border border-zinc-100 p-8">
        <header className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-[#1F3A5F] flex items-center justify-center text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3L3 7v7c0 5 9 7 9 7s9-2 9-7V7l-9-4z" fill="#B8860B"/></svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#1F3A5F]">Church CMS</h1>
            <p className="text-sm text-zinc-500">Create your church and admin</p>
          </div>
        </header>

        {error && (
          <div className="mb-4 rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 9v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M12 17h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span className="text-sm">{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-md bg-emerald-50 border border-emerald-100 p-3 text-emerald-700 flex items-center gap-2">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <span className="text-sm">{success}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="churchName" className="sr-only">Church Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Building2 size={18} />
              </span>
              <input
                id="churchName"
                name="churchName"
                type="text"
                value={churchName}
                onChange={(event) => setChurchName(event.target.value)}
                required
                placeholder="Your church name"
                className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#1F3A5F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="adminName" className="sr-only">Admin Full Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <User size={18} />
              </span>
              <input
                id="adminName"
                name="adminName"
                type="text"
                value={adminName}
                onChange={(event) => setAdminName(event.target.value)}
                required
                placeholder="Admin full name"
                className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#1F3A5F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="phone" className="sr-only">Phone (optional)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Phone size={18} />
              </span>
              <input
                id="phone"
                name="phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="Phone number (optional)"
                className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#1F3A5F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="sr-only">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Mail size={18} />
              </span>
              <input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                placeholder="you@church.org"
                className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#1F3A5F]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="sr-only">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-400">
                <Lock size={18} />
              </span>
              <input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                placeholder="Create a password"
                className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 pr-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#1F3A5F]"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-400 hover:text-zinc-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#1F3A5F] text-white rounded-xl py-3 font-semibold hover:bg-[#183149] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isLoading ? <Loader2 className="animate-spin" size={16} /> : null}
              <span>{isLoading ? 'Creating…' : 'Create account'}</span>
            </button>
          </div>
        </form>

        <p className="mt-4 text-center text-sm text-zinc-500">
          Already have an account? <a href="/login" className="text-[#B8860B] font-medium">Sign in</a>
        </p>
      </div>
    </div>
  );
}