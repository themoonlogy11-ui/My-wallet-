import React from 'react';

interface CoinLogoProps {
  symbol: string;
  size?: number;
  className?: string;
}

export const CoinLogo: React.FC<CoinLogoProps> = ({ symbol, size = 40, className = '' }) => {
  const sym = symbol.toUpperCase();

  if (sym === 'BTC') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-label="Bitcoin">
        <circle cx="32" cy="32" r="32" fill="#F7931A" />
        <path
          fill="#FFFFFF"
          d="M44.3 27.6c.6-4.1-2.5-6.3-6.8-7.8l1.4-5.6-3.4-.8-1.4 5.4c-.9-.2-1.8-.4-2.7-.6l1.4-5.5-3.4-.8-1.4 5.6c-.7-.2-1.5-.3-2.2-.5l-4.7-1.2-.9 3.6s2.5.6 2.5.6c1.4.3 1.6 1.2 1.6 2l-1.6 6.4c.1 0 .2.1.3.1l-.3-.1-2.2 8.9c-.2.4-.6 1.1-1.6.8 0 0-2.5-.6-2.5-.6l-1.7 3.9 4.4 1.1c.8.2 1.6.4 2.4.6l-1.4 5.7 3.4.8 1.4-5.6c.9.3 1.8.5 2.7.7l-1.4 5.6 3.4.8 1.4-5.7c5.8 1.1 10.2.7 12-4.6 1.5-4.3-.1-6.7-3.1-8.3 2.2-.5 3.9-2 4.3-5.1zm-7.7 10.8c-1.1 4.3-8.2 2-10.5 1.4l1.9-7.5c2.3.6 9.8 1.7 8.6 6.1zm1.1-10.9c-1 3.9-6.9 1.9-8.9 1.4l1.7-6.8c2 .5 8.2 1.4 7.2 5.4z"
        />
      </svg>
    );
  }

  if (sym === 'ETH') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-label="Ethereum">
        <circle cx="32" cy="32" r="32" fill="#627EEA" />
        <g fill="#FFFFFF">
          <polygon fillOpacity="0.602" points="32,10 32,26.3 45.8,32.5" />
          <polygon points="32,10 18.2,32.5 32,26.3" />
          <polygon fillOpacity="0.602" points="32,43.2 32,54 45.8,34.9" />
          <polygon points="32,54 32,43.2 18.2,34.9" />
          <polygon fillOpacity="0.2" points="32,40.6 45.8,32.5 32,26.3" />
          <polygon fillOpacity="0.602" points="18.2,32.5 32,40.6 32,26.3" />
        </g>
      </svg>
    );
  }

  if (sym === 'BNB') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-label="BNB Smart Chain">
        <circle cx="32" cy="32" r="32" fill="#F3BA2F" />
        <path
          fill="#FFFFFF"
          d="M24.2 28.9L32 21.1l7.8 7.8 4.5-4.5L32 12.1 19.7 24.4l4.5 4.5zm-12.1 3.1l4.5-4.5 4.5 4.5-4.5 4.5-4.5-4.5zm12.1 3.1L32 42.9l7.8-7.8 4.5 4.5L32 51.9 19.7 39.6l4.5-4.5zm18.7-3.1l4.5-4.5 4.5 4.5-4.5 4.5-4.5-4.5zM36.6 32L32 27.4 28.6 30.8l-.4.4-.8.8 4.6 4.6 4.6-4.6z"
        />
      </svg>
    );
  }

  if (sym === 'TRX') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-label="TRON">
        <circle cx="32" cy="32" r="32" fill="#EB0029" />
        <path
          fill="#FFFFFF"
          d="M15.4 16.5l14.7 34.4 20.5-24.8-6.9-6.6-28.3-3zm4.8 3.2l19.3 2.1-8.4 7.7-10.9-9.8zm12.7 11.7l9.2-8.4 4.8 4.6-14 3.8zm-1.6 1.5l14.7-4-14.3 17.3-.4-13.3zm-2.4-.5l-9.3-10.4 9.7 23.1-.4-12.7z"
        />
      </svg>
    );
  }

  if (sym === 'USDT') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-label="Tether USDT">
        <circle cx="32" cy="32" r="32" fill="#26A17B" />
        <path
          fill="#FFFFFF"
          d="M35.9 29.8v-4.2h9.7V18H18.4v7.6h9.7v4.2c-7.8.4-13.7 2-13.7 3.9s5.9 3.5 13.7 3.9V49h7.8V37.6c7.8-.4 13.7-2 13.7-3.9s-5.9-3.5-13.7-3.9zm-3.9 6.6c-6.8 0-12.4-1.2-12.4-2.7 0-1.3 4.4-2.4 10.4-2.6v3.7c.7 0 1.3.1 2 .1s1.4 0 2-.1v-3.7c6 .2 10.4 1.3 10.4 2.6 0 1.5-5.6 2.7-12.4 2.7z"
        />
      </svg>
    );
  }

  if (sym === 'USDC') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-label="USD Coin">
        <circle cx="32" cy="32" r="32" fill="#2775CA" />
        <path
          fill="#FFFFFF"
          d="M32 13a19 19 0 1019 19 19 19 0 00-19-19zm0 34.4A15.4 15.4 0 1147.4 32 15.4 15.4 0 0132 47.4z"
          opacity="0.35"
        />
        <path
          fill="#FFFFFF"
          d="M24.2 18.8a15.3 15.3 0 000 26.4l1.7-2.9a12 12 0 010-20.6l-1.7-2.9zm15.6 0l-1.7 2.9a12 12 0 010 20.6l1.7 2.9a15.3 15.3 0 000-26.4z"
        />
        <path
          fill="#FFFFFF"
          d="M33.4 29.7c-2.6-.7-3.3-1.3-3.3-2.5 0-1.3 1.1-2.1 2.7-2.1 1.6 0 2.5.7 2.7 2h2.7c-.2-2.2-1.6-3.7-3.8-4.1v-2.4h-2.5v2.4c-2.4.4-4 2-4 4.3 0 2.6 1.7 3.9 4.7 4.6 2.6.6 3.3 1.4 3.3 2.6 0 1.4-1.2 2.3-2.9 2.3-1.8 0-2.8-.8-3.1-2.3h-2.8c.3 2.5 1.8 4.1 4.4 4.5v2.4h2.5V39c2.5-.4 4.2-2.1 4.2-4.4 0-2.8-1.6-4.1-4.8-4.9z"
        />
      </svg>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-full bg-slate-200 text-slate-700 font-black flex items-center justify-center text-xs shrink-0 ${className}`}
    >
      {sym.slice(0, 3)}
    </div>
  );
};
