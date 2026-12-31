const BASE = "/api";

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Request failed");
    err.status = res.status;
    err.fields = data.fields;
    err.data = data;
    throw err;
  }
  return data;
}

export const resourceApi = {
  async list(params = {}) {
    const qs = new URLSearchParams();
    if (params.state) qs.set("state", params.state);
    if (params.search) qs.set("search", params.search);
    const res = await fetch(`${BASE}/resources?${qs}`);
    return handleResponse(res);
  },

  async create(payload) {
    const res = await fetch(`${BASE}/resources`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async update(id, payload) {
    const res = await fetch(`${BASE}/resources/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async remove(id) {
    const res = await fetch(`${BASE}/resources/${id}/remove`, {
      method: "PATCH",
    });
    return handleResponse(res);
  },

  async delete(id) {
    const res = await fetch(`${BASE}/resources/${id}`, {
      method: "DELETE",
    });
    return handleResponse(res);
  },
};
