export interface PhotoConsentContext {
  photo: string | null | undefined;
  photoConsent: boolean;
  targetUserId?: string;
  viewerUserId?: string;
  allowSelf?: boolean;
}

/**
 * Centralized DPDP photo consent redaction predicate (TASK-043 / F32).
 * Returns the photo URL only when explicit `photoConsent` is granted, or
 * when `allowSelf` is true and the viewer is the target user themselves.
 */
export function resolveAuthorizedPhotoUrl(ctx: PhotoConsentContext): string | null {
  if (!ctx.photo) {
    return null;
  }

  if (ctx.photoConsent) {
    return ctx.photo;
  }

  if (
    ctx.allowSelf &&
    ctx.targetUserId &&
    ctx.viewerUserId &&
    ctx.targetUserId === ctx.viewerUserId
  ) {
    return ctx.photo;
  }

  return null;
}
