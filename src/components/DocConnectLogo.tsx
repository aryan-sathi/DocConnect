interface DocConnectLogoProps {
  className?: string;
}

export function DocConnectLogo({ className = 'w-8 h-8' }: DocConnectLogoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="docconnect-logo-grad" x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#1e40af" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="url(#docconnect-logo-grad)" />
      {/* Precision clinical cross */}
      <path
        d="M17.25 10.5C17.25 9.67 17.92 9 18.75 9H21.25C22.08 9 22.75 9.67 22.75 10.5V17.25H29.5C30.33 17.25 31 17.92 31 18.75V21.25C31 22.08 30.33 22.75 29.5 22.75H22.75V29.5C22.75 30.33 22.08 31 21.25 31H18.75C17.92 31 17.25 30.33 17.25 29.5V22.75H10.5C9.67 22.75 9 22.08 9 21.25V18.75C9 17.92 9.67 17.25 10.5 17.25H17.25V10.5Z"
        fill="white"
      />
      {/* Connected schedule node */}
      <circle cx="30" cy="10" r="3.25" fill="#5eead4" stroke="#0f172a" strokeOpacity="0.18" strokeWidth="1" />
    </svg>
  );
}
