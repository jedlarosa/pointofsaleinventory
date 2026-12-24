import { Link } from '@inertiajs/react';

function decodeLabel(label) {
  if (typeof document === 'undefined') {
    return label;
  }

  const el = document.createElement('div');
  el.innerHTML = label;

  return el.textContent;
}

export default function Pagination({ links }) {
  if (!Array.isArray(links) || links.length <= 3) {
    return null;
  }

  return (
    <div className="mt-5 flex flex-wrap items-center gap-1.5">
      {links.map((link, index) => {
        if (link.label === '...') {
          return (
            <span key={index} className="px-2 text-sm text-gray-400">
              ...
            </span>
          );
        }

        if (!link.url) {
          return (
            <span
              key={index}
              className="cursor-not-allowed rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-400 dark:border-gray-800 dark:text-gray-600"
            >
              {decodeLabel(link.label)}
            </span>
          );
        }

        return (
          <Link
            key={index}
            href={link.url}
            preserveScroll
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
              link.active
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/[0.03]'
            }`}
          >
            {decodeLabel(link.label)}
          </Link>
        );
      })}
    </div>
  );
}
