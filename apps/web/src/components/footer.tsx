import { MotionList } from '@/components/ui/motion-presence';
import { OfficialContact } from '@/components/official-contact';
import {useDriveOpen} from '@/components/landing/drive-status';
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';

export function Footer() {
  const driveOpen=useDriveOpen();
  const currentYear = new Date().getFullYear();

  return (
    <footer id="footer" className="border-t-[1.5px] border-border bg-surface text-text transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4 lg:grid-cols-5">
          {/* Institutional Brand info */}
          <div className="space-y-4 md:col-span-2">
            <div className="flex items-center gap-3">
              <div className="relative h-9 w-9 overflow-hidden rounded-md border-[1.5px] border-border bg-surface p-1">
                <Image
                  src="/brand/csi-logo.png"
                  alt="CSI GCET Logo"
                  width={36}
                  height={36}
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-base font-bold text-text">
                  CSI GCET Student Branch
                </span>
                <span className="text-sm text-text-muted">
                  Computer Society of India Region III
                </span>
              </div>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-text-muted">
              Computer Society of India Student Branch at G H Patel College of Engineering &amp;
              Technology, Vallabh Vidyanagar.
            </p>
            <div className="text-sm text-text-muted">
              Charutar Vidyamandal (CVM) Educational Hub
            </div>
          </div>

          {/* Core Navigation */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-text">Navigation</h2>
            <MotionList as="ul" className="mt-3 text-sm">
              <li>
                <Link href="/" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/events" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Events &amp; Workshops
                </Link>
              </li>
              <li>
                <Link href="/team" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Committees &amp; Team
                </Link>
              </li>
              <li>
                <Link href="/about" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  About CSI GCET
                </Link>
              </li>
            </MotionList>
          </div>

          {/* Membership Portal */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-text">Membership</h2>
            <MotionList as="ul" className="mt-3 text-sm">
              <li>
                {driveOpen&&(<Link href="/register" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Join the Branch
                </Link>)}
              </li>
              <li>
                <Link href="/login" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/verify-email" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Email Verification
                </Link>
              </li>
              <li>
                <Link href="/forgot-password" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Password Recovery
                </Link>
              </li>
            </MotionList>
          </div>

          {/* Platform & Governance */}
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-text">Governance</h2>
            <MotionList as="ul" className="mt-3 text-sm">
              <OfficialContact subject="CSI GCET enquiry" footer />
              <li>
                <Link href="/privacy" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Data Protection &amp; Privacy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text">
                  Terms of Use
                </Link>
              </li>
              <li>
                <a
                  href="https://gcet.ac.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center text-text-muted transition-colors hover:text-text"
                >
                  GCET Official Website
                </a>
              </li>
            </MotionList>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-sm text-text-muted sm:flex-row">
          <p>&copy; {currentYear} Computer Society of India &mdash; GCET Student Branch. All rights reserved.</p>
          <p>Operated by CSI Student Branch under GCET Faculty Guidance</p>
        </div>
      </div>
    </footer>
  );
}
