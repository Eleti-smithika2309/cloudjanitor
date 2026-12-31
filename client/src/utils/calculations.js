export const VALID_TYPES = ["Server", "Database", "Storage", "Other"];
export const VALID_STATES = ["all", "active", "overdue", "removed"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function computeDaysOverdue(expiresOn, removedAt = null) {
  const expiry = startOfDay(expiresOn);
  const endDate = startOfDay(removedAt || new Date());
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.round((endDate - expiry) / msPerDay);
  return Math.max(0, days);
}

export function computeState(daysOverdue, removedAt) {
  if (removedAt) return "removed";
  if (daysOverdue > 0) return "overdue";
  return "active";
}

export function computeWaste(daysOverdue, dailyCost) {
  return Math.max(0, daysOverdue) * Math.max(0, dailyCost);
}

export function formatCurrency(inr) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(inr);
}

export function formatDate(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function validateResource(payload, { requireOwnerEmail = true } = {}) {
  const errors = {};

  const name = String(payload.name ?? "").trim();
  const owner = String(payload.owner ?? "").trim();
  const ownerEmail = String(payload.ownerEmail ?? "").trim();
  const type = payload.type;
  const dailyCost =
    String(payload.dailyCost ?? "").trim() === "" ? NaN : Number(payload.dailyCost);
  const expiresOn = payload.expiresOn;
  const expiryDate = new Date(expiresOn);
  const expiresValid = !Number.isNaN(expiryDate.getTime());

  if (!name) errors.name = "Name is required.";
  else if (name.length > 60) errors.name = "Name must be at most 60 characters.";

  if (!owner) errors.owner = "Owner is required.";
  else if (owner.length > 60) errors.owner = "Owner must be at most 60 characters.";

  if (!ownerEmail) {
    if (requireOwnerEmail) errors.ownerEmail = "Owner email is required.";
  } else if (!EMAIL_REGEX.test(ownerEmail)) {
    errors.ownerEmail = "A valid owner email is required.";
  }

  if (!VALID_TYPES.includes(type)) {
    errors.type = "Type must be Server, Database, Storage or Other.";
  }

  if (!Number.isFinite(dailyCost) || dailyCost < 0) {
    errors.dailyCost = "Daily cost must be 0 or more.";
  }

  if (!expiresOn || !expiresValid) {
    errors.expiresOn = "A valid expiry date is required.";
  }

  return { errors, valid: Object.keys(errors).length === 0 };
}
