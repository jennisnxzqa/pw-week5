// Lab 3b (on your own): schemas for /tasks, and schema checks in tests.
// First write TaskSchema, TaskListSchema and ErrorSchema in src/schemas.ts (see the TODO there).
// Run:  npm run test:lab3b
import { expect, test } from "@playwright/test";
import { ErrorSchema, TaskListSchema, TaskSchema } from "../src/schemas";

const token = process.env.GOREST_TOKEN;
const headers = { Authorization: `Bearer ${token}` };

let createdIds: string[] = [];

test.afterEach(async ({ request }) => {
  for (const id of createdIds) {
    await request.delete(`tasks/${id}`, { headers });
  }
  createdIds = [];
});

test("Created task matches TaskSchema", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  // POST "tasks" { title: `Schema ${Date.now()}` } -> 201
  // const task = TaskSchema.parse(await response.json());  push task.id to createdIds
  // expect(task.status).toBe("todo")
  throw new Error("TODO Lab 3b test 1");
});

test("Get task matches TaskSchema", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  // create a task, then GET `tasks/${id}` -> 200 and TaskSchema.parse(body).id equals the id
  throw new Error("TODO Lab 3b test 2");
});

test("Task list matches TaskListSchema", { tag: "@public" }, async ({ request }) => {
  // GET "tasks?page[size]=2" -> 200 and TaskListSchema.parse(body)
  throw new Error("TODO Lab 3b test 3");
});

test("Validation error matches ErrorSchema", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  // POST "tasks" { title: "" } -> 422, ErrorSchema.parse(body), code "validation_failed", errors is defined
  throw new Error("TODO Lab 3b test 4");
});

test("Not found matches ErrorSchema", { tag: "@public" }, async ({ request }) => {
  // GET "tasks/00000000-0000-7000-8000-000000000000" -> 404, ErrorSchema.parse(body), code "not_found"
  throw new Error("TODO Lab 3b test 5");
});

test("The schema rejects a wrong value", async () => {
  // A valid task object passes: TaskSchema.safeParse(valid).success is true.
  // The same object with priority "critical" fails: success false, first issue path "priority".
  throw new Error("TODO Lab 3b test 6");
});
