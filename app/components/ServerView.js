import { DAY_NAMES, addWeeks, formatWeekLabel, toKey } from "../lib/dates";
import { daysWorked, formatMoney, parseAmount, sumRow } from "../lib/money";
import styles from "./TipSheet.module.css";

function average(total, days) {
  return days > 0 ? formatMoney(total / days) : "—";
}

export default function ServerView({ server, monday, days, getWeek }) {
  const row = getWeek(toKey(monday))[server.id];

  // The 4 weeks before the selected week, most recent first.
  const pastWeeks = [1, 2, 3, 4].map((n) => {
    const weekMonday = addWeeks(monday, -n);
    const pastRow = getWeek(toKey(weekMonday))[server.id];
    return {
      monday: weekMonday,
      total: sumRow(pastRow),
      days: daysWorked(pastRow),
    };
  });

  const fourWeekTotal = pastWeeks.reduce((t, w) => t + w.total, 0);
  const fourWeekDays = pastWeeks.reduce((t, w) => t + w.days, 0);

  return (
    <>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.nameCol}>
                Server
              </th>
              {days.map((date, i) => (
                <th scope="col" key={i}>
                  {DAY_NAMES[i]}
                  <span className={styles.dayDate}>{date.getDate()}</span>
                </th>
              ))}
              <th scope="col" className={styles.sumCol}>
                Sum
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className={styles.nameCol}>
                {server.name}
              </th>
              {row.map((value, i) => {
                const n = parseAmount(value);
                return (
                  <td key={i} className={styles.valueCell}>
                    {n === null ? "" : n.toFixed(2)}
                  </td>
                );
              })}
              <td className={styles.sumCol}>{formatMoney(sumRow(row))}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <section className={styles.stats}>
        <div className={styles.statBox}>
          <span className={styles.statLabel}>This week, avg per day worked</span>
          <span className={styles.statValue}>{average(sumRow(row), daysWorked(row))}</span>
        </div>
        <div className={styles.statBox}>
          <span className={styles.statLabel}>Last 4 weeks, avg per day worked</span>
          <span className={styles.statValue}>{average(fourWeekTotal, fourWeekDays)}</span>
        </div>
      </section>

      <h2 className={styles.subheading}>Last 4 weeks</h2>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col" className={styles.nameCol}>
                Week
              </th>
              <th scope="col">Days worked</th>
              <th scope="col">Avg / day</th>
              <th scope="col" className={styles.sumCol}>
                Sum
              </th>
            </tr>
          </thead>
          <tbody>
            {pastWeeks.map((w) => (
              <tr key={toKey(w.monday)}>
                <th scope="row" className={styles.nameCol}>
                  {formatWeekLabel(w.monday)}
                </th>
                <td className={styles.valueCell}>{w.days}</td>
                <td className={styles.valueCell}>{average(w.total, w.days)}</td>
                <td className={styles.sumCol}>{formatMoney(w.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className={styles.nameCol}>
                4-week total
              </th>
              <td className={styles.valueCell}>{fourWeekDays}</td>
              <td className={styles.valueCell}>{average(fourWeekTotal, fourWeekDays)}</td>
              <td className={styles.sumCol}>{formatMoney(fourWeekTotal)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
