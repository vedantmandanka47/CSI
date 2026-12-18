'use client';
import { useEffect, useRef } from 'react';
export function QrCamera({
  onScan,
  onError,
}: {
  onScan: (value: string) => void;
  onError: (message: string) => void;
}) {
  const preview = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onScan, onError });
  useEffect(() => {
    callbacks.current = { onScan, onError };
  }, [onScan, onError]);
  useEffect(() => {
    const video = preview.current!;
    let stopped = false;
    let timer: number;
    let stream: MediaStream | undefined;
    function stop() {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
    }
    function fail(message: string) {
      if (stopped) return;
      stop();
      callbacks.current.onError(message);
    }
    function hide() {
      if (document.hidden) fail('Camera paused. Start it again when ready.');
    }
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        fail('Camera unavailable. Use HTTPS or enter a code instead.');
        return;
      }
      try {
        const media = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (stopped) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = media;
        media
          .getVideoTracks()[0]
          ?.addEventListener('ended', () => fail('Camera disconnected. Try again.'));
        video.srcObject = media;
        await video.play();
        const { default: decode } = await import('jsqr');
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error();
        function scan() {
          if (stopped) return;
          try {
            if (video.readyState >= 2 && video.videoWidth) {
              const size = Math.min(video.videoWidth, video.videoHeight);
              const width = Math.min(840, size);
              canvas.width = canvas.height = width;
              ctx!.drawImage(
                video,
                (video.videoWidth - size) / 2,
                (video.videoHeight - size) / 2,
                size,
                size,
                0,
                0,
                width,
                width,
              );
              const code = decode(ctx!.getImageData(0, 0, width, width).data, width, width, {
                inversionAttempts: 'dontInvert',
              });
              if (code) {
                stop();
                callbacks.current.onScan(code.data);
                return;
              }
            }
            timer = window.setTimeout(scan, 180);
          } catch {
            fail('Unable to read the camera. Try a different check-in method.');
          }
        }
        scan();
      } catch (error) {
        fail(
          error instanceof DOMException && error.name === 'NotAllowedError'
            ? 'Camera permission denied. Allow camera access or enter a code.'
            : 'Camera unavailable. Check your device or enter a code.',
        );
      }
    }
    document.addEventListener('visibilitychange', hide);
    void start();
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stop();
    };
  }, []);
  return (
    <video
      ref={preview}
      muted
      playsInline
      aria-label="Center the member QR code in the camera"
      className="mx-auto aspect-square w-full max-w-sm rounded-md bg-text object-cover"
    />
  );
}
