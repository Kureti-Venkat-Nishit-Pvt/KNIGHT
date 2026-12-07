import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="font-mono text-sm text-ink-3">Error: 404</div>
      <h1 className="mt-2 text-2xl font-semibold text-ink">Resource not found in state</h1>
      <p className="mt-2 max-w-md text-sm text-ink-2">This page isn&apos;t managed by KNIGHT. Try the dashboard or press Ctrl K to search.</p>
      <Link href="/" className="mt-5 rounded-lg bg-plan px-4 py-2 text-sm font-semibold text-bg hover:brightness-110">
        Back to dashboard
      </Link>
    </div>
  );
}
