/** Brand glyph: two tilted orbits around a core. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" role="presentation" focusable="false">
      <ellipse cx="16" cy="16" rx="13" ry="5.2" stroke="currentColor" strokeWidth="1.6" transform="rotate(-28 16 16)" />
      <ellipse cx="16" cy="16" rx="13" ry="5.2" stroke="currentColor" strokeWidth="1.6" transform="rotate(42 16 16)" />
      <circle cx="16" cy="16" r="2.6" fill="currentColor" />
    </svg>
  );
}
