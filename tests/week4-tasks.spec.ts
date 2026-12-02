// Week 4 tests for /tasks (a working copy). Homework: add a schema check to the tests that read a body.
// Run:  npm run test:homework
// Rules: unique data (Date.now()), clean up what you create, token only from process.env.
import { expect, test } from "@playwright/test";

const token = process.env.GOREST_TOKEN;
const headers = { Authorization: `Bearer ${token}` };

// Ids of tasks created by a test. afterEach deletes them so the next test starts clean.
let createdIds: string[] = [];

test.afterEach(async ({ request }) => {
  for (const id of createdIds) {
    await request.delete(`tasks/${id}`, { headers });
  }
  createdIds = [];
});

test("Create a task with only a title uses the defaults", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  const response = await request.post("tasks", {
    headers,
    data: { title: `Lab2 ${Date.now()}` },
  });
  expect(response.status()).toBe(201);

  const body = await response.json();
  createdIds.push(body.id);
  expect(body.status).toBe("todo");
  expect(body.priority).toBe("medium");
});

test("Create, read, delete, then it is gone", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  const title = `Chain ${Date.now()}`;

  const createResponse = await request.post("tasks", { headers, data: { title } });
  expect(createResponse.status()).toBe(201);
  const created = await createResponse.json();

  const getResponse = await request.get(`tasks/${created.id}`);
  expect(getResponse.status()).toBe(200);
  const fetched = await getResponse.json();
  expect(fetched.title).toBe(title);

  const deleteResponse = await request.delete(`tasks/${created.id}`, { headers });
  expect(deleteResponse.status()).toBe(204);

  const afterResponse = await request.get(`tasks/${created.id}`);
  expect(afterResponse.status()).toBe(404);
  const afterBody = await afterResponse.json();
  expect(afterBody.code).toBe("not_found");
});

// Boundary cases for the title (1 to 200 characters). One test per row: use for...of.
const titleCases = [
  { name: "200 characters is accepted", length: 200, expectedStatus: 201 },
  { name: "201 characters is rejected", length: 201, expectedStatus: 422 },
  { name: "empty title is rejected", length: 0, expectedStatus: 422 },
];

for (const item of titleCases) {
  test(`Title: ${item.name}`, { tag: "@token" }, async ({ request }) => {
    test.skip(!token, "GOREST_TOKEN is not set");
    const response = await request.post("tasks", {
      headers,
      data: { title: "a".repeat(item.length) },
    });
    expect(response.status()).toBe(item.expectedStatus);

    const body = await response.json();
    if (item.expectedStatus === 201) {
      createdIds.push(body.id);
    } else {
      expect(body.code).toBe("validation_failed");
      expect(body.errors[0].pointer).toBe("/title");
    }
  });
}

test("Invalid priority is rejected", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  const response = await request.post("tasks", {
    headers,
    data: { title: `Priority ${Date.now()}`, priority: "critical" },
  });
  expect(response.status()).toBe(422);

  const body = await response.json();
  expect(body.errors[0].pointer).toBe("/priority");
});

test("Create without a token is rejected", { tag: "@public" }, async ({ request }) => {
  const response = await request.post("tasks", { data: { title: "No token" } });
  expect(response.status()).toBe(401);
});

test("Unknown task id gives 404", { tag: "@public" }, async ({ request }) => {
  const response = await request.get("tasks/00000000-0000-7000-8000-000000000000");
  expect(response.status()).toBe(404);

  const body = await response.json();
  expect(body.code).toBe("not_found");
});

test("Malformed task id gives 400", { tag: "@public" }, async ({ request }) => {
  const response = await request.get("tasks/abc");
  expect(response.status()).toBe(400);

  const body = await response.json();
  expect(body.code).toBe("invalid_parameter");
});

test("Deleting twice: the second delete is 404", { tag: "@token" }, async ({ request }) => {
  test.skip(!token, "GOREST_TOKEN is not set");
  const createResponse = await request.post("tasks", {
    headers,
    data: { title: `Twice ${Date.now()}` },
  });
  const created = await createResponse.json();

  const first = await request.delete(`tasks/${created.id}`, { headers });
  expect(first.status()).toBe(204);

  const second = await request.delete(`tasks/${created.id}`, { headers });
  expect(second.status()).toBe(404);
});
