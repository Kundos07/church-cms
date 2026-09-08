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
    <div className={`${inter.className} min-h-screen flex`}>
      {/* LEFT — Brand experience panel (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-[48%] bg-[#252525] relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute inset-0 flex items-center justify-center">
          <svg width="480" height="480" viewBox="0 0 480 480" fill="none" xmlns="http://www.w3.org/2000/svg">
            <line x1="240" y1="240" x2="150" y2="120" stroke="#B65F4A" strokeWidth="1.5" strokeOpacity="0.35" />
            <line x1="240" y1="240" x2="330" y2="110" stroke="#252525" strokeWidth="1.5" strokeOpacity="0.2" />
            <line x1="240" y1="240" x2="380" y2="200" stroke="#252525" strokeWidth="1.5" strokeOpacity="0.2" />
            <line x1="240" y1="240" x2="390" y2="310" stroke="#B65F4A" strokeWidth="1.5" strokeOpacity="0.35" />
            <line x1="240" y1="240" x2="330" y2="390" stroke="#252525" strokeWidth="1.5" strokeOpacity="0.2" />
            <line x1="240" y1="240" x2="150" y2="360" stroke="#B65F4A" strokeWidth="1.5" strokeOpacity="0.35" />
            <line x1="240" y1="240" x2="100" y2="270" stroke="#252525" strokeWidth="1.5" strokeOpacity="0.2" />
            <line x1="240" y1="240" x2="100" y2="200" stroke="#252525" strokeWidth="1.5" strokeOpacity="0.2" />

            <circle cx="240" cy="240" r="30" fill="#F8F6F2" />
            <rect x="228" y="228" width="10" height="10" rx="2" fill="#252525" />
            <rect x="242" y="228" width="10" height="10" rx="2" fill="#B65F4A" />
            <rect x="228" y="242" width="10" height="10" rx="2" fill="#B65F4A" />
            <rect x="242" y="242" width="10" height="10" rx="2" fill="#252525" />

            <circle cx="150" cy="120" r="24" fill="#B65F4A" />
            <path d="M150 112a6 6 0 100 12 6 6 0 000-12zm0 14c-5 0-14 2.5-14 7.5v3h28v-3c0-5-9-7.5-14-7.5z" fill="white" />

            <circle cx="330" cy="110" r="22" fill="#F8F6F2" />
            <path d="M318 102h9a3 3 0 013 3v14a3 3 0 00-3-3h-9v-14zm24 0h-9a3 3 0 00-3 3v14a3 3 0 013-3h9v-14z" stroke="#252525" strokeWidth="1.5" fill="none" />

            <circle cx="380" cy="200" r="22" fill="#F8F6F2" />
            <rect x="368" y="192" width="24" height="16" rx="4" stroke="#252525" strokeWidth="1.5" fill="none" />

            <circle cx="390" cy="310" r="24" fill="#B65F4A" />
            <path d="M390 322s-11-6.5-11-14a6.5 6.5 0 0111-4.6 6.5 6.5 0 0111 4.6c0 7.5-11 14-11 14z" fill="white" />

            <circle cx="330" cy="390" r="22" fill="#F8F6F2" />
            <path d="M320 396l7-8 5 5 9-11" stroke="#252525" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />

            <circle cx="150" cy="360" r="24" fill="#B65F4A" />
            <rect x="140" y="352" width="20" height="16" rx="2" stroke="white" strokeWidth="1.5" fill="none" />
            <line x1="140" y1="358" x2="160" y2="358" stroke="white" strokeWidth="1.5" />

            <circle cx="100" cy="270" r="20" fill="#F8F6F2" />
            <rect x="93" y="263" width="14" height="14" rx="2" stroke="#252525" strokeWidth="1.5" fill="none" />

            <circle cx="100" cy="200" r="18" fill="#F8F6F2" fillOpacity="0.7" />
          </svg>
        </div>

        <svg
          className="absolute bottom-0 left-0 w-full"
          height="140"
          viewBox="0 0 600 140"
          fill="none"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M0 100 C 150 40, 300 140, 600 60 L 600 140 L 0 140 Z" fill="#F8F6F2" fillOpacity="0.06" />
          <path d="M0 110 C 180 60, 320 150, 600 80" stroke="#B65F4A" strokeWidth="3" strokeOpacity="0.5" fill="none" strokeLinecap="round" />
        </svg>

        <div className="relative z-10">
          <h1 className="text-2xl font-semibold text-white">KingdomOS</h1>
          <p className="text-sm text-white/50">by Bezael</p>
        </div>

        <div className="relative z-10 max-w-sm mt-auto pt-24">
          <h2 className="text-2xl font-semibold text-white leading-snug">
            One church. One connected system.
          </h2>
          <p className="mt-3 text-sm text-white/60 leading-relaxed">
            People, ministries, communication, giving, and pastoral care — unified in a single platform built for how churches actually operate.
          </p>
        </div>
      </div>

      {/* RIGHT — Login form */}
      <div className="flex-1 flex items-center justify-center bg-white p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <h1 className="text-xl font-semibold text-[#252525]">KingdomOS</h1>
            <p className="text-xs text-zinc-400">by Bezael</p>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-[#252525]">Welcome back</h2>
            <p className="mt-2 text-sm text-zinc-500">
              Sign in to manage your church, people, and ministry from one connected platform.
            </p>
          </div>

          {error ? (
            <div className="mb-4 rounded-md bg-red-50 border border-red-100 p-3 text-red-700 flex items-center gap-2">
              <AlertCircle size={18} />
              <span className="text-sm">{error}</span>
            </div>
          ) : null}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-zinc-700">
                Email address
              </label>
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
                  className="w-full rounded-xl border border-zinc-200 px-4 py-3 pl-10 text-sm text-zinc-900 outline-none transition focus:border-[#B65F4A] focus:ring-2 focus:ring-[#B65F4A]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-zinc-700">
                Password
              </label>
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
                  className="w-full rounded-xl border border-zinc-200 px-4 py-3 pl-10 pr-10 text-sm text-zinc-900 outline-none transition focus:border-[#B65F4A] focus:ring-2 focus:ring-[#B65F4A]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-3 flex items-center text-zinc-400 hover:text-zinc-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end">
              <a href="/forgot-password" className="text-sm font-medium text-[#B65F4A] hover:text-[#9c4d3c]">
                Forgot password?
              </a>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-[#B65F4A] py-3 font-semibold text-white transition-colors hover:bg-[#9c4d3c] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isLoading ? <Loader2 className="animate-spin" size={16} /> : null}
              <span>{isLoading ? 'Signing in…' : 'Sign In'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-500">
            Don&apos;t have an account?{' '}
            <a href="/signup" className="font-medium text-[#B65F4A] hover:text-[#9c4d3c]">
              Create your church account
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}