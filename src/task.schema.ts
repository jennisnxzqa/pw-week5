import { z } from 'zod';

// Response schemas based on the Actual response column in HW - tasks.
export const TaskSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().nullable(),
  title: z.string().min(1).max(200),
  description: z.string(),
  status: z.enum(['todo', 'in_progress', 'done']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  due_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  read_only: z.boolean(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const ErrorSchema = z.object({
  code: z.string(),
  detail: z.string(),
  instance: z.string(),
  request_id: z.string().uuid(),
  status: z.number().int(),
  title: z.string(),
  type: z.string().url(),
});

export const ValidationErrorSchema = ErrorSchema.extend({
  code: z.literal('validation_failed'),
  status: z.literal(422),
  errors: z.array(z.object({
    code: z.string(),
    detail: z.string(),
    pointer: z.string(),
  })).min(1),
});


// Inferred TypeScript types are available when a test needs typed response data.
export type Task = z.infer<typeof TaskSchema>;
export type ApiError = z.infer<typeof ErrorSchema>;
export type ValidationError = z.infer<typeof ValidationErrorSchema>;
