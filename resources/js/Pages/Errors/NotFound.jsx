import { Head, Link, usePage } from '@inertiajs/react';
import GuestLayout from '../../Layouts/GuestLayout';
import { IconBrandMark } from '../../Components/Icons';
import { BTN_PRIMARY } from '../../lib/format';

export default function NotFound() {
  const { settings } = usePage().props;

  return (
    <GuestLayout>
      <Head title="Page Not Found" />

      <div className="relative z-1 flex min-h-screen flex-col items-center justify-center overflow-hidden bg-gray-50 p-6 dark:bg-gray-950">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-theme-md dark:border-gray-800 dark:bg-gray-900">
          <div className="mx-auto mb-4 flex justify-center">
            <IconBrandMark className="h-12 w-12" />
          </div>

          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Error 404
          </p>
          <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">Page not found</h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            The screen you requested doesn&apos;t exist or may have been moved.
          </p>

          <div className="mt-6 flex justify-center">
            <Link href="/dashboard" className={BTN_PRIMARY}>
              Back to Dashboard
            </Link>
          </div>
        </div>

        <p className="mt-6 text-xs text-gray-400">
          &copy; {new Date().getFullYear()} {settings?.business_name || 'CyberWrath POS'} · Demo Project by{' '}
          <a
            href="https://cyberwrath.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono font-semibold text-brand-600 hover:underline dark:text-brand-400"
          >
            cyberwrath.tech
          </a>
        </p>
      </div>
    </GuestLayout>
  );
}
