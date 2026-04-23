import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors([]);
    setLoading(true);
    try {
      await register(form.username, form.email, form.password);
      navigate("/dashboard");
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors.map((e) => e.msg));
      else setErrors([data?.error || "Registration failed."]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.shield}>🛡️</div>
          <h1 style={styles.title}>SecureApp</h1>
          <p style={styles.subtitle}>Create Analyst Account</p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {errors.length > 0 && (
            <div style={styles.error}>
              {errors.map((e, i) => <div key={i}>• {e}</div>)}
            </div>
          )}

          {[
            { name: "username", label: "Username", type: "text", placeholder: "analyst_01" },
            { name: "email", label: "Email", type: "email", placeholder: "analyst@soc.com" },
            { name: "password", label: "Password", type: "password", placeholder: "Min 8 chars, A-z, 0-9" },
          ].map(({ name, label, type, placeholder }) => (
            <div key={name} style={styles.field}>
              <label style={styles.label}>{label}</label>
              <input
                type={type}
                name={name}
                value={form[name]}
                onChange={handleChange}
                style={styles.input}
                placeholder={placeholder}
                required
              />
            </div>
          ))}

          <button type="submit" style={styles.button} disabled={loading}>
            {loading ? "Creating Account..." : "Register"}
          </button>

          <p style={styles.link}>
            Already have an account?{" "}
            <Link to="/login" style={styles.linkText}>Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    background: "#0f172a",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
  },
  card: {
    background: "#1e293b",
    borderRadius: "16px",
    padding: "40px",
    width: "100%",
    maxWidth: "420px",
    border: "1px solid #334155",
    boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
  },
  header: { textAlign: "center", marginBottom: "32px" },
  shield: { fontSize: "48px", marginBottom: "12px" },
  title: { color: "#f1f5f9", fontSize: "28px", fontWeight: "700" },
  subtitle: { color: "#64748b", fontSize: "14px", marginTop: "4px" },
  form: {},
  error: {
    background: "#450a0a",
    border: "1px solid #dc2626",
    color: "#fca5a5",
    padding: "12px",
    borderRadius: "8px",
    marginBottom: "16px",
    fontSize: "14px",
  },
  field: { marginBottom: "16px" },
  label: { display: "block", color: "#94a3b8", fontSize: "13px", marginBottom: "6px" },
  input: {
    width: "100%",
    background: "#0f172a",
    border: "1px solid #334155",
    borderRadius: "8px",
    padding: "10px 14px",
    color: "#f1f5f9",
    fontSize: "14px",
    outline: "none",
  },
  button: {
    width: "100%",
    background: "linear-gradient(135deg, #10b981, #3b82f6)",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    padding: "12px",
    fontSize: "16px",
    fontWeight: "600",
    cursor: "pointer",
    marginTop: "8px",
  },
  link: { color: "#64748b", textAlign: "center", marginTop: "16px", fontSize: "14px" },
  linkText: { color: "#3b82f6", textDecoration: "none" },
};
