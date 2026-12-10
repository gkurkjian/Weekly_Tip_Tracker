"use client";

import { useState, useSyncExternalStore } from "react";
import { addWeeks, fromKey, startOfWeek, toKey, weekDays } from "../lib/dates";
import { SERVERS, generateWeek } from "../lib/fakeData";
import WeekNav from "./WeekNav";
import ManagerTable from "./ManagerTable";
import ServerView from "./ServerView";
import styles from "./TipSheet.module.css";

// "Today" comes from the browser's clock, never the server's, so the week
// can't differ between the server render and the browser (time zones).
const subscribe = () => () => {};
const getTodayKey = () => toKey(new Date());
const getServerTodayKey = () => null;

export default function TipSheet() {
  const todayKey = useSyncExternalStore(subscribe, getTodayKey, getServerTodayKey);

  const [weekOffset, setWeekOffset] = useState(0); // 0 = this week, -1 = last week...
  const [view, setView] = useState("manager"); // "manager" | "server"
  const [serverId, setServerId] = useState(SERVERS[0].id); // stand-in for login

  // Edited weeks only: { "2026-12-07": { s1: ["", "142.50", ...], ... } }.
  // Weeks not edited yet fall back to generated fake data.
  const [tips, setTips] = useState({});

  if (!todayKey) {
    return <p className={styles.loading}>Loading…</p>;
  }

  const currentMonday = startOfWeek(fromKey(todayKey));
  const monday = addWeeks(currentMonday, weekOffset);
  const weekKey = toKey(monday);
  const days = weekDays(monday);

  const getWeek = (key) => tips[key] ?? generateWeek(key, todayKey);

  function updateTip(id, dayIndex, value) {
    setTips((prev) => {
      const week = prev[weekKey] ?? generateWeek(weekKey, todayKey);
      const row = [...week[id]];
      row[dayIndex] = value;
      return { ...prev, [weekKey]: { ...week, [id]: row } };
    });
  }

  const server = SERVERS.find((s) => s.id === serverId);

  return (
    <div className={styles.sheet}>
      <header className={styles.header}>
        <h1 className={styles.title}>Weekly Tips</h1>
        <div className={styles.viewToggle} role="group" aria-label="View">
          <button
            type="button"
            className={styles.toggleButton}
            aria-pressed={view === "manager"}
            onClick={() => setView("manager")}
          >
            Manager
          </button>
          <button
            type="button"
            className={styles.toggleButton}
            aria-pressed={view === "server"}
            onClick={() => setView("server")}
          >
            Server
          </button>
        </div>
      </header>

      {view === "server" && (
        <label className={styles.viewingAs}>
          Viewing as{" "}
          <select value={serverId} onChange={(e) => setServerId(e.target.value)}>
            {SERVERS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <span className={styles.note}>(placeholder until login)</span>
        </label>
      )}

      <WeekNav
        monday={monday}
        isCurrentWeek={weekOffset === 0}
        onPrev={() => setWeekOffset((w) => w - 1)}
        onNext={() => setWeekOffset((w) => w + 1)}
        onToday={() => setWeekOffset(0)}
      />

      {view === "manager" ? (
        <ManagerTable
          servers={SERVERS}
          days={days}
          week={getWeek(weekKey)}
          onChange={updateTip}
        />
      ) : (
        <ServerView server={server} monday={monday} days={days} getWeek={getWeek} />
      )}

      <p className={styles.note}>
        Sample data only. Edits are kept until you reload the page.
      </p>
    </div>
  );
}
