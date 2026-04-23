import React, { useState, useEffect, useCallback } from "react";

const SEVERITY_COLORS = {
  low: "#22c55e",
  medium: "#f59e0b",
  high: "#f97316",
  critical: "#ef4444",
};

const EVENT_TYPES = [
  "all",
  "auth_login_success",
  "auth_login_failed",
  "auth_register",
  "auth_logout",
  "auth_token_invalid",
  "api_access",
  "unauthorized_access",
  "rate_limit_hit",
  "injection_attempt",
  "suspicious_activity",
];

const SEVERITIES = ["all", "low", "medium", "high", "critical"];

export default function ActivityLogs({ API, user }) {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    eventType: "all",
    severity: "all",
    flagged: false,
    page: 1,
  });

  const hasAccess = user?.role === "admin" || user?.role === "analyst";

  const fetchLogs = useCallback(async () => {
    if (!hasAccess) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: filters.page, limit: 15 });
      if (filters.eventType !== "all") params.set("eventType", filters.eventType);
      if (filters.severity !== "all") params.set("severity", filters.severity);
      if (filters.flagged) params.set("flagged", "true");

      const res = await API.get(`/logs?${params}`);
      setLogs(res.data.logs);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error("Failed to fetch logs:", err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, API, hasAccess]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const setFilter = (key, value) =>
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));

  if (!hasAccess) {
    return (
      <div style={styles.noAccess}>
        ⚠️ Analyst or Admin role required to view activity logs.
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* Filters */}
      <div style={styles.filters}>
        <div style={styles.filterGroup}>
          <label style={styles.filterLabel}>Event Type</label>
          <select
            value={filters.eventType}
            onChange={(e) => setFilter("eventType", e.target.value)}
            style={styles.select}
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "all" ? "All Events" : t.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        <div style={styles.filterGroup}>
          <label style={styles.filterLabel}>Severity</label>
          <select
            value={filters.severity}
            onChange={(e) => setFilter("severity", e.target.value)}
            style={styles.select}
          >
            {SEVERITIES.map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All Severities" : s.toUpperCase()}
              </option>
            ))}
          </select>
        </div>

        <div style={styles.filterGroup}>
          <label style={styles.filterLabel}>Show Only</label>
          <button
            onClick={() => setFilter("flagged", !filters.flagged)}
            style={{
              ...styles.flagBtn,
              background: filters.flagged ? "#ef4444" : "#1e293b",
              borderColor: filters.flagged ? "#ef4444" : "#334155",
            }}
          >
            🚨 Flagged Only
          </button>
        </div>

        <div style={styles.filterGroup}>
          <label style={styles.filterLabel}>Total Found</label>
          <div style={styles.totalCount}>{pagination.total} events</div>
        </div>
      </div>

      {/* Table */}
      <div style={styles.tableWrapper}>
        {loading ? (
          <div style={styles.loading}>Loading logs...</div>
        ) : logs.length === 0 ? (
          <div style={styles.empty}>No logs found for current filters.</div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                {["Timestamp", "Method", "Endpoint", "Status", "Event Type", "Severity", "IP", "User", "Flag"].map(
                  (h) => (
                    <th key={h} style={styles.th}>
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr
                  key={log._id}
                  style={{
                    ...styles.tr,
                    background: log.isFlagged ? "rgba(239,68,68,0.07)" : "transparent",
                  }}
                >
                  <td style={styles.td}>
                    <span style={styles.mono}>
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span
                      style={{
                        ...styles.methodBadge,
                        background: methodColor(log.method),
                      }}
                    >
                      {log.method}
                    </span>
                  </td>
                  <td style={{ ...styles.td, maxWidth: "180px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <span style={styles.mono} title={log.endpoint}>
                      {log.endpoint}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span
                      style={{
                        ...styles.statusBadge,
                        color: log.statusCode < 400 ? "#22c55e" : log.statusCode < 500 ? "#f59e0b" : "#ef4444",
                      }}
                    >
                      {log.statusCode}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.eventType}>
                      {log.eventType?.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span
                      style={{
                        ...styles.severityBadge,
                        background: SEVERITY_COLORS[log.severity] || "#64748b",
                      }}
                    >
                      {log.severity}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.mono}>{log.ip}</span>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.username}>{log.username}</span>
                  </td>
                  <td style={styles.td}>
                    {log.isFlagged ? (
                      <span title={log.details || "Flagged"}>🚨</span>
                    ) : (
                      <span style={{ color: "#334155" }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div style={styles.pagination}>
        <button
          style={styles.pageBtn}
          onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
          disabled={filters.page <= 1}
        >
          ← Prev
        </button>
        <span style={styles.pageInfo}>
          Page {filters.page} of {pagination.pages}
        </span>
        <button
          style={styles.pageBtn}
          onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
          disabled={filters.page >= pagination.pages}
        >
          Next →
        </button>
      </div>
    </div>
  );
}

function methodColor(method) {
  return { GET: "#22c55e22", POST: "#3b82f622", PUT: "#f59e0b22", DELETE: "#ef444422", PATCH: "#a855f722" }[method] || "#33415522";
}

const styles = {
  container: {},
  filters: {
    display: "flex",
    gap: "16px",
    marginBottom: "16px",
    flexWrap: "wrap",
    alignItems: "flex-end",
  },
  filterGroup: { display: "flex", flexDirection: "column", gap: "6px" },
  filterLabel: { color: "#64748b", fontSize: "11px", fontWeight: "600", textTransform: "uppercase" },
  select: {
    background: "#1e293b",
    border: "1px solid #334155",
    borderRadius: "6px",
    color: "#f1f5f9",
    padding: "8px 12px",
    fontSize: "13px",
    outline: "none",
    cursor: "pointer",
  },
  flagBtn: {
    border: "1px solid",
    borderRadius: "6px",
    color: "#fff",
    padding: "8px 14px",
    fontSize: "13px",
    cursor: "pointer",
  },
  totalCount: {
    background: "#1e293b",
    border: "1px solid #334155",
    borderRadius: "6px",
    padding: "8px 14px",
    color: "#94a3b8",
    fontSize: "13px",
  },
  tableWrapper: {
    background: "#1e293b",
    borderRadius: "12px",
    border: "1px solid #334155",
    overflow: "auto",
    marginBottom: "16px",
  },
  table: { width: "100%", borderCollapse: "collapse", fontSize: "12px" },
  th: {
    padding: "12px 14px",
    color: "#64748b",
    fontWeight: "600",
    textAlign: "left",
    borderBottom: "1px solid #334155",
    whiteSpace: "nowrap",
    textTransform: "uppercase",
    fontSize: "11px",
  },
  tr: { borderBottom: "1px solid #0f172a" },
  td: { padding: "10px 14px", color: "#cbd5e1", verticalAlign: "middle" },
  mono: { fontFamily: "monospace", fontSize: "11px", color: "#94a3b8" },
  methodBadge: {
    padding: "2px 8px",
    borderRadius: "4px",
    fontSize: "11px",
    fontWeight: "700",
    color: "#f1f5f9",
  },
  statusBadge: { fontWeight: "700", fontFamily: "monospace", fontSize: "13px" },
  eventType: { color: "#94a3b8", fontSize: "11px" },
  severityBadge: {
    padding: "2px 8px",
    borderRadius: "4px",
    fontSize: "10px",
    fontWeight: "700",
    color: "#fff",
    textTransform: "uppercase",
  },
  username: { color: "#3b82f6", fontSize: "12px" },
  loading: { padding: "40px", textAlign: "center", color: "#64748b" },
  empty: { padding: "40px", textAlign: "center", color: "#64748b" },
  pagination: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "16px",
  },
  pageBtn: {
    background: "#1e293b",
    border: "1px solid #334155",
    color: "#f1f5f9",
    borderRadius: "6px",
    padding: "8px 16px",
    cursor: "pointer",
    fontSize: "13px",
  },
  pageInfo: { color: "#64748b", fontSize: "13px" },
  noAccess: {
    background: "#1e293b",
    border: "1px solid #334155",
    borderRadius: "12px",
    padding: "40px",
    textAlign: "center",
    color: "#f59e0b",
  },
};
