import { useState, useEffect } from "react";
import { useResources } from "./hooks/useResources";
import Dashboard from "./components/Dashboard";
import ResourceList from "./components/ResourceList";
import ResourceForm from "./components/ResourceForm";

const VIEWS = { DASHBOARD: "dashboard", RESOURCES: "resources" };

export default function App() {
  const [view, setView] = useState(VIEWS.DASHBOARD);
  const [openForm, setOpenForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const {
    items,
    summary,
    loading,
    error,
    fetchResources,
    addResource,
    editResource,
    markRemoved,
    deleteResource,
  } = useResources();

  useEffect(() => {
    fetchResources(view === VIEWS.RESOURCES ? { search, state: status } : {});
  }, [fetchResources, view, search, status]);

  const overdueItems = items.filter((i) => i.state === "overdue");

  const handleAdd = () => {
    setEditingId(null);
    setOpenForm(true);
  };

  const handleEdit = (_e, item) => {
    setEditingId(item._id);
    setOpenForm(true);
  };

  const handleSave = async (payload) => {
    if (editingId) {
      await editResource(editingId, payload);
    } else {
      await addResource(payload);
    }
    setOpenForm(false);
    setEditingId(null);
  };

  const navLabel = view === VIEWS.DASHBOARD ? "Resources" : "Dashboard";

  return (
    <div className="container">
      <div className="header">
        <div className="brand">CloudJanitor</div>
        <div className="nav">
          <button
            className={`btn ${view === VIEWS.DASHBOARD ? "btn-primary" : "btn-outline"}`}
            onClick={() => setView(VIEWS.DASHBOARD)}
          >
            Dashboard
          </button>
          <button
            className={`btn ${view === VIEWS.RESOURCES ? "btn-primary" : "btn-outline"}`}
            onClick={() => setView(VIEWS.RESOURCES)}
          >
            Resources
          </button>
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      {view === VIEWS.DASHBOARD ? (
        <Dashboard summary={summary} overdueItems={overdueItems} />
      ) : (
        <div className="card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
            <div className="section-title">All Resources</div>
            <button className="btn btn-primary" onClick={handleAdd} disabled={loading}>
              {loading ? "Loading..." : "Add Resource"}
            </button>
          </div>
          <div className="filters">
            <input
              aria-label="Search by name or owner"
              placeholder="Search by name or owner"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="overdue">Overdue</option>
              <option value="removed">Removed</option>
            </select>
            <button
              className="btn btn-outline"
              onClick={() => {
                setSearch("");
                setStatus("");
              }}
              disabled={!search && !status}
            >
              Clear filters
            </button>
          </div>
          <ResourceList
            items={items}
            onEdit={handleEdit}
            onRemove={markRemoved}
            onDelete={deleteResource}
          />
        </div>
      )}

      {openForm && <ResourceForm initial={editingId ? items.find((i) => i._id === editingId) : null} onSave={handleSave} onClose={() => setOpenForm(false)} />}
    </div>
  );
}
