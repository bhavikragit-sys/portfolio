import { z } from 'zod';

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  topicMin: 2,
  topicMax: 80,
  emailMax: 160,
  messageMax: 2000,
} as const;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.nameMin, 'Please enter your name.')
    .max(CONTACT_LIMITS.nameMax, 'Name is too long.'),
  topic: z
    .string()
    .trim()
    .min(CONTACT_LIMITS.topicMin, 'Please pick or type a topic.')
    .max(CONTACT_LIMITS.topicMax, 'Topic is too long.'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email.')
    .max(CONTACT_LIMITS.emailMax, 'Email is too long.')
    .email('Please enter a valid email address.'),
  message: z
    .string()
    .trim()
    .max(CONTACT_LIMITS.messageMax, 'Details are too long (max 2,000 characters).')
    .optional()
    .default(''),
  website: z.string().max(0).optional().default(''),
});

export type ContactInput = z.infer<typeof contactSchema>;
