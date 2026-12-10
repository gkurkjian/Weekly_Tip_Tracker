import { DAY_NAMES } from "../lib/dates";
import { AMOUNT_PATTERN, formatMoney, sumRow } from "../lib/money";
import styles from "./TipSheet.module.css";

export default function ManagerTable({ servers, days, week, onChange }) {
  return (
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
          {servers.map((server) => {
            const row = week[server.id];
            return (
              <tr key={server.id}>
                <th scope="row" className={styles.nameCol}>
                  {server.name}
                </th>
                {row.map((value, i) => (
                  <td key={i} className={styles.inputCell}>
                    <input
                      className={styles.input}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={value}
                      aria-label={`${server.name}, ${DAY_NAMES[i]} ${days[i].getDate()}`}
                      onChange={(e) => {
                        const next = e.target.value.trim();
                        if (AMOUNT_PATTERN.test(next)) onChange(server.id, i, next);
                      }}
                    />
                  </td>
                ))}
                <td className={styles.sumCol}>{formatMoney(sumRow(row))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
