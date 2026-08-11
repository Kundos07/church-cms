'use client';

import { useState } from 'react';
import { Inter } from 'next/font/google';
import { Mail, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { supabaseBrowserClient } from '@/lib/supabase/client';

const inter = Inter({ subsets: ['latin'] });

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);

   const { error: resetError } = await supabaseBrowserClient.auth.resetPasswordForEmail(email, {
  redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
});

    setIsLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setSuccess('If an account exists for that email, a reset link has been sent.');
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
            <p className="text-sm text-zinc-500">Reset your password</p>
          </div>
        </header>

        {error ? (
          <div className="mb-4 rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
            <AlertCircle size={18} />
            <span className="text-sm">{error}</span>
          </div>
        ) : null}

        {success ? (
          <div className="mb-4 rounded-md bg-emerald-50 border border-emerald-100 p-3 text-emerald-700 flex items-center gap-2">
            <CheckCircle2 size={18} />
            <span className="text-sm">{success}</span>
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

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#1F3A5F] text-white rounded-xl py-3 font-semibold hover:bg-[#183149] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isLoading ? <Loader2 className="animate-spin" size={16} /> : null}
            <span>{isLoading ? 'Sending…' : 'Send reset link'}</span>
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-zinc-500">
          Remembered it? <a href="/login" className="text-[#B8860B] font-medium">Back to login</a>
        </p>
      </div>
    </div>
  );
}