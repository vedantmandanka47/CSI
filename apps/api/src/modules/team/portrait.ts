import sharp from 'sharp';
import { z } from 'zod';

export const maxBytes = 10 * 1024 * 1024;
export const cropSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    zoom: z.number().min(1).max(10),
  })
  .strict();
export type Crop = z.infer<typeof cropSchema>;

// Coordinates are fractions of the available travel after EXIF rotation and zoom.
export async function portrait(bytes: Buffer, crop: Crop) {
  if (!bytes.length || bytes.length > maxBytes) throw new Error('Invalid file size');
  const image = sharp(bytes, { limitInputPixels: 40000000, failOn: 'warning' });
  const meta = await image.metadata();
  if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages ?? 1) !== 1)
    throw new Error('Unsupported image');
  const { width, height } = meta.autoOrient;
  const unit = Math.floor(Math.min(width / 3, height / 4) / crop.zoom);
  if (unit < 32) throw new Error('Crop too small');
  const w = unit * 3,
    h = unit * 4;
  const data = await image
    .autoOrient()
    .extract({
      left: Math.round((width - w) * crop.x),
      top: Math.round((height - h) * crop.y),
      width: w,
      height: h,
    })
    .resize(600, 800)
    .flatten({ background: '#e9edff' })
    .webp({ quality: 88 })
    .toBuffer();
  return { data, format: meta.format };
}
