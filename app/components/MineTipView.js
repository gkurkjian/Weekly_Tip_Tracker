"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import {
  DAY_NAMES,
  addWeeks,
  formatWeekLabel,
  fromKey,
  startOfWeek,
  toKey,
  weekDays,
} from "../lib/dates";
import { AMOUNT_PATTERN, formatMoney, parseAmount } from "../lib/money";
import { DEFAULT_SERVER_ID, useTips } from "../lib/myTipsStore";
import { summarizeWeek } from "../lib/weekSummary";
import styles from "./MineTipView.module.css";

// "Today" comes from the browser's clock so the week matches your time zone.
const noopSubscribe = () => () => {};
const getTodayKey = () => toKey(new Date());
const getServerTodayKey = () => null;

const monthDay = (date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric" });

// Shown in the small line under the card while a tip is being saved.
const SAVE_TEXT = { saving: "Saving…" };

// One server's week of tips, day by day.
// - role:         "manager" (/) or "me" (/me): whose password lets this page load the tips.
// - serverId:     whose tips to show/edit ("me" for now; later any server's id).
// - title:        small heading above the week, e.g. "Tip entry" or a server's name.
// - toolbar:      optional element shown above the card (e.g. the Lock button).
// - readOnly:     show amounts as text instead of inputs.
// - maxWeeksBack: how far "‹" can go back (manager: 4; you: no limit).
// - note:         small line under the card.
// - below:        optional ({ tips, monday, todayKey, goBackWeeks }) => extra content under the week.
export default function MineTipView({
  role,
  serverId = DEFAULT_SERVER_ID,
  title = "My tip log",
  toolbar,
  readOnly = false,
  maxWeeksBack = Infinity,
  note = "Saved online · Blank = day off",
  below,
}) {
  const todayKey = useSyncExternalStore(noopSubscribe, getTodayKey, getServerTodayKey);
  const { status, tips, message, saveStatus, setTip, saveNow, retry } = useTips(role);
  const [weekOffset, setWeekOffset] = useState(0); // 0 = this week, -1 = last week...
  const inputRefs = useRef([]);

  if (!todayKey || status !== "ready") {
    return (
      <div className={styles.page}>
        {toolbar}
        {status === "error" ? (
          <div className={`${styles.card} ${styles.loading}`} role="alert">
            <p>{message}</p>
            <button type="button" className={`${styles.todayButton} ${styles.retry}`} onClick={retry}>
              Try again
            </button>
          </div>
        ) : (
          <div className={`${styles.card} ${styles.loading}`}>Loading tips…</div>
        )}
      </div>
    );
  }

  const monday = addWeeks(startOfWeek(fromKey(todayKey)), weekOffset);
  const weekKey = toKey(monday);
  const days = weekDays(monday);
  const isCurrentWeek = weekOffset === 0;
  const isOldestWeek = weekOffset <= -maxWeeksBack;
  const week = summarizeWeek(tips, monday);

  // Jump back n weeks from the week being shown (respects maxWeeksBack).
  const goBackWeeks = (n) => setWeekOffset((w) => Math.max(w - n, -maxWeeksBack));

  function handleChange(dayKey, raw) {
    const value = raw.trim();
    if (AMOUNT_PATTERN.test(value)) setTip(dayKey, value);
  }

  // Tidy the amount when leaving the field: "12.5" -> "12.50", "." -> blank.
  // Then save straight away instead of waiting for the typing pause.
  function handleBlur(dayKey) {
    const value = tips[dayKey];
    if (value !== undefined) {
      const n = parseAmount(value);
      if (n === null) setTip(dayKey, "");
      else if (value !== n.toFixed(2)) setTip(dayKey, n.toFixed(2));
    }
    saveNow();
  }

  // Enter moves on to the next day you can fill in.
  function handleKeyDown(e, index) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const next = inputRefs.current.slice(index + 1).find((el) => el && !el.disabled);
    if (next) next.focus();
    else e.currentTarget.blur();
  }

  return (
    <div className={styles.page}>
      {toolbar}

      <section className={styles.card}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{title}</p>
            <h1 className={styles.title}>{formatWeekLabel(monday)}</h1>
          </div>
          <nav className={styles.weekNav} aria-label="Change week">
            <button
              type="button"
              className={styles.navButton}
              onClick={() => goBackWeeks(1)}
              disabled={isOldestWeek}
              aria-label="Previous week"
              title={isOldestWeek ? `Only the last ${maxWeeksBack} weeks can be changed here` : undefined}
            >
              ‹
            </button>
            <button
              type="button"
              className={styles.todayButton}
              onClick={() => setWeekOffset(0)}
              disabled={isCurrentWeek}
            >
              This week
            </button>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => setWeekOffset((w) => w + 1)}
              disabled={isCurrentWeek}
              aria-label="Next week"
            >
              ›
            </button>
          </nav>
        </header>

        <ul className={styles.days} key={weekKey}>
          {days.map((date, i) => {
            const dayKey = toKey(date);
            const isToday = dayKey === todayKey;
            const isFuture = dayKey > todayKey;
            const value = tips[dayKey] ?? "";
            const inputId = `tip-${serverId}-${dayKey}`;
            const rowClass = [styles.day, isToday && styles.today, isFuture && styles.future]
              .filter(Boolean)
              .join(" ");
            const dayLabel = (
              <>
                <span className={styles.dayName}>{DAY_NAMES[i]}</span>
                <span className={styles.dayDate}>{monthDay(date)}</span>
                {isToday && <span className={styles.todayBadge}>Today</span>}
              </>
            );

            if (readOnly) {
              const n = parseAmount(value);
              return (
                <li key={dayKey} className={rowClass}>
                  <span className={styles.dayLabel}>{dayLabel}</span>
                  <span className={n === null ? styles.amountEmpty : styles.amountText}>
                    {n === null ? (isFuture ? "—" : "off") : formatMoney(n)}
                  </span>
                </li>
              );
            }

            return (
              <li key={dayKey} className={rowClass}>
                <label htmlFor={inputId} className={styles.dayLabel}>
                  {dayLabel}
                </label>
                <div className={styles.amountField}>
                  <span className={styles.currency} aria-hidden="true">
                    $
                  </span>
                  <input
                    id={inputId}
                    ref={(el) => {
                      inputRefs.current[i] = el;
                    }}
                    className={`${styles.input} ${value ? styles.filled : ""}`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    enterKeyHint="next"
                    placeholder={isFuture ? "—" : "off"}
                    disabled={isFuture}
                    value={value}
                    onChange={(e) => handleChange(dayKey, e.target.value)}
                    onBlur={() => handleBlur(dayKey)}
                    onKeyDown={(e) => handleKeyDown(e, i)}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        <div className={styles.total}>
          <span>Week total</span>
          <strong>{formatMoney(week.total)}</strong>
        </div>
      </section>

      {below?.({ tips, monday, todayKey, goBackWeeks })}

      {!readOnly && saveStatus === "error" ? (
        <p className={`${styles.note} ${styles.noteAlert}`} role="alert">
          Not saved yet: {message}
        </p>
      ) : (
        (note || SAVE_TEXT[saveStatus]) && (
          <p className={styles.note} aria-live="polite">
            {(!readOnly && SAVE_TEXT[saveStatus]) || note}
          </p>
        )
      )}
    </div>
  );
}
