// Practice server that behaves like the part of GoREST v3 we use in week 4.
// Not the real API: use it when the real one is down or you have no token.
// Run:  npm run mock     Use:  BASE_URL=http://localhost:4010/  GOREST_TOKEN=mock-token
const http = require("node:http");
const { randomUUID } = require("node:crypto");

const PORT = process.env.MOCK_PORT || 4010;
const TOKEN = process.env.MOCK_TOKEN || "mock-token";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const users = new Map();
const tasks = new Map();
function seedUser(name, email) {
  const id = randomUUID();
  const now = new Date().toISOString();
  users.set(id, { id, name, email, status: "active", read_only: true, created_at: now, updated_at: now });
}
seedUser("Shaurya Verma", "shaurya.verma@example.com");
seedUser("Mai Tran", "mai.tran@example.com");
seedUser("Chai Suwan", "chai.suwan@example.com");

function send(res, status, body, extra) {
  const headers = Object.assign({ "content-type": "application/json" }, extra || {});
  if (status >= 400) {
    headers["content-type"] = "application/problem+json";
  }
  res.writeHead(status, headers);
  if (body === undefined) {
    res.end();
    return;
  }
  res.end(JSON.stringify(body));
}

function problem(res, status, code, detail, errors) {
  const body = { title: detail, status, code, detail };
  if (errors) {
    body.errors = errors;
  }
  const extra = {};
  if (status === 401) {
    extra["www-authenticate"] = "Bearer";
  }
  send(res, status, body, extra);
}

function requireToken(req, res) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) {
    problem(res, 401, "unauthorized", "Authentication required.");
    return false;
  }
  if (auth.slice(7) !== TOKEN) {
    problem(res, 401, "unauthorized", "The token is unknown or revoked.");
    return false;
  }
  return true;
}

function readJson(req, res, callback) {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const type = req.headers["content-type"] || "";
    if (!type.toLowerCase().startsWith("application/json")) {
      problem(res, 415, "unsupported_media_type", "Send JSON.");
      return;
    }
    try {
      callback(JSON.parse(Buffer.concat(chunks).toString() || "{}"));
    } catch (error) {
      problem(res, 400, "invalid_json", "Malformed JSON.");
    }
  });
}

function checkName(value, field, errors, max) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > max) {
    errors.push({ pointer: "/" + field, code: "invalid", detail: field + " must be 1-" + max + " characters, not blank." });
  }
}

function validateUser(data) {
  const errors = [];
  checkName(data.name, "name", errors, 200);
  if (typeof data.email !== "string" || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email) || data.email.length > 254) {
    errors.push({ pointer: "/email", code: "invalid", detail: "email must be a valid email address." });
  }
  if (data.status !== undefined && !["active", "inactive"].includes(data.status)) {
    errors.push({ pointer: "/status", code: "invalid", detail: "status must be active or inactive." });
  }
  return errors;
}

function validateTask(data) {
  const errors = [];
  checkName(data.title, "title", errors, 200);
  if (data.status !== undefined && !["todo", "in_progress", "done"].includes(data.status)) {
    errors.push({ pointer: "/status", code: "invalid", detail: "status must be todo, in_progress or done." });
  }
  if (data.priority !== undefined && !["low", "medium", "high", "urgent"].includes(data.priority)) {
    errors.push({ pointer: "/priority", code: "invalid", detail: "priority must be low, medium, high or urgent." });
  }
  if (data.due_on !== undefined && data.due_on !== null && !/^\d{4}-\d{2}-\d{2}$/.test(String(data.due_on))) {
    errors.push({ pointer: "/due_on", code: "invalid", detail: "due_on must be YYYY-MM-DD." });
  }
  if (data.user_id !== undefined && data.user_id !== null && !UUID.test(String(data.user_id))) {
    errors.push({ pointer: "/user_id", code: "invalid", detail: "user_id must be a uuid." });
  }
  return errors;
}

function handleCollection(req, res, name, store, validate, build, url) {
  if (req.method === "GET") {
    const size = Number(url.searchParams.get("page[size]") || 20);
    const list = Array.from(store.values()).slice(0, size);
    send(res, 200, { data: list, meta: { has_more: store.size > size, next_cursor: null, total: null } });
    return;
  }
  if (req.method === "POST") {
    if (!requireToken(req, res)) {
      return;
    }
    readJson(req, res, (data) => {
      const errors = validate(data);
      if (errors.length > 0) {
        problem(res, 422, "validation_failed", "Validation failed.", errors);
        return;
      }
      if (name === "users") {
        for (const u of users.values()) {
          if (u.email === data.email) {
            problem(res, 409, "conflict", "A user with this email already exists.");
            return;
          }
        }
      }
      const item = build(data);
      store.set(item.id, item);
      send(res, 201, item, { location: "/" + name + "/" + item.id });
    });
    return;
  }
  problem(res, 405, "method_not_allowed", "Method not allowed.", undefined);
}

function handleItem(req, res, name, store, id) {
  if (!UUID.test(id)) {
    problem(res, 400, "invalid_parameter", "id must be a uuid.");
    return;
  }
  if (req.method === "GET") {
    if (!store.has(id)) {
      problem(res, 404, "not_found", "Not found.");
      return;
    }
    send(res, 200, store.get(id));
    return;
  }
  if (req.method === "DELETE") {
    if (!requireToken(req, res)) {
      return;
    }
    if (!store.has(id)) {
      problem(res, 404, "not_found", "Not found.");
      return;
    }
    store.delete(id);
    send(res, 204);
    return;
  }
  problem(res, 405, "method_not_allowed", "Method not allowed.");
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const parts = url.pathname.split("/").filter((p) => p.length > 0);
  if (parts[0] === "public" && parts[1] === "v3") {
    parts.splice(0, 2);
  }
  const now = () => new Date().toISOString();
  if (parts[0] === "my-data") {
    if (!requireToken(req, res)) {
      return;
    }
    send(res, 200, { resources: { users: { count: users.size, cap: 100 }, tasks: { count: tasks.size, cap: 100 } } });
    return;
  }
  if (parts[0] === "users" && parts.length === 1) {
    handleCollection(req, res, "users", users, validateUser, (d) => ({
      id: randomUUID(), name: d.name, email: d.email, status: d.status || "active",
      read_only: false, created_at: now(), updated_at: now(),
    }), url);
    return;
  }
  if (parts[0] === "users" && parts.length === 2) {
    handleItem(req, res, "users", users, parts[1]);
    return;
  }
  if (parts[0] === "tasks" && parts.length === 1) {
    handleCollection(req, res, "tasks", tasks, validateTask, (d) => ({
      id: randomUUID(), title: d.title, description: d.description || null,
      status: d.status || "todo", priority: d.priority || "medium",
      due_on: d.due_on || null, user_id: d.user_id || null,
      created_at: now(), updated_at: now(),
    }), url);
    return;
  }
  if (parts[0] === "tasks" && parts.length === 2) {
    handleItem(req, res, "tasks", tasks, parts[1]);
    return;
  }
  problem(res, 404, "not_found", "Unknown path.");
});

server.listen(PORT, () => {
  console.log("Practice server on http://localhost:" + PORT + "/  (token: " + TOKEN + ")");
});
