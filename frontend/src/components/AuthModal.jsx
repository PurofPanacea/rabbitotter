import React, { useState } from "react";
import { loginUser, signupUser } from "../services/api"; // Adjust import path to your api file

export default function SimpleAuth({ onLoginSuccess }) {
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({
    email: "",
    username: "",
    name: "",
    password: "",
  });
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      if (isSignup) {
        await signupUser(form);
      } else {
        await loginUser(form.email || form.username, form.password);
      }
      onLoginSuccess(); // Trigger a refresh of your app/feed state
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ padding: "20px", maxWidth: "400px", margin: "auto" }}>
      <h2>{isSignup ? "Sign Up" : "Log In"}</h2>
      {error && (
        <div style={{ color: "red", marginBottom: "10px" }}>{error}</div>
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
            />
            <input
              type="text"
              placeholder="Username"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />
          </>
        )}
        <input
          type="text"
          placeholder={isSignup ? "Email" : "Email or Username"}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
        />
        <button type="submit">{isSignup ? "Register" : "Sign In"}</button>
      </form>

      <button
        onClick={() => setIsSignup(!isSignup)}
        style={{
          background: "none",
          border: "none",
          color: "blue",
          cursor: "pointer",
          marginTop: "10px",
        }}
      >
        {isSignup
          ? "Already have an account? Log In"
          : "Need an account? Sign Up"}
      </button>
    </div>
  );
}
