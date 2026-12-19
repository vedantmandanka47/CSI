'use client';

import {useDriveOpen} from '@/components/landing/drive-status';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/components/auth-context';
import { ButtonLink } from '@/components/ui/button';

export function AccountActions({ inverted = false }: { inverted?: boolean }) {
  const driveOpen=useDriveOpen();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div role="status" className="h-12 w-40 rounded-md bg-surface-raised">
        <span className="sr-only">Checking session</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      {(driveOpen||isAuthenticated)&&(<ButtonLink
        href={isAuthenticated ? '/dashboard' : '/register'}
        size="lg"
        variant={inverted ? 'secondary' : 'primary'}
      >
        {isAuthenticated ? 'Open dashboard' : 'Create an account'}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </ButtonLink>)}
      {!isAuthenticated && (
        <Link
          href="/login"
          className="text-sm font-semibold underline underline-offset-4 hover:decoration-2"
        >
          Sign in
        </Link>
      )}
    </div>
  );
}
