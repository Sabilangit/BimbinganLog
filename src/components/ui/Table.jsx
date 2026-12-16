import { EmptyState } from './EmptyState.jsx';

/**
 * Tabel desktop + card list mobile (<md).
 * columns: [{ key, header, render?(row), mobileLabel? }]
 * Kolom dengan key 'actions' tampil di bawah card pada mobile.
 */
export default function Table({ columns, rows, rowKey = 'id', onRowClick, empty = 'Tidak ada data.' }) {
  if (!rows?.length) return <EmptyState title={empty} />;
  const cell = (c, r) => (c.render ? c.render(r) : r[c.key]);
  return (
    <>
      <div className="hidden overflow-x-auto rounded-card border border-border bg-surface shadow-sm md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-background text-xs uppercase tracking-wide text-muted">
            <tr>{columns.map((c) => <th key={c.key} scope="col" className="px-4 py-3 font-semibold">{c.header}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r[rowKey]} onClick={onRowClick && (() => onRowClick(r))} className={onRowClick ? 'cursor-pointer hover:bg-background' : 'hover:bg-background'}>
                {columns.map((c) => <td key={c.key} className="px-4 py-3 align-middle">{cell(c, r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-3 md:hidden">
        {rows.map((r) => (
          <li key={r[rowKey]} className="rounded-card border border-border bg-surface p-4 shadow-sm">
            <dl className="flex flex-col gap-2 text-sm">
              {columns.filter((c) => c.key !== 'actions').map((c) => (
                <div key={c.key} className="flex justify-between gap-4">
                  <dt className="shrink-0 text-muted">{c.mobileLabel || c.header}</dt>
                  <dd className="min-w-0 break-words text-right font-medium">{cell(c, r)}</dd>
                </div>
              ))}
            </dl>
            {columns.find((c) => c.key === 'actions') && <div className="mt-3 flex justify-end gap-2">{cell(columns.find((c) => c.key === 'actions'), r)}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}
