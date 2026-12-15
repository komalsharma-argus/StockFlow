import { z } from 'zod'
import { emailSchema, passwordSchema, usernameSchema } from '../auth/auth.schemas.js'

export const ROLES = [
  'ADMIN',
  'MANAGER',
  'BILLING_CLERK',
  'ACCOUNTANT',
  'CUSTOMER_SUPPORT',
  'CUSTOMER',
]

const roleSchema = z.enum(ROLES)
const nameSchema = z.string().trim().min(2, 'Name is required').max(100)

// Rules:
//  - staff roles must have an email (they get an invite link)
//  - CUSTOMER logins are linked to an existing customer record; email is optional
//  - a user with no email needs a temporary password instead (there is no invite)
//  - never both: either an invite is emailed or a temporary password is set
export const createUserSchema = z
  .object({
    name: nameSchema,
    username: usernameSchema,
    email: emailSchema.optional(),
    role: roleSchema,
    customerId: z.number().int().positive().optional(),
    temporaryPassword: passwordSchema.optional(),
  })
  .superRefine((d, ctx) => {
    const issue = (path, message) => ctx.addIssue({ code: 'custom', path: [path], message })

    if (d.role === 'CUSTOMER') {
      if (!d.customerId) issue('customerId', 'Customer logins must be linked to a customer')
    } else {
      if (d.customerId) issue('customerId', 'Only customer logins can be linked to a customer')
      if (!d.email) issue('email', 'Email is required for staff accounts')
    }
    if (!d.email && !d.temporaryPassword) {
      issue('email', 'Give an email (to send an invite) or a temporary password')
    }
    if (d.email && d.temporaryPassword) {
      issue('temporaryPassword', 'Use either an email invite or a temporary password, not both')
    }
  })

export const updateUserSchema = z
  .object({
    name: nameSchema.optional(),
    email: emailSchema.optional(),
    role: roleSchema.optional(),
    isActive: z.boolean().optional(),
    customerId: z.number().int().positive().nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, 'Provide at least one field to change')

export const temporaryPasswordSchema = z.object({ password: passwordSchema })
