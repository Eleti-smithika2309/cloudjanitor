import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createServer } from "http";
import { app } from "../index.js";
import Resource from "../models/Resource.js";

let mongod;
let server;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri, { autoIndex: true });
  const httpServer = createServer(app);
  await new Promise((resolve) => httpServer.listen(0, resolve));
  server = httpServer;
}, 60000);

afterAll(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await Resource.deleteMany({});
});

const baseUrl = (path) => `http://localhost:${server.address().port}${path}`;

const post = async (path, body) => {
  const res = await fetch(baseUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

const put = async (path, body) => {
  const res = await fetch(baseUrl(path), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

const del = async (path) => {
  const res = await fetch(baseUrl(path), { method: "DELETE" });
  return { status: res.status, body: await res.json() };
};

const patch = async (path) => {
  const res = await fetch(baseUrl(path), { method: "PATCH" });
  return { status: res.status, body: await res.json() };
};

const get = async (path) => {
  const res = await fetch(baseUrl(path));
  return { status: res.status, body: await res.json() };
};

const now = new Date();
const past = new Date(Date.now() - 86400000 * 10).toISOString(); // 10 days ago
const future = new Date(Date.now() + 86400000 * 10).toISOString(); // 10 days from now

const resourcePayload = (overrides = {}) => ({
  name: "Web Server 01",
  owner: "Alice",
  ownerEmail: "alice@example.com",
  type: "Server",
  dailyCost: 100,
  expiresOn: past,
  ...overrides,
});

describe("API workflows", () => {
  it("POST creates a resource and returns it", async () => {
    const { status, body } = await post("/api/resources", resourcePayload());
    expect(status).toBe(201);
    expect(body._id).toBeDefined();
    expect(body.name).toBe("Web Server 01");
    expect(body.owner).toBe("Alice");
    expect(body.removedAt).toBeNull();

    const saved = await Resource.findById(body._id);
    expect(saved).not.toBeNull();
    expect(saved.dailyCost).toBe(100);
  });

  it("POST validates required fields", async () => {
    const { status, body } = await post("/api/resources", {});
    expect(status).toBe(400);
    expect(body.fields).toBeDefined();
    expect(body.fields.name).toBeDefined();
  });

  it("GET returns items and summary", async () => {
    await post("/api/resources", resourcePayload());
    await post("/api/resources", {
      ...resourcePayload(),
      name: "DB 01",
      owner: "Bob",
      type: "Database",
      dailyCost: 50,
      expiresOn: future,
    });

    const { status, body } = await get("/api/resources");
    expect(status).toBe(200);
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.items.length).toBe(2);
    expect(body.summary.total).toBe(2);
    expect(body.summary.active).toBe(1);
    expect(body.summary.overdue).toBe(1);
  });

  it("GET filters by state", async () => {
    await post("/api/resources", resourcePayload());
    await post("/api/resources", {
      ...resourcePayload(),
      name: "Active DB",
      expiresOn: future,
    });

    const overdue = await get("/api/resources?state=overdue");
    expect(overdue.body.items.length).toBe(1);
    expect(overdue.body.items[0].name).toBe("Web Server 01");

    const active = await get("/api/resources?state=active");
    expect(active.body.items.length).toBe(1);
    expect(active.body.items[0].name).toBe("Active DB");
  });

  it("GET searches by name or owner", async () => {
    await post("/api/resources", resourcePayload());
    await post("/api/resources", {
      ...resourcePayload(),
      name: "DB 01",
      owner: "Bob",
    });

    const byName = await get("/api/resources?search=Web");
    expect(byName.body.items.length).toBe(1);

    const byOwner = await get("/api/resources?search=Bob");
    expect(byOwner.body.items.length).toBe(1);

    const none = await get("/api/resources?search=zzz");
    expect(none.body.items.length).toBe(0);
  });

  it("PUT updates a resource", async () => {
    const created = await post("/api/resources", resourcePayload());
    const id = created.body._id;

    const { status, body } = await put(`/api/resources/${id}`, {
      ...resourcePayload(),
      name: "Updated Server",
      dailyCost: 250,
    });
    expect(status).toBe(200);
    expect(body.name).toBe("Updated Server");
    expect(body.dailyCost).toBe(250);

    const saved = await Resource.findById(id);
    expect(saved.name).toBe("Updated Server");
  });

  it("PUT returns 404 for missing resource", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const { status } = await put(`/api/resources/${fakeId}`, resourcePayload());
    expect(status).toBe(404);
  });

  it("PUT returns 400 for invalid id", async () => {
    const { status } = await put("/api/resources/not-an-id", resourcePayload());
    expect(status).toBe(400);
  });

  it("PATCH /:id/remove marks removedAt", async () => {
    const created = await post("/api/resources", resourcePayload());
    const id = created.body._id;

    const { status, body } = await patch(`/api/resources/${id}/remove`);
    expect(status).toBe(200);
    expect(body.removedAt).not.toBeNull();

    const saved = await Resource.findById(id);
    expect(saved.removedAt).not.toBeNull();
    expect(saved.state).toBe("removed");
  });

  it("PATCH /:id/remove excludes from summary", async () => {
    await post("/api/resources", resourcePayload());
    await post("/api/resources", { ...resourcePayload(), name: "Keep" });

    const created = await post("/api/resources", resourcePayload());
    await patch(`/api/resources/${created.body._id}/remove`);

    const { body } = await get("/api/resources");
    expect(body.summary.total).toBe(2);
    expect(body.items.filter((i) => i.removedAt).length).toBe(1);
  });

  it("DELETE removes the record entirely", async () => {
    const created = await post("/api/resources", resourcePayload());
    const id = created.body._id;

    const { status } = await del(`/api/resources/${id}`);
    expect(status).toBe(200);

    const saved = await Resource.findById(id);
    expect(saved).toBeNull();
  });

  it("summary totals waste and ignores search and filter", async () => {
    await post("/api/resources", resourcePayload());
    const { body } = await get("/api/resources?search=zzz&state=active");
    expect(body.items.length).toBe(0);
    expect(body.summary.waste).toBe(1000);
  });

  it("search treats special characters as plain text", async () => {
    const { status } = await get("/api/resources?search=(");
    expect(status).toBe(200);
  });

  it("an item expiring today is active", async () => {
    await post("/api/resources", resourcePayload({ expiresOn: new Date().toISOString() }));
    const { body } = await get("/api/resources?state=active");
    expect(body.items.length).toBe(1);
  });

  it("rejects an empty daily cost", async () => {
    const { status } = await post("/api/resources", resourcePayload({ dailyCost: "" }));
    expect(status).toBe(400);
  });

  it("DELETE returns 404 for missing resource", async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const { status } = await del(`/api/resources/${fakeId}`);
    expect(status).toBe(404);
  });

  it("POST rejects missing or invalid ownerEmail", async () => {
    const missing = await post("/api/resources", resourcePayload({ ownerEmail: "" }));
    expect(missing.status).toBe(400);
    expect(missing.body.fields.ownerEmail).toBeDefined();

    const invalid = await post("/api/resources", resourcePayload({ ownerEmail: "bad-email" }));
    expect(invalid.status).toBe(400);
    expect(invalid.body.fields.ownerEmail).toBeDefined();
  });

  it("existing records without ownerEmail still load and can be edited", async () => {
    const legacy = await Resource.create({
      name: "Legacy VM",
      owner: "LegacyOwner",
      type: "Server",
      dailyCost: 50,
      expiresOn: future,
    });

    const list = await get("/api/resources");
    expect(list.status).toBe(200);
    expect(list.body.items.some((i) => i._id === legacy._id.toString())).toBe(true);

    const updated = await put(`/api/resources/${legacy._id}`, {
      name: "Legacy VM Updated",
      owner: "LegacyOwner",
      type: "Server",
      dailyCost: 75,
      expiresOn: future,
    });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe("Legacy VM Updated");
    expect(updated.body.dailyCost).toBe(75);
  });

  it("client cannot set lastReminderAt directly", async () => {
    const created = await post(
      "/api/resources",
      resourcePayload({ lastReminderAt: new Date().toISOString() })
    );
    expect(created.status).toBe(201);
    expect(created.body.lastReminderAt).toBeNull();
  });
});
