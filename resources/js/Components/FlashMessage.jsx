export default function FlashMessage({ message, error }) {
  if (!message && !error) {
    return null;
  }

  return (
    <div className="mb-4 space-y-2">
      {message && (
        <div className="rounded-xl border border-success-200 bg-success-50 px-4 py-3 text-sm font-medium text-success-700 dark:border-success-500/30 dark:bg-success-500/15 dark:text-success-400">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm font-medium text-error-700 dark:border-error-500/30 dark:bg-error-500/15 dark:text-error-400">
          {error}
        </div>
      )}
    </div>
  );
}
