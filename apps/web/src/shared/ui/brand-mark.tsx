import React from 'react';

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 38" fill="currentColor" aria-hidden="true">
      <path d="M1 19A18 18 0 0 1 19 1v8A10 10 0 0 0 19 29v8A18 18 0 0 1 1 19ZM23 1h16v8H23zm0 14h12v8H23zm0 14h8v8h-8z" />
    </svg>
  );
}
