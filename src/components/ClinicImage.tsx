import { useState } from 'react';
import { Stethoscope } from 'lucide-react';

interface ClinicImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

function getInitials(label: string): string {
  const cleaned = label.replace(/^Dr\.\s*/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ClinicImage({ src, alt, className = '', fallbackLabel }: ClinicImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    const label = fallbackLabel || alt;
    const initials = getInitials(label);
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0F2942] via-[#134E5E] to-[#0D9488] text-white p-3 text-center select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="font-display text-xl sm:text-2xl font-bold tracking-tight">
          {initials}
        </span>
        <Stethoscope className="w-4 h-4 text-teal-200/80 mt-1" strokeWidth={1.8} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
