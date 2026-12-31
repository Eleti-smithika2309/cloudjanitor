import { useState } from "react";
import { validateResource } from "../utils/calculations.js";

const TYPES = ["Server", "Database", "Storage", "Other"];

export default function ResourceForm({ initial, onSave, onClose }) {
  const requireOwnerEmail = !initial || Boolean(initial.ownerEmail);
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    owner: initial?.owner ?? "",
    ownerEmail: initial?.ownerEmail ?? "",
    type: initial?.type ?? "Server",
    dailyCost: initial?.dailyCost ?? "",
    expiresOn: initial?.expiresOn
      ? new Date(initial.expiresOn).toISOString().slice(0, 10)
      : "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setServerError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);

    const result = validateResource(form, { requireOwnerEmail });
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        owner: form.owner.trim(),
        ownerEmail: form.ownerEmail.trim(),
        type: form.type,
        dailyCost: Number(form.dailyCost),
        expiresOn: form.expiresOn,
      };
      await onSave(payload);
      onClose();
    } catch (err) {
      setServerError(
        err.fields
          ? Object.values(err.fields).join(" ")
          : err.message || "Failed to save resource."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dialog">
      <div className="dialog-content">
        <div className="dialog-title">{initial ? "Edit Resource" : "Add Resource"}</div>
        {serverError && (
          <div className="error" role="alert">
            {serverError}
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="field">
              <label>Name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                maxLength="60"
                placeholder="e.g. Web Server 01"
                required
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="field">
              <label>Owner</label>
              <input
                name="owner"
                value={form.owner}
                onChange={handleChange}
                maxLength="60"
                placeholder="e.g. Alice"
                required
              />
              {errors.owner && <span className="field-error">{errors.owner}</span>}
            </div>
            <div className="field">
              <label>Owner Email</label>
              <input
                name="ownerEmail"
                type="email"
                value={form.ownerEmail}
                onChange={handleChange}
                placeholder="e.g. alice@example.com"
                required={requireOwnerEmail}
              />
              {errors.ownerEmail && <span className="field-error">{errors.ownerEmail}</span>}
            </div>
            <div className="field">
              <label>Type</label>
              <select name="type" value={form.type} onChange={handleChange} required>
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {errors.type && <span className="field-error">{errors.type}</span>}
            </div>
            <div className="field">
              <label>Daily Cost (INR)</label>
              <input
                name="dailyCost"
                type="number"
                min="0"
                step="0.01"
                value={form.dailyCost}
                onChange={handleChange}
                placeholder="0"
                required
              />
              {errors.dailyCost && <span className="field-error">{errors.dailyCost}</span>}
            </div>
            <div className="field">
              <label>Expires On</label>
              <input
                name="expiresOn"
                type="date"
                value={form.expiresOn}
                onChange={handleChange}
                required
              />
              {errors.expiresOn && <span className="field-error">{errors.expiresOn}</span>}
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Saving..." : initial ? "Update" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
