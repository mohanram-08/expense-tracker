import { cn } from '@/lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn('h-5 w-5 shrink-0', className)}
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="4.5" stroke="currentColor" strokeWidth="1.75" />
      <path d="M7.5 8.5H16.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M7.5 12H13.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <path d="M7.5 15.5H11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="15.75" cy="15.25" r="1.5" fill="#10B981" />
    </svg>
  );
}
