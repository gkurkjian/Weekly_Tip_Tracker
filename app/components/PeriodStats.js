"use client";

import { useRef, useState } from "react";
import { fromKey, toKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { formatAverage, summarizeRange } from "../lib/weekSummary";
import shared from "./MyTipStats.module.css";
import styles from "./PeriodStats.module.css";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function monthRange(year, monthIndex) {
  const first = new Date(year, monthIndex, 1);
  const last = new Date(year, monthIndex + 1, 0);
  return [toKey(first), toKey(last)];
}

function daysText(days) {
  return days === 0 ? "No tips logged" : `${days} ${days === 1 ? "day" : "days"}`;
}

// Monthly and yearly totals and averages for one server's tips.
// No limit on how far back you can go; nothing after today.
export default function PeriodStats({ tips, todayKey }) {
  const today = fromKey(todayKey);
  const thisYear = today.getFullYear();
  const thisMonth = today.getMonth();

  const [monthOffset, setMonthOffset] = useState(0); // 0 = this month, -1 = last month...
  const [year, setYear] = useState(thisYear);
  const monthCardRef = useRef(null);

  // ----- Month -----
  const shown = new Date(thisYear, thisMonth + monthOffset, 1);
  const shownYear = shown.getFullYear();
  const shownMonth = shown.getMonth();
  const month = summarizeRange(tips, ...monthRange(shownYear, shownMonth));

  // ----- Year -----
  const lastMonthIndex = year === thisYear ? thisMonth : 11;
  const months = [];
  for (let m = lastMonthIndex; m >= 0; m--) {
    months.push({ index: m, ...summarizeRange(tips, ...monthRange(year, m)) });
  }
  const yearSum = summarizeRange(tips, `${year}-01-01`, `${year}-12-31`);
  const monthsWorked = months.filter((m) => m.days > 0).length;

  function showMonth(y, m) {
    setMonthOffset((y - thisYear) * 12 + (m - thisMonth));
    monthCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <section className={shared.card} ref={monthCardRef}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Month</p>
            <h2 className={styles.title}>
              {MONTH_NAMES[shownMonth]} {shownYear}
            </h2>
          </div>
          <nav className={styles.nav} aria-label="Change month">
            <button
              type="button"
              className={styles.navButton}
              onClick={() => setMonthOffset((o) => o - 1)}
              aria-label="Previous month"
            >
              ‹
            </button>
            <button
              type="button"
              className={styles.pillButton}
              onClick={() => setMonthOffset(0)}
              disabled={monthOffset === 0}
            >
              This month
            </button>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => setMonthOffset((o) => o + 1)}
              disabled={monthOffset === 0}
              aria-label="Next month"
            >
              ›
            </button>
          </nav>
        </header>
        <div className={styles.grid} key={`${shownYear}-${shownMonth}`}>
          <div className={`${styles.figure} ${styles.wide}`}>
            <span className={shared.statLabel}>Month total</span>
            <span className={styles.bigValue}>{formatMoney(month.total)}</span>
          </div>
          <div className={styles.figure}>
            <span className={shared.statLabel}>Days worked</span>
            <span className={shared.statValue}>{month.days}</span>
          </div>
          <div className={styles.figure}>
            <span className={shared.statLabel}>Avg per day</span>
            <span className={shared.statValue}>{formatAverage(month.total, month.days)}</span>
          </div>
        </div>
      </section>

      <section className={shared.card}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Year</p>
            <h2 className={styles.title}>
              {year}
              {year === thisYear && <span className={styles.soFar}> so far</span>}
            </h2>
          </div>
          <nav className={styles.nav} aria-label="Change year">
            <button
              type="button"
              className={styles.navButton}
              onClick={() => setYear((y) => y - 1)}
              aria-label="Previous year"
            >
              ‹
            </button>
            <button
              type="button"
              className={styles.pillButton}
              onClick={() => setYear(thisYear)}
              disabled={year === thisYear}
            >
              This year
            </button>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => setYear((y) => y + 1)}
              disabled={year === thisYear}
              aria-label="Next year"
            >
              ›
            </button>
          </nav>
        </header>

        <div className={`${styles.grid} ${styles.grid3}`} key={year}>
          <div className={`${styles.figure} ${styles.wide}`}>
            <span className={shared.statLabel}>Year total</span>
            <span className={styles.bigValue}>{formatMoney(yearSum.total)}</span>
          </div>
          <div className={styles.figure}>
            <span className={shared.statLabel}>Days worked</span>
            <span className={shared.statValue}>{yearSum.days}</span>
          </div>
          <div className={styles.figure}>
            <span className={shared.statLabel}>Avg per day</span>
            <span className={shared.statValue}>{formatAverage(yearSum.total, yearSum.days)}</span>
          </div>
          <div className={styles.figure}>
            <span className={shared.statLabel}>Avg per month worked</span>
            <span className={shared.statValue}>{formatAverage(yearSum.total, monthsWorked)}</span>
          </div>
        </div>

        <h3 className={styles.listTitle}>Month by month</h3>
        <ul className={shared.history}>
          {months.map((m) => (
            <li key={m.index}>
              <button
                type="button"
                className={shared.historyRow}
                onClick={() => showMonth(year, m.index)}
              >
                <span className={shared.historyWeek}>
                  {MONTH_NAMES[m.index]}
                  <span className={shared.historyMeta}>
                    {m.days === 0
                      ? daysText(0)
                      : `${daysText(m.days)} · ${formatAverage(m.total, m.days)} / day`}
                  </span>
                </span>
                <span className={shared.historyTotal}>{formatMoney(m.total)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={shared.historyFooter}>
          <span>{year === thisYear ? "Year to date" : `${year} total`}</span>
          <strong>{formatMoney(yearSum.total)}</strong>
        </div>
      </section>
    </>
  );
}
