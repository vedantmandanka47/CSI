import { z } from 'zod';

const label = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[\p{L}\p{M} .’'&(),/-]+$/u);
export const cardsSchema = z
  .array(
    z
      .object({
        id: z.string().uuid(),
        name: label,
        committee: label,
        position: label,
        photoId: z.string().uuid().nullable(),
      })
      .strict(),
  )
  .max(120)
  .refine((cards) => new Set(cards.map((c) => c.id)).size === cards.length);
export type Cards = z.infer<typeof cardsSchema>;
