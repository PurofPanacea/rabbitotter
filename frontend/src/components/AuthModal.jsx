import React, { useState } from "react";
import { loginUser, signupUser } from "../services/api";

export default function AuthModal({ onLoginSuccess }) {
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({
    email: "",
    username: "",
    name: "",
    password: "",
  });
  const [error, setError] = useState(null);

  // Live password complexity rules
  const passwordCriteria = {
    length: form.password.length >= 8,
    uppercase: /[A-Z]/.test(form.password),
    lowercase: /[a-z]/.test(form.password),
    number: /\d/.test(form.password),
  };
  const isPasswordValid = Object.values(passwordCriteria).every(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      if (isSignup) {
        await signupUser(form);
      } else {
        await loginUser(form.email, form.password);
      }
      onLoginSuccess();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "400px", margin: "auto" }}>
      <h2>{isSignup ? "Sign Up" : "Log In"}</h2>
      {error && (
        <div style={{ color: "red", marginBottom: "10px", fontSize: "14px" }}>
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ display: "flex", flexDirection: "column", gap: "10px" }}
      >
        {isSignup && (
          <>
            <input
              type="text"
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              style={{
                padding: "8px",
                borderRadius: "4px",
                border: "1px solid #ccc",
              }}
            />
            <input
              type="text"
              placeholder="Username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
              style={{
                padding: "8px",
                borderRadius: "4px",
                border: "1px solid #ccc",
              }}
            />
          </>
        )}
        <input
          type="text"
          placeholder={isSignup ? "Email" : "Email or Username"}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
          style={{
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid #ccc",
          }}
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
          style={{
            padding: "8px",
            borderRadius: "4px",
            border: "1px solid #ccc",
          }}
        />

        {/* Live password requirements checklist during signup */}
        {isSignup && form.password.length > 0 && (
          <div
            style={{
              fontSize: "12px",
              background: "#f5f5f5",
              padding: "8px",
              borderRadius: "4px",
              color: "#333",
            }}
          >
            <div style={{ color: passwordCriteria.length ? "green" : "#888" }}>
              ✓ At least 8 characters
            </div>
            <div
              style={{ color: passwordCriteria.uppercase ? "green" : "#888" }}
            >
              ✓ At least 1 uppercase letter
            </div>
            <div
              style={{ color: passwordCriteria.lowercase ? "green" : "#888" }}
            >
              ✓ At least 1 lowercase letter
            </div>
            <div style={{ color: passwordCriteria.number ? "green" : "#888" }}>
              ✓ At least 1 number
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isSignup && !isPasswordValid}
          style={{
            padding: "10px",
            background: isSignup && !isPasswordValid ? "#ccc" : "#007bff",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: isSignup && !isPasswordValid ? "not-allowed" : "pointer",
          }}
        >
          {isSignup ? "Register" : "Sign In"}
        </button>
      </form>

      <button
        onClick={() => {
          setIsSignup(!isSignup);
          setError(null);
        }}
        style={{
          background: "none",
          border: "none",
          color: "blue",
          cursor: "pointer",
          marginTop: "10px",
          padding: 0,
        }}
      >
        {isSignup
          ? "Already have an account? Log In"
          : "Need an account? Sign Up"}
      </button>
    </div>
  );
}
