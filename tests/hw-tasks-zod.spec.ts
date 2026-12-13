import { test, expect } from '@playwright/test';
import {
  TaskSchema,
  ErrorSchema,
  ValidationErrorSchema,
} from '../src/task.schema';


const BASE_URL = process.env.BASE_URL;
const TOKEN = process.env.GOREST_TOKEN;

const authHeaders = {
  Authorization: `Bearer ${TOKEN}`,
  'Content-Type': 'application/json',
};

test.describe('Tasks API - POST / GET / DELETE', () => {
  let createdTaskId: string;
  const createdTaskIds: string[] = [];

  // ==================== CLEANUP ====================

 test.afterAll(async ({ request }) => {
    for (const id of createdTaskIds) {
      const res = await request.delete(`${BASE_URL}/tasks/${id}`, {
        headers: authHeaders,
      });
    }
  });

  // ==================== POST ====================

  test('TC-POST-01: Create task with all valid fields', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: authHeaders,
      data: {
        user_id: '019cc2a0-20c0-7551-8c3a-60311d591a9d',
        title: 'Test',
        status: 'todo',
        priority: 'high',
        due_on: '2026-12-31',
      },
    });

    expect(res.status()).toBe(201);

    const body = TaskSchema.parse(await res.json());

    expect(body.title).toBe('Test');
    expect(body.priority).toBe('high');

    createdTaskId = body.id;
    createdTaskIds.push(body.id);
  });

  test('TC-POST-02: Create task with null user_id', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: authHeaders,
      data: {
        user_id: null,
        title: 'Task for nobody',
      },
    });

    expect(res.status()).toBe(201);

    const body = TaskSchema.parse(await res.json());

    expect(body.user_id).toBeNull();

    createdTaskIds.push(body.id);
  });

  test('TC-POST-03: Create task with minimum required fields', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: authHeaders,
      data: {
        title: 'New task',
      },
    });

    expect(res.status()).toBe(201);

    const body = TaskSchema.parse(await res.json());

    expect(body.status).toBe('todo');
    expect(body.priority).toBe('medium');

    createdTaskIds.push(body.id);
  });

  test('TC-POST-04: Create task with missing mandatory field (title)', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: authHeaders,
      data: {
        status: 'todo',
      },
    });

    expect(res.status()).toBe(422);

    const body = ValidationErrorSchema.parse(await res.json());
    expect(body.errors[0].code).toBe('required');
    expect(body.errors[0].detail).toBe('is required');
    expect(body.errors[0].pointer).toBe('/title');
  });

  test('TC-POST-05: Create task with invalid status', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: authHeaders,
      data: {
        title: 'Invalid Status',
        status: 'pending',
      },
    });

    expect(res.status()).toBe(422);

    const body = ValidationErrorSchema.parse(await res.json());

    expect(body.errors[0].pointer).toBe('/status');
  });

  test('TC-POST-06: Create task with invalid priority', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: authHeaders,
      data: {
        title: 'Invalid Priority',
        priority: 'critical',
      },
    });

    expect(res.status()).toBe(422);

    const body = ValidationErrorSchema.parse(await res.json());

    expect(body.errors[0].pointer).toBe('/priority');
  });

  test('TC-POST-07: Create task with invalid user_id format', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: authHeaders,
      data: {
        title: 'Invalid User',
        user_id: '12345',
      },
    });

    expect(res.status()).toBe(422);

    const body = ValidationErrorSchema.parse(await res.json());

    expect(body.errors[0].pointer).toBe('/user_id');
  });

  test('TC-POST-08: Create task with invalid due_on date format', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: authHeaders,
      data: {
        title: 'Invalid Date',
        due_on: '15-11-2026',
      },
    });

    expect(res.status()).toBe(422);

    const body = ValidationErrorSchema.parse(await res.json());

    expect(body.errors[0].pointer).toBe('/due_on');
  });

  test('TC-POST-09: Create task without Authorization token', async ({ request }) => {
    const res = await request.post(`${BASE_URL}/tasks`, {
      headers: {
        'Content-Type': 'application/json',
      },
      data: {
        title: 'No Auth',
      },
    });

    expect(res.status()).toBe(401);

    const body = ErrorSchema.parse(await res.json());


    expect(body.code).toBe('unauthorized');
  });

  // ==================== GET ====================

  test('TC-GET-01: Get existing task by valid ID', async ({ request }) => {
    const res = await request.get(
      `${BASE_URL}/tasks/${createdTaskId}`,
      {
        headers: authHeaders,
      }
    );

    expect(res.status()).toBe(200);

    const body = TaskSchema.parse(await res.json());

    expect(body.id).toBe(createdTaskId);
  });

  test('TC-GET-02: Get task by non-existent ID', async ({ request }) => {
    const fakeUuid = '00000000-0000-0000-0000-000000000000';

    const res = await request.get(
      `${BASE_URL}/tasks/${fakeUuid}`,
      {
        headers: authHeaders,
      }
    );

    expect(res.status()).toBe(404);

    const body = ErrorSchema.parse(await res.json());

    expect(body.code).toBe('not_found');
  });

  test('TC-GET-03: Get task with invalid ID format', async ({ request }) => {
    const res = await request.get(
      `${BASE_URL}/tasks/invalid-id-123`,
      {
        headers: authHeaders,
      }
    );

    expect(res.status()).toBe(400);

    const body = ErrorSchema.parse(await res.json());

    expect(body.code).toBe('invalid_parameter');
  });

  // ==================== DELETE ====================

  test('TC-DEL-03: Delete task without Authorization token', async ({ request }) => {
    const res = await request.delete(
      `${BASE_URL}/tasks/${createdTaskId}`
    );

    expect(res.status()).toBe(401);

    const body = ErrorSchema.parse(await res.json());

    expect(body.code).toBe('unauthorized');
  });

  test('TC-DEL-01: Delete existing task by valid ID', async ({ request }) => {
    const res = await request.delete(
      `${BASE_URL}/tasks/${createdTaskId}`,
      {
        headers: authHeaders,
      }
    );

    expect(res.status()).toBe(204);
    expect(await res.text()).toBe('');
  });

  test('TC-DEL-02: Delete already deleted / non-existent task', async ({ request }) => {
    const res = await request.delete(
      `${BASE_URL}/tasks/${createdTaskId}`,
      {
        headers: authHeaders,
      }
    );

    expect(res.status()).toBe(404);

    const body = ErrorSchema.parse(await res.json());

    expect(body.code).toBe('not_found');
  });
});