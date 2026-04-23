import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import ActivityLogs from "../components/ActivityLogs";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const COLORS = { low: "#22c55e", medium: "#f59e0b", high: "#f97316", critical: "#ef4444" };

export default function Dashboard() {
  const { user, logout, API } = useAuth();
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (user?.role === "admin" || user?.role === "analyst") {
      API.get("/logs/stats")
        .then((r) => setStats(r.data))
        .catch(console.error);
    }
  }, [user, API]);

  const StatCard = ({ icon, label, value, color }) => (
    <div style={{ ...styles.statCard, borderTop: `3px solid ${color}` }}>
      <div style={styles.statIcon}>{icon}</div>
      <div style={styles.statValue}>{value ?? "—"}</div>
      <div style={styles.statLabel}>{label}</div>
    </div>
  );

  return (
    <div style={styles.page}>
      {/* Navbar */}
      <nav style={styles.nav}>
        <div style={styles.navBrand}>🛡️ SecureApp</div>
        <div style={styles.navRight}>
          <span style={styles.userBadge}>
            {user?.role?.toUpperCase()} | {user?.username}
          </span>
          <button onClick={logout} style={styles.logoutBtn}>Logout</button>
        </div>
      </nav>

      <div style={styles.content}>
        {/* Tabs */}
        <div style={styles.tabs}>
          {["overview", "logs"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                ...styles.tab,
                ...(activeTab === tab ? styles.tabActive : {}),
              }}
            >
              {tab === "overview" ? "📊 Overview" : "📋 Activity Logs"}
            </button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div>
            {/* Stat Cards */}
            {stats ? (
              <>
                <div style={styles.statsGrid}>
                  <StatCard icon="📁" label="Total Events" value={stats.summary.total} color="#3b82f6" />
                  <StatCard icon="🚨" label="Flagged Alerts" value={stats.summary.flagged} color="#ef4444" />
                  <StatCard icon="🔐" label="Failed Logins" value={stats.summary.authFailures} color="#f97316" />
                  <StatCard icon="💉" label="Injection Attempts" value={stats.summary.injectionAttempts} color="#a855f7" />
                </div>

                {/* Recent Alerts */}
                {stats.recentAlerts?.length > 0 && (
                  <div style={styles.section}>
                    <h3 style={styles.sectionTitle}>🚨 Recent Security Alerts</h3>
                    {stats.recentAlerts.map((log, i) => (
                      <div key={i} style={styles.alertRow}>
                        <span style={{ ...styles.severityBadge, background: COLORS[log.severity] || "#64748b" }}>
                          {log.severity}
                        </span>
                        <span style={styles.alertEvent}>{log.eventType}</span>
                        <span style={styles.alertIp}>{log.ip}</span>
                        <span style={styles.alertTime}>{new Date(log.createdAt).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Charts */}
                <div style={styles.chartsGrid}>
                  <div style={styles.chartCard}>
                    <h3 style={styles.sectionTitle}>Event Types</h3>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={stats.byEventType.map(e => ({ name: e._id?.replace("auth_", "").replace("_", " "), count: e.count }))}>
                        <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 10 }} />
                        <YAxis tick={{ fill: "#64748b", fontSize: 10 }} />
                        <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155", color: "#f1f5f9" }} />
                        <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div style={styles.chartCard}>
                    <h3 style={styles.sectionTitle}>Severity Distribution</h3>
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie
                          data={stats.bySeverity.map(s => ({ name: s._id, value: s.count }))}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {stats.bySeverity.map((s, i) => (
                            <Cell key={i} fill={COLORS[s._id] || "#64748b"} />
                          ))}
                        </Pie>
                        <Legend />
                        <Tooltip contentStyle={{ background: "#1e293b", border: "1px solid #334155" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            ) : (
              <div style={styles.noAccess}>
                {user?.role === "user"
                  ? "⚠️ Analyst or Admin role required to view SOC dashboard. Contact your administrator."
                  : "Loading dashboard data..."}
              </div>
            )}
          </div>
        )}

        {activeTab === "logs" && <ActivityLogs API={API} user={user} />}
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: "100vh", background: "#0f172a", color: "#f1f5f9" },
  nav: {
    background: "#1e293b",
    borderBottom: "1px solid #334155",
    padding: "14px 24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  navBrand: { fontSize: "20px", fontWeight: "700", color: "#f1f5f9" },
  navRight: { display: "flex", alignItems: "center", gap: "16px" },
  userBadge: {
    background: "#0f172a",
    border: "1px solid #334155",
    borderRadius: "20px",
    padding: "4px 12px",
    fontSize: "12px",
    color: "#94a3b8",
  },
  logoutBtn: {
    background: "#ef4444",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    padding: "6px 14px",
    cursor: "pointer",
    fontSize: "13px",
  },
  content: { padding: "24px", maxWidth: "1200px", margin: "0 auto" },
  tabs: { display: "flex", gap: "8px", marginBottom: "24px" },
  tab: {
    background: "#1e293b",
    color: "#64748b",
    border: "1px solid #334155",
    borderRadius: "8px",
    padding: "10px 20px",
    cursor: "pointer",
    fontSize: "14px",
  },
  tabActive: {
    background: "#3b82f6",
    color: "#fff",
    border: "1px solid #3b82f6",
  },
  statsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "24px" },
  statCard: {
    background: "#1e293b",
    borderRadius: "12px",
    padding: "20px",
    textAlign: "center",
    border: "1px solid #334155",
  },
  statIcon: { fontSize: "28px", marginBottom: "8px" },
  statValue: { fontSize: "32px", fontWeight: "700", color: "#f1f5f9" },
  statLabel: { fontSize: "12px", color: "#64748b", marginTop: "4px" },
  section: { background: "#1e293b", borderRadius: "12px", padding: "20px", marginBottom: "24px", border: "1px solid #334155" },
  sectionTitle: { color: "#94a3b8", fontSize: "14px", fontWeight: "600", marginBottom: "16px" },
  alertRow: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "8px 0",
    borderBottom: "1px solid #0f172a",
    flexWrap: "wrap",
  },
  severityBadge: { borderRadius: "4px", padding: "2px 8px", fontSize: "11px", fontWeight: "600", color: "#fff" },
  alertEvent: { color: "#cbd5e1", fontSize: "13px", flex: 1 },
  alertIp: { color: "#64748b", fontSize: "12px", fontFamily: "monospace" },
  alertTime: { color: "#475569", fontSize: "12px" },
  chartsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "16px" },
  chartCard: {
    background: "#1e293b",
    borderRadius: "12px",
    padding: "20px",
    border: "1px solid #334155",
  },
  noAccess: {
    background: "#1e293b",
    border: "1px solid #334155",
    borderRadius: "12px",
    padding: "40px",
    textAlign: "center",
    color: "#f59e0b",
    fontSize: "14px",
  },
};
