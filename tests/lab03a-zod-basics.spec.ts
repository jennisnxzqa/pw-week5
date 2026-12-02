// Lab 3a (guided): meet Zod. Type along with the trainer.
// Run:  npm run test:lab3a      (no token needed)
import { expect, test } from "@playwright/test";
import { User, UserListSchema, UserSchema } from "../src/schemas";

test("A real response matches the schema", { tag: "@public" }, async ({ request }) => {
  // 1) GET "users?page[size]=2"
  // 2) const body = await response.json()
  // 3) const parsed = UserListSchema.parse(body)   (parse throws when the shape is wrong)
  // 4) expect(parsed.data).toHaveLength(2)
  throw new Error("TODO Lab 3a step 1");
});

test("safeParse tells you what is wrong", async () => {
  const bad = { id: "abc", name: 5 };
  // 1) const result = UserSchema.safeParse(bad)
  // 2) expect(result.success).toBe(false)
  // 3) if it failed, take the field names: result.error.issues.map((issue) => issue.path[0])
  //    expect they contain "id", "name" and "email"
  throw new Error("TODO Lab 3a step 2");
});

test("z.infer gives a type for free", { tag: "@public" }, async ({ request }) => {
  // 1) GET "users?page[size]=1" and parse the first item with UserSchema: const user: User = UserSchema.parse(body.data[0])
  // 2) expect(user.status).toMatch(/active|inactive/)
  throw new Error("TODO Lab 3a step 3");
});

test("A changed API is caught", { tag: "@public" }, async ({ request }) => {
  // Real world: the backend renames "email" to "mail" and nobody tells the testers.
  // 1) GET "users?page[size]=1", take body.data[0]
  // 2) make a copy WITHOUT email:  const { email, ...withoutEmail } = user
  // 3) safeParse(withoutEmail).success must be false, and the first issue path must be "email"
  throw new Error("TODO Lab 3a step 4");
});
