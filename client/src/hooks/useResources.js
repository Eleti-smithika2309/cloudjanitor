import { useState, useCallback, useRef } from "react";
import { resourceApi } from "../services/api.js";
import { computeDaysOverdue, computeState, computeWaste } from "../utils/calculations.js";

function enrich(item) {
  const daysOverdue = computeDaysOverdue(item.expiresOn, item.removedAt);
  return {
    ...item,
    daysOverdue,
    state: computeState(daysOverdue, item.removedAt),
    waste: computeWaste(daysOverdue, item.dailyCost),
  };
}

export function useResources() {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, overdue: 0, waste: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const lastParams = useRef({});
  const latestRequest = useRef(0);

  const fetchResources = useCallback(async (params = lastParams.current) => {
    lastParams.current = params;
    const request = ++latestRequest.current;
    setLoading(true);
    setError(null);
    try {
      const data = await resourceApi.list(params);
      if (request !== latestRequest.current) return; // a newer search replaced this one
      setItems(data.items.map(enrich));
      setSummary(data.summary);
    } catch (err) {
      if (request === latestRequest.current) setError(err.message || "Failed to load resources.");
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, []);

  // Reload after every change so the list and totals stay correct.
  const change = useCallback(
    async (action) => {
      await action();
      await fetchResources();
    },
    [fetchResources]
  );

  const addResource = useCallback((payload) => change(() => resourceApi.create(payload)), [change]);
  const editResource = useCallback((id, payload) => change(() => resourceApi.update(id, payload)), [change]);
  const markRemoved = useCallback((id) => change(() => resourceApi.remove(id)), [change]);
  const deleteResource = useCallback((id) => change(() => resourceApi.delete(id)), [change]);

  return {
    items,
    summary,
    loading,
    error,
    fetchResources,
    addResource,
    editResource,
    markRemoved,
    deleteResource,
  };
}
