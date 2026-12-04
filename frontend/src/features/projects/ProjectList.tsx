import { Mark, MARK_LABEL } from "../../components/marks";
import { categoryLabel, dateLabel, int } from "../../lib/data";
import type { ExplorerRow } from "../../lib/explorer";

interface ListProps {
  rows: ExplorerRow[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
}

const markKind = (r: ExplorerRow) => r.status ?? "unknown";

/** Cards. Default order is approval date, never a score, so the list cannot read as a ranking of named projects. */
export function ProjectCards({ rows, selectedKey, onSelect }: ListProps) {
  return (
    <ul className="cards" aria-label="Projects">
      {rows.map((r, i) => (
        <li key={r.key} style={{ ["--i" as string]: Math.min(i, 8) }}>
          <button type="button" className="card" data-row={r.key} aria-pressed={selectedKey === r.key} onClick={() => onSelect(r.key)}>
            <span className="card-top">
              <b>{r.jurisdiction}</b>
              <span className="small muted num">Approved {dateLabel(r.entitled)}</span>
            </span>
            <span className="card-main">
              <span className="num card-units">{int(r.units)}</span>
              <span className="small">lower-income homes · {categoryLabel(r.category)}</span>
            </span>
            <span className="card-status small">
              <Mark kind={markKind(r)} />
              {MARK_LABEL[markKind(r)]}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ProjectTable({ rows, selectedKey, onSelect }: ListProps) {
  return (
    <div className="table-wrap">
      <table>
        <caption className="visually-hidden">Projects, newest approval first</caption>
        <thead>
          <tr>
            <th scope="col">Place</th>
            <th scope="col">Approved</th>
            <th scope="col">Type</th>
            <th scope="col" className="num">Homes</th>
            <th scope="col">Outcome</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className={selectedKey === r.key ? "is-selected" : undefined}>
              <th scope="row">
                <button type="button" className="link-btn" data-row={r.key} aria-pressed={selectedKey === r.key} onClick={() => onSelect(r.key)}>
                  {r.jurisdiction}
                </button>
              </th>
              <td className="num">{dateLabel(r.entitled)}</td>
              <td>{categoryLabel(r.category)}</td>
              <td className="num">{int(r.units)}</td>
              <td>
                <span className="card-status small">
                  <Mark kind={markKind(r)} />
                  {MARK_LABEL[markKind(r)]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
