import { z } from 'zod'

// bcrypt only uses the first 72 bytes, so longer passwords are rejected.
export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .refine((p) => Buffer.byteLength(p, 'utf8') <= 72, 'Password is too long (72 bytes maximum)')

// Reused later when Admin creates users.
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(50)
  .regex(/^[a-z0-9._-]+$/, 'Use only letters, numbers, dots, dashes and underscores')

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(), // not needed if the account has no password yet
  newPassword: passwordSchema,
})
