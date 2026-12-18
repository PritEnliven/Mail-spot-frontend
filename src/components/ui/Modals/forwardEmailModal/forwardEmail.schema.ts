import { z } from 'zod';

// An empty list is valid: it means "remove all forward recipients"
// (the rule form then turns "Forward it" off).
export const forwardEmailSchema = z.object({
    forwardToEmailList: z
        .array(z.string().email('Invalid email address')),
});

export type forwardEmailFormValues = z.infer<typeof forwardEmailSchema>;
