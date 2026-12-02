// CHECKPOINT (30 minutes, on your own, no AI, no notes from friends).
// Goal: a CRUD test for /users with a schema check. Use UserSchema and ErrorSchema from src/schemas.ts.
// Run:  npm run test:checkpoint
//
// Write ONE test named "User CRUD with schema" that does, in this order:
//   1. POST "users" with a unique email  -> 201, UserSchema.parse(body), name and email equal what you sent
//   2. GET `users/${id}`                 -> 200, UserSchema.parse(body), same email
//   3. DELETE `users/${id}`              -> 204
//   4. GET `users/${id}` again           -> 404, ErrorSchema.parse(body), code "not_found"
// Then write TWO more tests:
//   5. "Invalid email is rejected"       -> POST with email "not-an-email" -> 422, ErrorSchema.parse(body), first error pointer "/email"
//   6. "Create without a token"          -> 401
// Rules: unique data (Date.now()), clean up (afterEach), token only from process.env, no ternary.
import { expect, test } from "@playwright/test";
import { ErrorSchema, UserSchema } from "../src/schemas";

const token = process.env.GOREST_TOKEN;
const headers = { Authorization: `Bearer ${token}` };

// TODO write the tests here
test("TODO checkpoint", async () => {
  throw new Error("TODO: write the checkpoint tests");
});
