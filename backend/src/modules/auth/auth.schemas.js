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

// Emails are always stored lowercase.
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email('Enter a valid email address')

export const tokenSchema = z.string().trim().min(20).max(200)

export const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().optional(), // not needed if the account has no password yet
  newPassword: passwordSchema,
})

export const forgotPasswordSchema = z.object({ email: emailSchema })
export const validateResetTokenSchema = z.object({ token: tokenSchema })
export const resetPasswordSchema = z.object({ token: tokenSchema, newPassword: passwordSchema })

export const tokenBodySchema = z.object({ token: tokenSchema })
export const acceptInviteSchema = z.object({ token: tokenSchema, newPassword: passwordSchema })
export const requestEmailChangeSchema = z.object({
  email: emailSchema,
  currentPassword: z.string().optional(), // required when the account has a password
})

export const profileSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Keep the name under 100 characters'),
})