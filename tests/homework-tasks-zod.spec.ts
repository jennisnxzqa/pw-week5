// Homework: automate all 15 cases from the HW - tasks sheet.
// Run: npm test (or npx playwright test tests/homework-tasks-zod.spec.ts)
// Uses the same baseURL and environment token as Lab 2.
// Lab 2's 3 title boundary cases remain in lab02-tasks.spec.ts.
import { expect, test, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { TaskSchema, ErrorSchema, ValidationErrorSchema } from '../src/task.schema';

// parse() fails the test if the response does not match the schema.
// Keep HTTP status and business assertions separate from schema checks.

const token = process.env.GOREST_TOKEN;
const headers = { Authorization: `Bearer ${token}` };
// Existing valid user is a precondition in TC-POST-01; override if stale.
const userId = process.env.GOREST_USER_ID || '019cc2a0-20c0-7551-8c3a-60311d591a9d';
let createdIds: string[] = [];
const uniqueTitle = () => `Homework ${Date.now()}-${randomUUID()}`;

// Requires baseURL ending in /public/v3/ (same as Lab 2).
async function postTask(request: APIRequestContext, data: Record<string, unknown>) {
  const response = await request.post('tasks', { headers, data });
  if (response.status() === 201) {
    const body = await response.json();
    if (typeof body?.id === 'string') createdIds.push(body.id);
  }
  return response;
}

async function createTask(request: APIRequestContext) {
  const response = await postTask(request, { title: uniqueTitle() });
  expect(response.status()).toBe(201);
  const body = TaskSchema.parse(await response.json());
  return body;
}

async function deleteTask(request: APIRequestContext, id: string) {
  const response = await request.delete(`tasks/${id}`, { headers });
  if (response.status() === 204) createdIds = createdIds.filter(item => item !== id);
  return response;
}

test.afterEach(async ({ request }) => {
  const ids = createdIds;
  createdIds = [];
  const failures: string[] = [];
  for (const id of ids) {
    try {
      const response = await request.delete(`tasks/${id}`, { headers });
      if (![204, 404].includes(response.status())) failures.push(`${id}: ${response.status()}`);
    } catch (error) { failures.push(`${id}: ${String(error)}`); }
  }
  expect(failures, 'Task cleanup failures').toEqual([]);
});

test('TC-POST-01 Create task with all valid fields', { tag: '@token' }, async ({ request }) => {
  test.skip(!token, 'GOREST_TOKEN is not set');
  const payload = { user_id: userId, title: uniqueTitle(), status: 'todo', priority: 'high', due_on: '2026-12-31' };
  const response = await postTask(request, payload);
  expect(response.status()).toBe(201);
  const body = TaskSchema.parse(await response.json());
  expect(body).toMatchObject(payload);
});

test('TC-POST-02 Create task with null user_id', { tag: '@token' }, async ({ request }) => {
  test.skip(!token, 'GOREST_TOKEN is not set');
  const title = uniqueTitle();
  const response = await postTask(request, { user_id: null, title });
  expect(response.status()).toBe(201);
  const body = TaskSchema.parse(await response.json());
  expect(body.user_id).toBeNull();
  expect(body.title).toBe(title);
});

test('TC-POST-03 Create task with minimum required fields', { tag: '@token' }, async ({ request }) => {
  test.skip(!token, 'GOREST_TOKEN is not set');
  const title = uniqueTitle();
  const response = await postTask(request, { title });
  expect(response.status()).toBe(201);
  expect(TaskSchema.parse(await response.json())).toMatchObject({ title, status: 'todo', priority: 'medium', user_id: null, due_on: null, description: '', read_only: false });
});

const invalidCases = [
  { id: 'TC-POST-04', name: 'Missing mandatory title', field: '/title', code: 'required', data: () => ({}) },
  { id: 'TC-POST-05', name: 'Invalid status', field: '/status', code: 'invalid', data: () => ({ title: uniqueTitle(), status: 'pending' }) },
  { id: 'TC-POST-06', name: 'Invalid priority', field: '/priority', code: 'invalid', data: () => ({ title: uniqueTitle(), priority: 'critical' }) },
  { id: 'TC-POST-07', name: 'Invalid user_id format', field: '/user_id', code: 'invalid', data: () => ({ title: uniqueTitle(), user_id: '12345' }) },
  { id: 'TC-POST-08', name: 'Invalid due_on date format', field: '/due_on', code: 'invalid', data: () => ({ title: uniqueTitle(), due_on: '15-11-2026' }) },
];
for (const item of invalidCases) {
  test(`${item.id} ${item.name}`, { tag: '@token' }, async ({ request }) => {
    test.skip(!token, 'GOREST_TOKEN is not set');
    const response = await postTask(request, item.data());
    expect(response.status()).toBe(422);
    const body = ValidationErrorSchema.parse(await response.json());
    expect(body.errors).toEqual(expect.arrayContaining([expect.objectContaining({ pointer: item.field, code: item.code })]));
  });
}

test('TC-POST-09 Create without Authorization token', { tag: '@public' }, async ({ playwright, baseURL }) => {
  const publicRequest = await playwright.request.newContext({ baseURL });
  try {
    const response = await publicRequest.post('tasks', { data: { title: uniqueTitle() } });
    if (response.status() === 201) {
      const body = await response.json();
      if (typeof body?.id === 'string') createdIds.push(body.id);
    }
    expect(response.status()).toBe(401);
    expect(ErrorSchema.parse(await response.json())).toMatchObject({ code: 'unauthorized', status: 401 });
  } finally { await publicRequest.dispose(); }
});

test('TC-GET-01 Get existing task by valid ID', { tag: '@token' }, async ({ request }) => {
  test.skip(!token, 'GOREST_TOKEN is not set');
  const task = await createTask(request);
  const response = await request.get(`tasks/${task.id}`, { headers });
  expect(response.status()).toBe(200);
  expect(TaskSchema.parse(await response.json())).toEqual(task);
});

test('TC-GET-02 Get task by non-existent ID', { tag: '@public' }, async ({ request }) => {
  // Generate a fresh UUID with a version-7 nibble (matching task IDs).
  const uuid = randomUUID();
  const unknownId = `${uuid.slice(0, 14)}7${uuid.slice(15)}`;
  const response = await request.get(`tasks/${unknownId}`);
  expect(response.status()).toBe(404);
  expect(ErrorSchema.parse(await response.json())).toMatchObject({ code: 'not_found', status: 404 });
});

test('TC-GET-03 Get task with invalid ID format', { tag: '@public' }, async ({ request }) => {
  const response = await request.get('tasks/invalid-id-123');
  expect(response.status()).toBe(400);
  expect(ErrorSchema.parse(await response.json())).toMatchObject({ code: 'invalid_parameter', status: 400 });
});

test('TC-DEL-01 Delete existing task by valid ID', { tag: '@token' }, async ({ request }) => {
  test.skip(!token, 'GOREST_TOKEN is not set');
  const task = await createTask(request);
  const response = await deleteTask(request, task.id);
  expect(response.status()).toBe(204);
  expect(await response.text()).toBe('');
});

test('TC-DEL-02 Delete already deleted task', { tag: '@token' }, async ({ request }) => {
  test.skip(!token, 'GOREST_TOKEN is not set');
  const task = await createTask(request);
  expect((await deleteTask(request, task.id)).status()).toBe(204);
  const response = await request.delete(`tasks/${task.id}`, { headers });
  expect(response.status()).toBe(404);
  expect(ErrorSchema.parse(await response.json())).toMatchObject({ code: 'not_found', status: 404 });
});

test('TC-DEL-03 Delete without Authorization token', { tag: '@token' }, async ({ request, playwright, baseURL }) => {
  test.skip(!token, 'GOREST_TOKEN is not set');
  const task = await createTask(request);
  const publicRequest = await playwright.request.newContext({ baseURL });
  try {
    const response = await publicRequest.delete(`tasks/${task.id}`);
    expect(response.status()).toBe(401);
    expect(ErrorSchema.parse(await response.json())).toMatchObject({ code: 'unauthorized', status: 401 });
  } finally { await publicRequest.dispose(); }
});
