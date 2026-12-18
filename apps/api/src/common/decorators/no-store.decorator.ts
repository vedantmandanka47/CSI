import { SetMetadata } from '@nestjs/common';

export const NO_STORE_KEY = 'noStore';

/**
 * Marks a controller or route handler as non-cacheable (`Cache-Control: no-store, private`).
 */
export const NoStore = () => SetMetadata(NO_STORE_KEY, true);
