import {
  computeDaysOverdue,
  computeState,
  computeWaste,
  validateResource,
  VALID_TYPES,
} from "../services/calculations.js";

describe("computeDaysOverdue", () => {
  it("returns 0 when expiresOn is today", () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(computeDaysOverdue(today)).toBe(0);
  });

  it("returns positive days when expired", () => {
    const past = new Date(Date.now() - 86400000 * 5).toISOString().slice(0, 10);
    expect(computeDaysOverdue(past)).toBe(5);
  });

  it("uses removedAt when provided", () => {
    const expiresOn = "2024-01-01";
    const removedAt = "2024-01-10";
    expect(computeDaysOverdue(expiresOn, removedAt)).toBe(9);
  });

  it("minimum is 0 even if removedAt is before expiry", () => {
    const expiresOn = "2024-01-10";
    const removedAt = "2024-01-01";
    expect(computeDaysOverdue(expiresOn, removedAt)).toBe(0);
  });

  it("counts one day when removed just after midnight the next day", () => {
    const expiresOn = new Date(2024, 0, 1, 23, 59);
    const removedAt = new Date(2024, 0, 2, 0, 1);
    expect(computeDaysOverdue(expiresOn, removedAt)).toBe(1);
  });
});

describe("computeState", () => {
  it("returns removed when removedAt is set", () => {
    expect(computeState(0, "2024-01-05")).toBe("removed");
    expect(computeState(10, "2024-01-05")).toBe("removed");
  });

  it("returns overdue when daysOverdue > 0", () => {
    expect(computeState(1, null)).toBe("overdue");
  });

  it("returns active when not overdue", () => {
    expect(computeState(0, null)).toBe("active");
  });
});

describe("computeWaste", () => {
  it("returns daysOverdue * dailyCost", () => {
    expect(computeWaste(5, 100)).toBe(500);
  });

  it("returns 0 for zero values", () => {
    expect(computeWaste(0, 100)).toBe(0);
    expect(computeWaste(5, 0)).toBe(0);
  });

  it("clamps negatives to 0", () => {
    expect(computeWaste(-1, 100)).toBe(0);
    expect(computeWaste(5, -10)).toBe(0);
  });
});

describe("validateResource", () => {
  const base = {
    name: "Web Server",
    owner: "Alice",
    ownerEmail: "alice@example.com",
    type: "Server",
    dailyCost: 100,
    expiresOn: "2025-12-31",
  };

  it("accepts a valid payload", () => {
    const result = validateResource(base);
    expect(result.error).toBeUndefined();
    expect(result.data).toBeDefined();
    expect(result.data.name).toBe("Web Server");
  });

  it("rejects missing name", () => {
    const result = validateResource({ ...base, name: "" });
    expect(result.error).toBeDefined();
    expect(result.error.name).toBe("Name is required.");
  });

  it("rejects name over 60 chars", () => {
    const result = validateResource({ ...base, name: "a".repeat(61) });
    expect(result.error).toBeDefined();
    expect(result.error.name).toBe("Name must be at most 60 characters.");
  });

  it("rejects missing owner", () => {
    const result = validateResource({ ...base, owner: "" });
    expect(result.error).toBeDefined();
    expect(result.error.owner).toBe("Owner is required.");
  });

  it("rejects invalid type", () => {
    const result = validateResource({ ...base, type: "Laptop" });
    expect(result.error).toBeDefined();
    expect(result.error.type).toBe("Type must be Server, Database, Storage or Other.");
  });

  VALID_TYPES.forEach((t) => {
    it(`accepts type ${t}`, () => {
      const result = validateResource({ ...base, type: t });
      expect(result.error).toBeUndefined();
    });
  });

  it("rejects negative dailyCost", () => {
    const result = validateResource({ ...base, dailyCost: -5 });
    expect(result.error).toBeDefined();
    expect(result.error.dailyCost).toBe("Daily cost must be a number 0 or more.");
  });

  it("accepts zero dailyCost", () => {
    const result = validateResource({ ...base, dailyCost: 0 });
    expect(result.error).toBeUndefined();
  });

  it("rejects invalid expiry date", () => {
    const result = validateResource({ ...base, expiresOn: "not-a-date" });
    expect(result.error).toBeDefined();
    expect(result.error.expiresOn).toBe("A valid expiry date is required.");
  });

  it("trims name and owner", () => {
    const result = validateResource({ ...base, name: "  Web Server  ", owner: "  Alice  " });
    expect(result.error).toBeUndefined();
    expect(result.data.name).toBe("Web Server");
    expect(result.data.owner).toBe("Alice");
  });

  it("rejects missing ownerEmail on create", () => {
    const result = validateResource({ ...base, ownerEmail: "" });
    expect(result.error).toBeDefined();
    expect(result.error.ownerEmail).toBe("Owner email is required.");
  });

  it("rejects invalid ownerEmail", () => {
    const result = validateResource({ ...base, ownerEmail: "not-an-email" });
    expect(result.error).toBeDefined();
    expect(result.error.ownerEmail).toBe("A valid owner email is required.");
  });

  it("allows empty ownerEmail when requireOwnerEmail is false", () => {
    const result = validateResource(
      { ...base, ownerEmail: "" },
      { isUpdate: true, requireOwnerEmail: false }
    );
    expect(result.error).toBeUndefined();
  });
});
