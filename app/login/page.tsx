'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Inter } from 'next/font/google';
import { Mail, Lock, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { supabaseBrowserClient } from '@/lib/supabase/client';

const inter = Inter({ subsets: ['latin'] });

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    const { error: signInError } = await supabaseBrowserClient.auth.signInWithPassword({
      email,
      password,
    });

    setIsLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    router.push('/dashboard');
    router.refresh();
  };

  return (
    <div className={`${inter.className} min-h-screen bg-zinc-50 flex items-center justify-center p-6`}>
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-zinc-200/50 border border-zinc-100 p-8">
        <header className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-[#1F3A5F] flex items-center justify-center text-white">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 3L3 7v7c0 5 9 7 9 7s9-2 9-7V7l-9-4z" fill="#B8860B" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#1F3A5F]">Church CMS</h1>
            <p className="text-sm text-zinc-500">Sign in to your dashboard</p>
          </div>
        </header>

        {error ? (
          <div className="mb-4 rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
            <AlertCircle size={18} />
            <span className="text-sm">{error}</span>
          </div>
        ) : null}

        <form className="space-y-4" onSubmit={handleSubmit}>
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
                placeholder="Your password"
                className="mt-1 w-full rounded-2xl border border-zinc-200 px-4 py-3 pl-10 pr-10 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-[#1F3A5F]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-3 flex items-center text-zinc-400 hover:text-zinc-600"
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
              <span>{isLoading ? 'Signing in…' : 'Log in'}</span>
            </button>
          </div>
        </form>

        <p className="mt-2 text-center text-sm">
          <a href="/forgot-password" className="text-zinc-500 hover:text-zinc-700">Forgot your password?</a>
        </p>
        <p className="mt-4 text-center text-sm text-zinc-500">
          New church? <a href="/signup" className="text-[#B8860B] font-medium">Create an account</a>
        </p>
      </div>
    </div>
  );
}