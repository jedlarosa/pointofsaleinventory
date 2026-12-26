export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" fill="url(#cwMobileGrad)" />
      <path
        d="M18 6.8L27.5 10.6V17.4C27.5 23.1 23.5 27.6 18 29.4C12.5 27.6 8.5 23.1 8.5 17.4V10.6L18 6.8Z"
        fill="white"
        fillOpacity="0.12"
        stroke="white"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M19.8 11.4L13.5 19.2H18.1L16.3 25.1L22.6 17.1H18L19.8 11.4Z"
        fill="white"
      />
      <defs>
        <linearGradient
          id="cwMobileGrad"
          x1="0"
          y1="0"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#465FFF" />
          <stop offset="1" stopColor="#161950" />
        </linearGradient>
      </defs>
    </svg>
  );
}
