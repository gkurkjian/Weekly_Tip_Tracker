import { formatWeekLabel } from "../lib/dates";
import styles from "./TipSheet.module.css";

export default function WeekNav({ monday, isCurrentWeek, onPrev, onNext, onToday }) {
  return (
    <nav className={styles.weekNav} aria-label="Week">
      <button type="button" className={styles.button} onClick={onPrev}>
        ‹ Prev
      </button>
      <div className={styles.weekLabel}>
        <span>{formatWeekLabel(monday)}</span>
        {isCurrentWeek ? (
          <span className={styles.thisWeekTag}>This week</span>
        ) : (
          <button type="button" className={styles.linkButton} onClick={onToday}>
            Go to this week
          </button>
        )}
      </div>
      <button type="button" className={styles.button} onClick={onNext}>
        Next ›
      </button>
    </nav>
  );
}
