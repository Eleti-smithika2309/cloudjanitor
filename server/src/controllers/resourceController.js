import Resource from "../models/Resource.js";
import { validateResource } from "../services/calculations.js";

const VALID_STATES = ["active", "overdue", "removed"];

/**
 * GET /api/resources?state=&search=
 * Returns { items, summary }. Summary counts exclude removed items.
 */
export async function listResources(req, res) {
  try {
    const { state, search } = req.query;

    if (state && !VALID_STATES.includes(state)) {
      return res.status(400).json({ error: "Invalid state filter." });
    }

    const all = (await Resource.find().sort({ createdAt: -1 })).map((doc) => doc.toJSON());
    const open = all.filter((i) => i.state !== "removed");
    const overdue = open.filter((i) => i.state === "overdue");

    // Summary covers every resource, whatever the search or filter.
    const summary = {
      total: open.length,
      active: open.length - overdue.length,
      overdue: overdue.length,
      waste: overdue.reduce((sum, i) => sum + i.waste, 0),
    };

    const term = String(search || "").trim().toLowerCase();
    const items = all.filter(
      (i) =>
        (!state || i.state === state) &&
        (i.name.toLowerCase().includes(term) || i.owner.toLowerCase().includes(term))
    );

    return res.json({ items, summary });
  } catch (err) {
    return res.status(500).json({ error: "Database failure while listing resources." });
  }
}

/**
 * POST /api/resources
 */
export async function createResource(req, res) {
  try {
    const result = validateResource(req.body);
    if (result.error) {
      return res.status(400).json({ error: "Validation failed.", fields: result.error });
    }

    const resource = await Resource.create(result.data);
    return res.status(201).json(resource);
  } catch (err) {
    if (err.name === "ValidationError") {
      const fields = {};
      for (const [key, value] of Object.entries(err.errors)) {
        fields[key] = value.message;
      }
      return res.status(400).json({ error: "Validation failed.", fields });
    }
    return res.status(500).json({ error: "Database failure while creating resource." });
  }
}

/**
 * PUT /api/resources/:id
 */
export async function updateResource(req, res) {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: "Invalid resource id." });
    }

    const existing = await Resource.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "Resource not found." });
    }

    const result = validateResource(req.body, {
      isUpdate: true,
      requireOwnerEmail: Boolean(existing.ownerEmail),
    });
    if (result.error) {
      return res.status(400).json({ error: "Validation failed.", fields: result.error });
    }

    const resource = await Resource.findByIdAndUpdate(req.params.id, result.data, {
      new: true,
      runValidators: true,
    });

    return res.json(resource);
  } catch (err) {
    if (err.name === "ValidationError") {
      const fields = {};
      for (const [key, value] of Object.entries(err.errors)) {
        fields[key] = value.message;
      }
      return res.status(400).json({ error: "Validation failed.", fields });
    }
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid resource id." });
    }
    return res.status(500).json({ error: "Database failure while updating resource." });
  }
}

/**
 * PATCH /api/resources/:id/remove
 * Marks a resource as removed (sets removedAt = now). Client cannot set removedAt directly.
 */
export async function removeResource(req, res) {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: "Invalid resource id." });
    }

    const resource = await Resource.findByIdAndUpdate(
      req.params.id,
      { removedAt: new Date() },
      { new: true, runValidators: true }
    );

    if (!resource) {
      return res.status(404).json({ error: "Resource not found." });
    }

    return res.json(resource);
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid resource id." });
    }
    return res.status(500).json({ error: "Database failure while removing resource." });
  }
}

/**
 * DELETE /api/resources/:id
 * Deletes the record entirely.
 */
export async function deleteResource(req, res) {
  try {
    if (!req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ error: "Invalid resource id." });
    }

    const resource = await Resource.findByIdAndDelete(req.params.id);

    if (!resource) {
      return res.status(404).json({ error: "Resource not found." });
    }

    return res.json({ message: "Resource deleted." });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid resource id." });
    }
    return res.status(500).json({ error: "Database failure while deleting resource." });
  }
}
