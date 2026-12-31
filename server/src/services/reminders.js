import cron from "node-cron";
import nodemailer from "nodemailer";
import Resource from "../models/Resource.js";
import { computeWaste } from "./calculations.js";

const REQUIRED_SMTP_VARS = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"];

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function hasSmtpConfig(env = process.env) {
  return REQUIRED_SMTP_VARS.every((key) => Boolean(String(env[key] ?? "").trim()));
}

export function createTransporter(env = process.env) {
  const port = Number(env.SMTP_PORT);
  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
}

function isSameCalendarDay(a, b) {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

function daysOverdueAt(expiresOn, now) {
  const expiry = startOfDay(expiresOn);
  const today = startOfDay(now);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.max(0, Math.round((today - expiry) / msPerDay));
}

export function shouldRemindResource(resource, now = new Date()) {
  if (!resource || resource.removedAt) return false;
  if (!resource.ownerEmail || !String(resource.ownerEmail).trim()) return false;
  if (resource.lastReminderAt && isSameCalendarDay(resource.lastReminderAt, now)) {
    return false;
  }

  const today = startOfDay(now);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const expiry = startOfDay(resource.expiresOn);
  const isOverdue = expiry.getTime() < today.getTime();
  const expiresTomorrow = expiry.getTime() === tomorrow.getTime();

  return isOverdue || expiresTomorrow;
}

export function buildReminderEmail(resource, now = new Date()) {
  const daysOverdue = daysOverdueAt(resource.expiresOn, now);
  const waste = computeWaste(daysOverdue, resource.dailyCost);
  const expiryStr = new Date(resource.expiresOn).toISOString().slice(0, 10);
  const statusLabel = daysOverdue > 0 ? `Overdue by ${daysOverdue} day(s)` : "Expires tomorrow";

  const subject = `[CloudJanitor] Reminder: ${resource.name} (${statusLabel})`;
  const text = [
    `Hello ${resource.owner},`,
    "",
    `This is a reminder for your temporary cloud resource:`,
    `- Name: ${resource.name}`,
    `- Type: ${resource.type}`,
    `- Expiry Date: ${expiryStr}`,
    `- Days Overdue: ${daysOverdue}`,
    `- Daily Cost: INR ${resource.dailyCost}`,
    `- Estimated Waste: INR ${waste}`,
    "",
    `Please remove or extend this resource in CloudJanitor if it is no longer needed.`,
  ].join("\n");

  return { subject, text };
}

export async function runReminders({ transporter, env = process.env, now = new Date() } = {}) {
  let activeTransporter = transporter;
  if (!activeTransporter) {
    if (!hasSmtpConfig(env)) {
      console.warn("SMTP settings missing; skipping email reminders.");
      return { skipped: true, sent: 0, failed: 0, total: 0 };
    }
    activeTransporter = createTransporter(env);
  }

  const from = env.MAIL_FROM || "cloudjanitor@example.com";
  const resources = await Resource.find({
    removedAt: null,
    ownerEmail: { $exists: true, $ne: "" },
  });

  const candidates = resources.filter((doc) => shouldRemindResource(doc, now));
  let sent = 0;
  let failed = 0;

  for (const resource of candidates) {
    const { subject, text } = buildReminderEmail(resource, now);
    try {
      await activeTransporter.sendMail({
        from,
        to: resource.ownerEmail,
        subject,
        text,
      });
      await Resource.findByIdAndUpdate(resource._id, { lastReminderAt: now });
      sent += 1;
    } catch (err) {
      failed += 1;
      console.error(`Failed to send reminder for ${resource.name} (${resource._id}):`, err.message);
    }
  }

  return { skipped: false, sent, failed, total: candidates.length };
}

export function startReminderSchedule({ env = process.env } = {}) {
  if (!hasSmtpConfig(env)) {
    console.warn("SMTP settings missing; running app without email reminders.");
    return null;
  }

  return cron.schedule(
    "0 9 * * *",
    () => {
      runReminders({ env }).catch((err) => {
        console.error("Scheduled reminder job failed:", err);
      });
    },
    { timezone: "Asia/Kolkata" }
  );
}
