import { title } from "process";
import { array, z } from "zod";

// Shapes of what the API sends back. Written from the GoREST v3 responses.
// UserSchema, MetaSchema and UserListSchema are given. Lab 3b: you write TaskSchema, TaskListSchema, ErrorSchema.

export const UserSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  status: z.enum(["active", "inactive"]),
  read_only: z.boolean(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const MetaSchema = z.object({
  has_more: z.boolean(),
  next_cursor: z.string().nullable(),
  total: z.number().nullable(),
});

export const UserListSchema = z.object({
  data: z.array(UserSchema),
  meta: MetaSchema,
});

// TODO Lab 3b: a task has
//   id (uuid), title (text), description (text or null), status (todo | in_progress | done),
//   priority (low | medium | high | urgent), due_on (text or null), user_id (text or null),
//   created_at (text), updated_at (text)
export const TaskSchema = z.object({

id: z.string().uuid(),
user_id: z.string().uuid().nullable(),
title: z.string(),
description: z.string(),
status: z.enum(["todo","in_progress","done"]),
priority: z.enum(["low", "medium" ,"high", "urgent"]),
due_on: z.string().nullable(),
created_at: z.string().datetime(),
updated_at: z.string().datetime(),
});

// TODO Lab 3b: { data: list of tasks, meta: MetaSchema }
export const TaskListSchema = z.object({
  data: z.array(TaskSchema),
  meta: MetaSchema
});

// TODO Lab 3b: an error has code (text), detail (text), status (number),
//   and an OPTIONAL list errors: each { pointer, code, detail } (all text)
export const ErrorSchema = z.object({
code : z.string(),
detail: z.string(),
status: z.number(),
errors: z.array(z.object({pointer: z.string(), code: z.string(), detail: z.string()})).optional()
});

export type User = z.infer<typeof UserSchema>;
export type Task = z.infer<typeof UserSchema>;