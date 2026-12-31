import { jest } from "@jest/globals";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import Resource from "../models/Resource.js";
import { runReminders, hasSmtpConfig, startReminderSchedule } from "../services/reminders.js";

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri(), { autoIndex: true });
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await Resource.deleteMany({});
});

function daysFrom(base, offsetDays) {
  const d = new Date(base);
  d.setDate(d.getDate() + offsetDays);
  return d;
}

describe("email reminders", () => {
  const now = new Date(2026, 5, 15, 9, 0, 0); // June 15, 2026 09:00

  it("emails owners of resources expiring tomorrow or overdue with full details", async () => {
    const tomorrowRes = await Resource.create({
      name: "Staging VM",
      owner: "Alice",
      ownerEmail: "alice@example.com",
      type: "Server",
      dailyCost: 200,
      expiresOn: daysFrom(now, 1),
    });

    const overdueRes = await Resource.create({
      name: "Analytics DB",
      owner: "Bob",
      ownerEmail: "bob@example.com",
      type: "Database",
      dailyCost: 500,
      expiresOn: daysFrom(now, -3),
    });

    // Expires in 5 days -> should NOT be reminded
    await Resource.create({
      name: "Future Storage",
      owner: "Cara",
      ownerEmail: "cara@example.com",
      type: "Storage",
      dailyCost: 100,
      expiresOn: daysFrom(now, 5),
    });

    const sendMail = jest.fn().mockResolvedValue({ messageId: "mock-1" });
    const result = await runReminders({
      transporter: { sendMail },
      env: { MAIL_FROM: "noreply@cloudjanitor.test" },
      now,
    });

    expect(result).toEqual({ skipped: false, sent: 2, failed: 0, total: 2 });
    expect(sendMail).toHaveBeenCalledTimes(2);

    const calls = sendMail.mock.calls.map((c) => c[0]);
    const aliceMail = calls.find((m) => m.to === "alice@example.com");
    const bobMail = calls.find((m) => m.to === "bob@example.com");

    expect(aliceMail.text).toContain("Staging VM");
    expect(aliceMail.text).toContain("Server");
    expect(aliceMail.text).toContain("200");
    expect(aliceMail.text).toContain("Days Overdue: 0");
    expect(aliceMail.text).toContain("Estimated Waste: INR 0");

    expect(bobMail.text).toContain("Analytics DB");
    expect(bobMail.text).toContain("Database");
    expect(bobMail.text).toContain("500");
    expect(bobMail.text).toContain("Days Overdue: 3");
    expect(bobMail.text).toContain("Estimated Waste: INR 1500");

    const updatedTomorrow = await Resource.findById(tomorrowRes._id);
    const updatedOverdue = await Resource.findById(overdueRes._id);
    expect(updatedTomorrow.lastReminderAt).not.toBeNull();
    expect(updatedOverdue.lastReminderAt).not.toBeNull();
  });

  it("skips removed resources and records without ownerEmail", async () => {
    await Resource.create({
      name: "Removed Overdue",
      owner: "Alice",
      ownerEmail: "alice@example.com",
      type: "Server",
      dailyCost: 100,
      expiresOn: daysFrom(now, -2),
      removedAt: daysFrom(now, -1),
    });

    await Resource.create({
      name: "Legacy No Email",
      owner: "Bob",
      type: "Other",
      dailyCost: 100,
      expiresOn: daysFrom(now, -2),
    });

    const sendMail = jest.fn().mockResolvedValue({ messageId: "mock-1" });
    const result = await runReminders({
      transporter: { sendMail },
      env: { MAIL_FROM: "noreply@cloudjanitor.test" },
      now,
    });

    expect(result).toEqual({ skipped: false, sent: 0, failed: 0, total: 0 });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("skips resources already reminded today", async () => {
    await Resource.create({
      name: "Already Reminded",
      owner: "Alice",
      ownerEmail: "alice@example.com",
      type: "Server",
      dailyCost: 100,
      expiresOn: daysFrom(now, -2),
      lastReminderAt: new Date(2026, 5, 15, 6, 30, 0),
    });

    const sendMail = jest.fn().mockResolvedValue({ messageId: "mock-1" });
    const result = await runReminders({
      transporter: { sendMail },
      env: { MAIL_FROM: "noreply@cloudjanitor.test" },
      now,
    });

    expect(result).toEqual({ skipped: false, sent: 0, failed: 0, total: 0 });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("continues sending if one email fails and does not update lastReminderAt for failed send", async () => {
    const errSpy = jest.spyOn(console, "error").mockImplementation(() => {});

    const failRes = await Resource.create({
      name: "Fail Resource",
      owner: "Alice",
      ownerEmail: "fail@example.com",
      type: "Server",
      dailyCost: 100,
      expiresOn: daysFrom(now, -2),
    });

    const okRes = await Resource.create({
      name: "OK Resource",
      owner: "Bob",
      ownerEmail: "ok@example.com",
      type: "Database",
      dailyCost: 300,
      expiresOn: daysFrom(now, 1),
    });

    const sendMail = jest.fn().mockImplementation(async (mail) => {
      if (mail.to === "fail@example.com") {
        throw new Error("SMTP connection error");
      }
      return { messageId: "ok-1" };
    });

    const result = await runReminders({
      transporter: { sendMail },
      env: { MAIL_FROM: "noreply@cloudjanitor.test" },
      now,
    });

    expect(result).toEqual({ skipped: false, sent: 1, failed: 1, total: 2 });
    expect(sendMail).toHaveBeenCalledTimes(2);

    const updatedFail = await Resource.findById(failRes._id);
    const updatedOk = await Resource.findById(okRes._id);
    expect(updatedFail.lastReminderAt).toBeNull();
    expect(updatedOk.lastReminderAt).not.toBeNull();

    errSpy.mockRestore();
  });

  it("logs a warning and skips reminders when SMTP settings are missing", async () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});

    expect(hasSmtpConfig({})).toBe(false);
    expect(startReminderSchedule({ env: {} })).toBeNull();

    const result = await runReminders({ env: {}, now });
    expect(result).toEqual({ skipped: true, sent: 0, failed: 0, total: 0 });
    expect(warnSpy).toHaveBeenCalled();

    warnSpy.mockRestore();
  });
});
