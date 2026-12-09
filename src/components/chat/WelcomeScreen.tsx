'use client';

import Image from 'next/image';
import { ShieldCheck, Truck } from 'lucide-react';
import CategoryCards from './CategoryCards';
import OccasionChips from './OccasionChips';
import SuggestedPrompts from './SuggestedPrompts';

interface WelcomeScreenProps {
  onSelect: (message: string) => void;
  disabled?: boolean;
}

/** Faint lotus-petal pattern that fades out downwards: a subtle Sri Lankan touch. */
function LotusPattern({ className }: { className?: string }) {
  return (
    <svg className={className} aria-hidden width="100%" height="100%">
      <defs>
        <pattern id="kq-lotus" width="44" height="44" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M22 10c3 4 3 8 0 12c-3-4-3-8 0-12z" />
            <path d="M22 22c4-3 8-3 12 0c-4 3-8 3-12 0z" />
            <path d="M22 22c-4-3-8-3-12 0c4 3 8 3 12 0z" />
            <path d="M22 22c3 4 3 8 0 12c-3-4-3-8 0-12z" />
            <circle cx="0" cy="0" r="2" />
            <circle cx="44" cy="0" r="2" />
            <circle cx="0" cy="44" r="2" />
            <circle cx="44" cy="44" r="2" />
          </g>
        </pattern>
        <linearGradient id="kq-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id="kq-mask">
          <rect width="100%" height="100%" fill="url(#kq-fade)" />
        </mask>
      </defs>
      <rect width="100%" height="100%" fill="url(#kq-lotus)" mask="url(#kq-mask)" />
    </svg>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2.5 mt-6 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
      {children}
    </h2>
  );
}

/** Empty-chat screen: greeting, categories, occasions, example prompts and trust hints. */
export default function WelcomeScreen({ onSelect, disabled }: WelcomeScreenProps) {
  return (
    <div className="relative">
      <LotusPattern className="pointer-events-none absolute inset-x-0 top-0 h-48 text-emerald-600/15 dark:text-emerald-400/10" />

      <div className="relative mx-auto max-w-3xl px-4 pb-8 pt-10 sm:pt-14">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/android-chrome-192x192.png"
            alt=""
            width={56}
            height={56}
            priority
            className="mb-4 size-14 rounded-2xl shadow-sm"
          />
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-[28px] dark:text-zinc-50">
            Hi! I&apos;m KapruQ.
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
            Tell me what you&apos;re looking for, or start with a category or an idea below.
          </p>
        </div>

        <CategoryCards onSelect={onSelect} disabled={disabled} />

        <SectionHeading>Shopping for an occasion?</SectionHeading>
        <OccasionChips onSelect={onSelect} disabled={disabled} />

        <SectionHeading>Or just ask</SectionHeading>
        <SuggestedPrompts onSelect={onSelect} disabled={disabled} />

        <p className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <Truck className="size-3.5" aria-hidden />
            Island-wide delivery
          </span>
          <span aria-hidden>·</span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" aria-hidden />
            Secure payment via Kapruka
          </span>
        </p>
      </div>
    </div>
  );
}
