export function CakeMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path
        fill="var(--color-surface)"
        d="M7 22.5c0 .8.7 1.5 1.5 1.5h15c.8 0 1.5-.7 1.5-1.5L22 11.4c-.2-1-1.1-1.7-2.1-1.7h-7.8c-1 0-1.9.7-2.1 1.7z"
      />
      <circle cx="16" cy="8.2" r="2.3" fill="var(--color-surface)" />
    </svg>
  );
}
