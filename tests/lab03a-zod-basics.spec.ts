// Lab 3a (guided): meet Zod. Type along with the trainer.
// Run:  npm run test:lab3a      (no token needed)
import { expect, test } from "@playwright/test";
import { User, UserListSchema, UserSchema } from "../src/schemas";

test("A real response matches the schema", { tag: "@public" }, async ({ request }) => {
  const response = await request.get("users?page[size]=2")
  expect(response.status()).toBe(200);
  // 2) const body = await response.json()
const body = await response.json()
const Parse = UserListSchema.parse(body);
  // 3) const parsed = UserListSchema.parse(body)   (parse throws when the shape is wrong)
  const parsed = UserListSchema.parse(body);
  console.log("parsed", parsed)
  // 4) expect(parsed.data).toHaveLength(2)
expect(parsed.data).toHaveLength(2);
});

test("safeParse tells you what is wrong", async () => {
  const bad = { id: "abc", name: 5 };
  // 1) const result = UserSchema.safeParse(bad)
  const result = UserSchema.safeParse(bad)
  // 2) expect(result.success).toBe(false)
  expect(result.success).toBe(false);
  console.log("Result", result.error?.issues)
  // 3) if it failed, take the field names: result.error.issues.map((issue) => issue.path[0])
  //    expect they contain "id", "name" and "email"
  if(!result.success){
    const fieldname = result.error.issues.map((issue) => issue.path[0]);
    expect(fieldname).toContain("id");
    expect(fieldname).toContain("name");
    expect(fieldname).toContain("email");
    expect(fieldname).toContain("status");
    expect(fieldname).toContain("read_only");
    expect(fieldname).toContain("created_at");
    expect(fieldname).toContain("updated_at");
  }
});

test("z.infer gives a type for free", { tag: "@public" }, async ({ request }) => {
  // 1) GET "users?page[size]=1" and parse the first item with UserSchema: const user: User = UserSchema.parse(body.data[0])
  const response = await request.get("users?page[size]=1");
  const body = await response.json()

  const user: User = UserSchema.parse(body.data[0])
  // 2) expect(user.status).toMatch(/active|inactive/)
expect(user.status).toMatch(/active|inactive/)
});

test.only("A changed API is caught", { tag: "@public" }, async ({ request }) => {
  // Real world: the backend renames "email" to "mail" and nobody tells the testers.
  // 1) GET "users?page[size]=1", take body.data[0]
    const response = await request.get("users?page[size]=1");
    const body = await response.json()

    const {email, ...withoutEmail} = body.data[0]
    expect(email).toBeDefined()
    console.log("Email", email)
    console.log("withoutEmail", withoutEmail)
  // 2) make a copy WITHOUT email:  const { email, ...withoutEmail } = user
    const result = UserSchema.safeParse(withoutEmail);
    expect(result.success).toBe(false);
  // 3) safeParse(withoutEmail).success must be false, and the first issue path must be "email"
  if(!result.success){
    expect(result.error.issues[0].path[0]).toBe("email");
  }
});
