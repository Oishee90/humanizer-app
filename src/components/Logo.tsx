/** A letter P with lines of text beside its stem. The same mark is in public/favicon.svg. */
export function Logo() {
  return (
    <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7.5" fill="#fff" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9.5 25V7.5h7.6a4.9 4.9 0 0 1 0 9.8H9.5" stroke="#2540d9" strokeWidth="3.4" />
        <path d="M15.6 21.4h7.6M15.6 25h4" stroke="#f2b600" strokeWidth="2.2" />
      </g>
    </svg>
  );
}
