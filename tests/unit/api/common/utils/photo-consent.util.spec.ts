import { resolveAuthorizedPhotoUrl } from '../../../../../apps/api/src/common/utils/photo-consent.util.js';

describe('resolveAuthorizedPhotoUrl (TASK-043 / F32)', () => {
  const sampleUrl = 'https://storage.gcet.ac.in/photos/student-1.jpg';

  it('returns null when photo is null or undefined', () => {
    expect(resolveAuthorizedPhotoUrl({ photo: null, photoConsent: true })).toBeNull();
    expect(resolveAuthorizedPhotoUrl({ photo: undefined, photoConsent: true })).toBeNull();
  });

  it('returns photo URL when explicit photoConsent is true', () => {
    expect(
      resolveAuthorizedPhotoUrl({
        photo: sampleUrl,
        photoConsent: true,
        targetUserId: 'u-1',
        viewerUserId: 'u-2',
      }),
    ).toBe(sampleUrl);
  });

  it('redacts photo URL when photoConsent is false and viewer is another user', () => {
    expect(
      resolveAuthorizedPhotoUrl({
        photo: sampleUrl,
        photoConsent: false,
        targetUserId: 'u-1',
        viewerUserId: 'u-2',
        allowSelf: true,
      }),
    ).toBeNull();

    expect(
      resolveAuthorizedPhotoUrl({
        photo: sampleUrl,
        photoConsent: false,
      }),
    ).toBeNull();
  });

  it('allows photo URL when allowSelf is true and viewer is the target user themselves', () => {
    expect(
      resolveAuthorizedPhotoUrl({
        photo: sampleUrl,
        photoConsent: false,
        targetUserId: 'u-1',
        viewerUserId: 'u-1',
        allowSelf: true,
      }),
    ).toBe(sampleUrl);
  });

  it('redacts photo URL for self when allowSelf is false and photoConsent is false', () => {
    expect(
      resolveAuthorizedPhotoUrl({
        photo: sampleUrl,
        photoConsent: false,
        targetUserId: 'u-1',
        viewerUserId: 'u-1',
        allowSelf: false,
      }),
    ).toBeNull();
  });
});
