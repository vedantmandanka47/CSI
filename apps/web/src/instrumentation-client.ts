import { z } from 'zod';

// Avoid the dynamic code generation probe under our nonce-based script policy.
z.config({ jitless: true });
