'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Notice } from '@/components/ui/feedback';
import { CheckCircle2, Terminal, Users, Wrench } from 'lucide-react';
import { apiClient, ApiError } from '@/lib/api-client';
import { AuthLayout } from '@/components/auth/auth-layout';
import { AuthInput } from '@/components/auth/auth-input';
import { PasswordInput } from '@/components/auth/password-input';
import { PasswordChecklist } from '@/components/auth/password-checklist';
import { AuthButton } from '@/components/auth/auth-button';

export default function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [enrollmentNo, setEnrollmentNo] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [verificationToken, setVerificationToken] = useState<string | null>(null);

  // Password requirements calculation
  const hasValidLength = password.length >= 10 && password.length <= 128;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const isPasswordValid = hasValidLength && hasUppercase && hasLowercase && hasNumber && hasSpecial;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors(null);

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match');
      return;
    }

    if (!isPasswordValid) {
      setErrorMsg('Password does not satisfy all security requirements');
      return;
    }

    setSubmitting(true);

    try {
      const res = await apiClient.post<{
        message: string;
        verificationRequired: boolean;
        verificationToken?: string;
      }>('/auth/signup', {
        full_name: fullName,
        email,
        enrollment_no: enrollmentNo.trim() || undefined,
        phone: phone.trim() || undefined,
        password,
      });

      setIsSuccess(true);
      if (res.verificationToken) {
        setVerificationToken(res.verificationToken);
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        if (err.fields) {
          setFieldErrors(err.fields);
        }
      } else {
        setErrorMsg('Registration failed. Please check your network and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const panelDetail = (
    <ul className="space-y-3 pt-2 text-sm text-white/80">
      <li className="flex items-center gap-3">
        <Wrench className="h-4 w-4 shrink-0 text-white/65" aria-hidden="true" />
        <span>Hands-on workshops &amp; lab bootcamps</span>
      </li>
      <li className="flex items-center gap-3">
        <Terminal className="h-4 w-4 shrink-0 text-white/65" aria-hidden="true" />
        <span>Team hackathons &amp; coding sprints</span>
      </li>
      <li className="flex items-center gap-3">
        <Users className="h-4 w-4 shrink-0 text-white/65" aria-hidden="true" />
        <span>Peer mentors &amp; verified event passes</span>
      </li>
    </ul>
  );

  if (isSuccess) {
    return (
      <AuthLayout
        headline="Build things. Together."
        subheadline="Your student branch account is ready for email verification."
        terminalSnippet="> join('csi-gcet') // pending verification"
        panelDetail={panelDetail}
      >
        <div className="space-y-6 text-left">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-md bg-success/15 text-success">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="font-auth-display text-3xl font-bold tracking-tight text-text">
              Check your GCET inbox
            </h1>
            <p className="text-sm leading-relaxed text-text-muted">
              We created your account and sent a verification link to{' '}
              <strong className="font-medium text-text">{email}</strong>. Open the link to activate
              your account.
            </p>
          </div>

          {verificationToken && (
            <div className="space-y-2 rounded-md border-[1.5px] border-auth-border bg-surface p-4">
              <span className="block font-mono text-xs font-semibold uppercase tracking-wider text-text-muted">
                Dev verification token
              </span>
              <p className="break-all rounded bg-surface-raised p-2 font-mono text-xs text-text">
                {verificationToken}
              </p>
              <Link
                href={`/verify-email?token=${verificationToken}`}
                className="inline-block pt-1 text-xs font-semibold text-primary underline hover:opacity-80"
              >
                Verify email now &rarr;
              </Link>
            </div>
          )}

          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex h-12 w-full items-center justify-center rounded-md bg-auth-accent px-5 text-sm font-semibold text-auth-on-accent transition-all hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-auth-navy focus-visible:ring-offset-2"
            >
              Back to sign in
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      headline="Build things. Together."
      subheadline="Join students across CE and IT building real software, running labs, and shipping projects."
      terminalSnippet="> join('csi-gcet')"
      panelDetail={panelDetail}
    >
      <div className="space-y-6 text-left">
        <div className="space-y-1.5">
          <h1 className="font-auth-display text-3xl sm:text-4xl font-bold tracking-tight text-text">
            Create an account
          </h1>
          <p className="text-sm text-text-muted">
            Use your GCET details. Membership enrollment is separate.
          </p>
        </div>

        {errorMsg && <Notice error>{errorMsg}</Notice>}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {/* Name */}
          <AuthInput
            id="fullName"
            name="full_name"
            type="text"
            autoComplete="name"
            label="Full name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Vedant Patel"
            error={fieldErrors?.['full_name']?.[0]}
          />

          {/* Email + Enrollment */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AuthInput
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              label="GCET email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@gcet.ac.in"
              error={fieldErrors?.['email']?.[0]}
            />

            <AuthInput
              id="enrollmentNo"
              name="enrollment_no"
              type="text"
              label="Enrollment no."
              optional
              value={enrollmentNo}
              onChange={(e) => setEnrollmentNo(e.target.value)}
              placeholder="210010116001"
              error={fieldErrors?.['enrollment_no']?.[0]}
            />
          </div>

          {/* Phone */}
          <AuthInput
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            label="Phone number"
            optional
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 9876543210"
            error={fieldErrors?.['phone']?.[0]}
          />

          {/* Passwords + Inline Live Checklist */}
          <div className="space-y-4 border-t border-auth-border pt-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <PasswordInput
                id="password"
                name="password"
                autoComplete="new-password"
                label="Password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 10 characters"
                error={fieldErrors?.['password']?.[0]}
              />

              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                autoComplete="new-password"
                label="Confirm password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
              />
            </div>

            <PasswordChecklist
              hasValidLength={hasValidLength}
              hasUppercase={hasUppercase}
              hasLowercase={hasLowercase}
              hasNumber={hasNumber}
              hasSpecial={hasSpecial}
              hasStartedTyping={password.length > 0}
            />
          </div>

          <div className="pt-1">
            <AuthButton
              type="submit"
              disabled={!isPasswordValid}
              isLoading={submitting}
              loadingText="Creating account..."
            >
              Create account
            </AuthButton>
          </div>
        </form>

        <p className="border-t border-auth-border pt-5 text-sm text-text-muted">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-auth-navy underline underline-offset-4 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-auth-accent rounded-sm"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
