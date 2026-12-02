// Before class: run  npm run check:setup  to see that your machine is ready.
import { expect, test } from "@playwright/test";

test("API answers", { tag: "@setup" }, async ({ request }) => {
  const response = await request.get("users?page[size]=1");
  expect(response.status()).toBe(200);
});

test("Token is loaded from .env", { tag: ["@setup", "@token"] }, async () => {
  const token = process.env.GOREST_TOKEN;
  test.skip(!token, "GOREST_TOKEN is empty in .env (fine if you have no token yet)");
  expect(String(token).length).toBeGreaterThanOrEqual(8);
});
