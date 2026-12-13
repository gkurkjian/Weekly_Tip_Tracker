"use client";

import { logout } from "../lib/authActions";
import styles from "./LockButton.module.css";

// Top bar with a label on the left and a Lock button on the right.
// role: "manager" | "me". confirmText: optional "are you sure?" message.
export default function LockButton({ role, label, confirmText }) {
  return (
    <form
      className={styles.bar}
      action={logout.bind(null, role)}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      <span className={styles.label}>{label}</span>
      <button type="submit" className={styles.button}>
        <span aria-hidden="true">🔒</span> Lock
      </button>
    </form>
  );
}
