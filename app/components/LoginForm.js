"use client";

import { useActionState, useState } from "react";
import { login } from "../lib/authActions";
import styles from "./LoginForm.module.css";

// Password screen. role: "manager" | "me".
export default function LoginForm({ role, eyebrow, title, hint }) {
  const [state, formAction, pending] = useActionState(login.bind(null, role), { error: "" });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className={styles.page}>
      <form action={formAction} className={styles.card}>
        <div className={styles.lockIcon} aria-hidden="true">
          🔒
        </div>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.title}>{title}</h1>
        {hint && <p className={styles.hint}>{hint}</p>}

        <label htmlFor="password" className={styles.label}>
          Password
        </label>
        <div className={styles.passwordField}>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            className={`${styles.input} ${state.error ? styles.inputError : ""}`}
            autoComplete={role === "me" ? "off" : "current-password"}
            autoFocus
            required
            aria-invalid={Boolean(state.error)}
            aria-describedby={state.error ? "password-error" : undefined}
          />
          <button
            type="button"
            className={styles.showButton}
            onClick={() => setShowPassword((s) => !s)}
            aria-pressed={showPassword}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>

        <p id="password-error" className={styles.error} aria-live="polite">
          {state.error}
        </p>

        <button type="submit" className={styles.submit} disabled={pending}>
          {pending ? "Checking…" : "Unlock"}
        </button>
      </form>
    </div>
  );
}
