import { z } from 'zod';

// 1. Schema สำหรับ Task Object (200 OK, 201 Created)
export const TaskSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid().nullable(),
  title: z.string(),
  description: z.string(),
  status: z.enum(['todo', 'in_progress', 'done']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  due_on: z.string().date().nullable(),
  read_only: z.boolean(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

// 2. Schema สำหรับ Error ทั่วไป (400, 401, 404)
export const ErrorSchema = z.object({
  code: z.string(),
  detail: z.string(),
  instance: z.string(),
  request_id: z.string(),
  status: z.number(),
  title: z.string(),
  type: z.string().url(),
});

// 3. Schema สำหรับ Validation Error (422)
export const ValidationErrorSchema = ErrorSchema.extend({
  code: z.literal('validation_failed'),
  status: z.literal(422),
  errors: z.array(
    z.object({
      code: z.string(),
      detail: z.string(),
      pointer: z.string(),
    })
  ),

});