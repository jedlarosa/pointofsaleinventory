import { useEffect, useState } from 'react';
import { IconAlertTriangle, IconCheck, IconClose } from './Icons';

export default function FlashMessage({ message, error }) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setDismissed(false);
  }, [message, error]);

  if (dismissed || (!message && !error)) {
    return null;
  }

  return (
    <div className="mb-5 space-y-2.5">
      {message && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-success-200 bg-success-50/90 px-4 py-3 text-sm font-medium text-success-800 shadow-theme-xs dark:border-success-500/30 dark:bg-success-500/15 dark:text-success-300"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-500/15 text-success-600 dark:text-success-400">
              <IconCheck className="h-3.5 w-3.5" />
            </span>
            <span>{message}</span>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss notification"
            className="rounded-lg p-1 text-success-600/70 hover:bg-success-100 hover:text-success-800 dark:text-success-400 dark:hover:bg-success-500/20"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-error-200 bg-error-50/90 px-4 py-3 text-sm font-medium text-error-800 shadow-theme-xs dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-300"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-error-500/15 text-error-600 dark:text-error-400">
              <IconAlertTriangle className="h-3.5 w-3.5" />
            </span>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss alert"
            className="rounded-lg p-1 text-error-600/70 hover:bg-error-100 hover:text-error-800 dark:text-error-400 dark:hover:bg-error-500/20"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
