import { useRouteError, isRouteErrorResponse } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';

/**
 * Shown when a page throws while rendering. Uses plain links (full reload) so the
 * app starts fresh, which also recovers from stale code-split chunks after a deploy.
 */
export default function ErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error?.message || 'Unknown error';

  if (import.meta.env.DEV) console.error(error);

  return (
    <div className="container-page grid min-h-[70vh] place-items-center text-center">
      <div>
        <TriangleAlert className="mx-auto size-14 text-marigold-400" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold text-ink-900 dark:text-white">Something went wrong</h1>
        <p className="mt-2 text-ink-500">This page hit an unexpected error. Reloading usually fixes it.</p>
        {import.meta.env.DEV && (
          <pre className="mx-auto mt-4 max-w-xl overflow-auto rounded-lg bg-ink-900/5 p-3 text-left text-sm text-red-600 dark:bg-white/5">
            {message}
          </pre>
        )}
        <div className="mt-8 flex justify-center gap-3">
          <a href={window.location.href} className="btn-primary">Reload page</a>
          <a href="/" className="btn-outline">Go home</a>
        </div>
      </div>
    </div>
  );
}
