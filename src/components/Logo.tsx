/** The Curio mark: a "C" of connected concepts, with one still to discover. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="8 12 90 96" fill="none" className={className}>
      <path d="M76 25.2L41 23.6L20 60L41 96.4L86.1 94.4" stroke="currentColor" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="41" cy="23.6" r="10" fill="currentColor" />
      <circle cx="20" cy="60" r="10" fill="currentColor" />
      <circle cx="41" cy="96.4" r="10" fill="currentColor" />
      <circle cx="86.1" cy="94.4" r="10" fill="currentColor" />
      <circle cx="86.1" cy="25.6" r="8" stroke="currentColor" strokeWidth="6" />
    </svg>
  );
}
