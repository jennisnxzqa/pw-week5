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
  const response = await request.post("tasks", {
    headers,
    data: {
      title: `Schema ${Date.now()}`
    }
  })
  expect(response.status()).toBe(201)
  const body = await response.json()

  // const task = TaskSchema.parse(await response.json());  push task.id to createdIds
  const task = TaskSchema.parse(body)
  createdIds.push(task.id)

  expect(task.id).toBeDefined()
  expect(task.title).toBeDefined()
  expect(task.description).toBe("")
  expect(task.status).toBe("todo")
  expect(task.priority).toBe("medium")
});

test("Get task matches TaskSchema", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  // create a task, then GET `tasks/${id}` -> 200 and TaskSchema.parse(body).id equals the id
  const createResp = await request.post("tasks", {
    headers,
    data: {
      "title": `Schema get ${Date.now()}`
    }
  })
  expect(createResp.status()).toBe(201)
  const createBody = await createResp.json()
  const created = TaskSchema.parse(createBody)

  const getResp = await request.get(`tasks/${created.id}`, { headers })
  expect(getResp.status()).toBe(200)
  const getBody = await getResp.json()

  const fetched = TaskSchema.parse(getBody)
  expect(fetched.id).toBeDefined()
  expect(fetched.priority).toBe("medium")

});

test.skip("Task list matches TaskListSchema", { tag: "@public" }, async ({ request }) => {
  // GET "tasks?page[size]=2" -> 200 and TaskListSchema.parse(body)
  throw new Error("TODO Lab 3b test 3");
});

test("Validation error matches ErrorSchema", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  // POST "tasks" { title: "" } -> 422, ErrorSchema.parse(body), code "validation_failed", errors is defined
  const response = await request.post("tasks", {
    headers,
    data: {
      title: ""
    }
  })
  expect(response.status()).toBe(422)
  const body = await response.json()
  const error = ErrorSchema.parse(body)
  expect(error.code).toBe("validation_failed")
  expect(error.errors).toBeDefined()

});

test("Not found matches ErrorSchema", { tag: "@public" }, async ({ request }) => {
  // GET "tasks/00000000-0000-7000-8000-000000000000" -> 404, ErrorSchema.parse(body), code "not_found"
  const response = await request.get("tasks/00000000-0000-7000-8000-000000000000");
  expect(response.status()).toBe(404);

  const error = ErrorSchema.parse(await response.json());
  expect(error.code).toBe("not_found");
  expect(error.detail).toStrictEqual("No such item.")
});

test("The schema rejects a wrong value", async ({request}) => {
  // A valid task object passes: TaskSchema.safeParse(valid).success is true.
  // The same object with priority "critical" fails: success false, first issue path "priority".
   const createResp = await request.post("tasks", {
    headers,
    data: {
      "title": `Schema get ${Date.now()}`
    }
  })
  expect(createResp.status()).toBe(201)
  const createBody = await createResp.json()
  const created = TaskSchema.parse(createBody)

  const getResp = await request.get(`tasks/${created.id}`, { headers })
  expect(getResp.status()).toBe(200)
  const getBody = await getResp.json()
  console.log("Get body", getBody)
  const fetched = TaskSchema.safeParse({...getBody, priority: 'critical', status: 'active'})
  console.log("Fetched", fetched.error?.issues)
  expect(fetched.success).toBe(false)
  if(!fetched.success){
    expect(fetched.error.issues[0].path[0]).toBe("status")
    expect(fetched.error.issues[1].path[0]).toBe("priority")
  }
});
