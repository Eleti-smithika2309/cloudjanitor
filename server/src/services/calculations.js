const VALID_TYPES = ["Server", "Database", "Storage", "Other"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Calculate days overdue: days from expiresOn to today or removedAt, minimum 0.
 * Uses calendar-day difference so any time on the expiry day counts as day 0.
 */
export function computeDaysOverdue(expiresOn, removedAt = null) {
  const expiry = startOfDay(expiresOn);
  const endDate = startOfDay(removedAt || new Date());
  const msPerDay = 1000 * 60 * 60 * 24;
  const days = Math.round((endDate - expiry) / msPerDay);
  return Math.max(0, days);
}

/**
 * Determine resource state.
 * removed if removedAt is set, else overdue if daysOverdue > 0, else active.
 */
export function computeState(daysOverdue, removedAt) {
  if (removedAt) return "removed";
  if (daysOverdue > 0) return "overdue";
  return "active";
}

/**
 * Calculate estimated waste: daysOverdue * dailyCost.
 */
export function computeWaste(daysOverdue, dailyCost) {
  return Math.max(0, daysOverdue) * Math.max(0, dailyCost);
}

/**
 * Validate a resource payload. Returns { error } or { data } with normalized fields.
 * removedAt and lastReminderAt are intentionally not accepted from the client.
 */
export function validateResource(payload, options = false) {
  const isUpdate = typeof options === "boolean" ? options : Boolean(options?.isUpdate);
  const requireOwnerEmail =
    typeof options === "object" && options !== null && "requireOwnerEmail" in options
      ? Boolean(options.requireOwnerEmail)
      : !isUpdate;

  const errors = {};

  const name = String(payload.name ?? "").trim();
  const owner = String(payload.owner ?? "").trim();
  const ownerEmail = String(payload.ownerEmail ?? "").trim().toLowerCase();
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
    errors.dailyCost = "Daily cost must be a number 0 or more.";
  }

  if (!expiresOn || !expiresValid) {
    errors.expiresOn = "A valid expiry date is required.";
  }

  if (Object.keys(errors).length > 0) {
    return { error: errors };
  }

  return {
    data: {
      name,
      owner,
      ownerEmail,
      type,
      dailyCost,
      expiresOn,
    },
  };
}

export { VALID_TYPES, EMAIL_REGEX };
