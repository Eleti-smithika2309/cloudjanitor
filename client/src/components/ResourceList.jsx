import { useState } from "react";
import { computeDaysOverdue, computeState, computeWaste, formatCurrency, formatDate } from "../utils/calculations.js";

const STATE_ORDER = { active: 0, overdue: 1, removed: 2 };

export default function ResourceList({ items, onEdit, onRemove, onDelete }) {
  const [deleteId, setDeleteId] = useState(null);
  const [removeId, setRemoveId] = useState(null);
  const [confirmMsg, setConfirmMsg] = useState("");

  const sorted = [...items].sort(
    (a, b) => STATE_ORDER[a.state] - STATE_ORDER[b.state] || b.daysOverdue - a.daysOverdue
  );

  const handleDelete = async (e, id) => {
    e.preventDefault();
    setDeleteId(id);
    setConfirmMsg("Are you sure you want to delete this record permanently?");
  };

  const handleRemove = async (e, id) => {
    e.preventDefault();
    setRemoveId(id);
    setConfirmMsg("Mark this resource as removed? It will be excluded from summaries.");
  };

  const confirm = async (kind) => {
    try {
      if (kind === "delete" && deleteId) {
        await onDelete(deleteId);
        setDeleteId(null);
      } else if (kind === "remove" && removeId) {
        await onRemove(removeId);
        setRemoveId(null);
      }
    } catch (err) {
      alert(err.message || "Action failed.");
    }
  };

  const cancel = (kind) => {
    if (kind === "delete") setDeleteId(null);
    if (kind === "remove") setRemoveId(null);
  };

  return (
    <>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Owner</th>
            <th>Type</th>
            <th>Daily Cost</th>
            <th>Expires On</th>
            <th>State</th>
            <th>Days Overdue</th>
            <th>Waste</th>
            <th style={{ textAlign: "center" }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {sorted.length === 0 ? (
            <tr>
              <td colSpan={9} className="empty">
                No resources found.
              </td>
            </tr>
          ) : (
            sorted.map((item) => (
              <tr key={item._id} className={item.state === "removed" ? "row-removed" : ""}>
                <td>{item.name}</td>
                <td>{item.owner}</td>
                <td>
                  <span className={`type-badge type-${item.type.toLowerCase()}`}>{item.type}</span>
                </td>
                <td>{formatCurrency(item.dailyCost)}</td>
                <td>{formatDate(item.expiresOn)}</td>
                <td>
                  <span className={`state-badge state-${item.state}`}>{item.state}</span>
                </td>
                <td>{item.daysOverdue}</td>
                <td className="waste-cell">{formatCurrency(item.waste)}</td>
                <td style={{ textAlign: "center" }} className="actions">
                  {!item.removedAt ? (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={(e) => onEdit(e, item)}
                      title="Edit"
                    >
                      Edit
                    </button>
                  ) : null}
                  {item.removedAt ? (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={(e) => handleDelete(e, item._id)}
                      title="Delete record"
                    >
                      Delete
                    </button>
                  ) : (
                    <>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={(e) => handleRemove(e, item._id)}
                        title="Mark removed"
                      >
                        Remove
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={(e) => handleDelete(e, item._id)}
                        title="Delete record"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {deleteId && (
        <div className="dialog">
          <div className="dialog-content">
            <div className="dialog-title">Confirm Delete</div>
            <p style={{ marginBottom: 1, color: "#6b7280" }}>{confirmMsg}</p>
            <div className="confirm-actions">
              <button className="btn btn-outline" onClick={() => cancel("delete")}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={() => confirm("delete")}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {removeId && (
        <div className="dialog">
          <div className="dialog-content">
            <div className="dialog-title">Confirm Remove</div>
            <p style={{ marginBottom: 1, color: "#6b7280" }}>{confirmMsg}</p>
            <div className="confirm-actions">
              <button className="btn btn-outline" onClick={() => cancel("remove")}>
                Cancel
              </button>
              <button className="btn btn-danger" onClick={() => confirm("remove")}>
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
