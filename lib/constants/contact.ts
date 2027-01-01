// Shared by the contact form and /api/email so both enforce the same limits
export const CONTACT_LIMITS = {
  name: 80,
  email: 254,
  message: 3000,
} as const;
