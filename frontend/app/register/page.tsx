'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function RegisterRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect');

  useEffect(() => {
    const target = redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : '/login';
    router.replace(target);
  }, [router, redirect]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-on-surface-variant">
      <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
        progress_activity
      </span>
      <p className="font-label-md text-label-md">Redirecting to Bhomji Mart Sign In...</p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center text-on-surface-variant">
          <span className="material-symbols-outlined text-[36px] text-primary animate-spin mb-2">
            progress_activity
          </span>
          <p className="font-label-md text-label-md">Loading...</p>
        </div>
      }
    >
      <RegisterRedirect />
    </Suspense>
  );
}
