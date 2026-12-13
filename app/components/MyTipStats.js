// Week stats + "Last 4 weeks" for one server. Shown on your stats page (/me),
// not on the manager's entry screen.
//
// Usage:
//   <MyTipStats tips={getServerTips(allTips, serverId)} monday={monday}
//               onSelectWeek={(weeksBack) => setWeekOffset((o) => o - weeksBack)} />

import { addWeeks, formatWeekLabel, toKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { formatAverage, summarizeWeek } from "../lib/weekSummary";
import styles from "./MyTipStats.module.css";

export default function MyTipStats({ tips, monday, onSelectWeek }) {
  const week = summarizeWeek(tips, monday);

  // The 4 weeks before the week being viewed, most recent first.
  const pastWeeks = [1, 2, 3, 4].map((n) => {
    const weekMonday = addWeeks(monday, -n);
    return { n, monday: weekMonday, ...summarizeWeek(tips, weekMonday) };
  });
  const pastTotal = pastWeeks.reduce((sum, w) => sum + w.total, 0);
  const pastDays = pastWeeks.reduce((sum, w) => sum + w.days, 0);

  return (
    <>
      <section className={styles.stats} aria-label="This week at a glance">
        <div className={styles.stat}>
          <span className={styles.statLabel}>Days worked</span>
          <span className={styles.statValue}>{week.days}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>Avg per day</span>
          <span className={styles.statValue}>{formatAverage(week.total, week.days)}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statLabel}>4-week avg / day</span>
          <span className={styles.statValue}>{formatAverage(pastTotal, pastDays)}</span>
        </div>
      </section>

      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>Last 4 weeks</h2>
        <ul className={styles.history}>
          {pastWeeks.map((w) => (
            <li key={toKey(w.monday)}>
              <button
                type="button"
                className={styles.historyRow}
                onClick={() => onSelectWeek?.(w.n)}
              >
                <span className={styles.historyWeek}>
                  {formatWeekLabel(w.monday)}
                  <span className={styles.historyMeta}>
                    {w.days === 0
                      ? "No tips logged"
                      : `${w.days} ${w.days === 1 ? "day" : "days"} · ${formatAverage(w.total, w.days)} / day`}
                  </span>
                </span>
                <span className={styles.historyTotal}>{formatMoney(w.total)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.historyFooter}>
          <span>4-week total</span>
          <strong>{formatMoney(pastTotal)}</strong>
        </div>
      </section>
    </>
  );
}
