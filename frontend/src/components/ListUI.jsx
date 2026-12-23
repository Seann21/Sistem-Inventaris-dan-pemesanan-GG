import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  Package,
  Layers,
  PackageOpen,
  Truck,
  SearchX,
} from "lucide-react";

export function Identity({ name, detail, type }) {
  const Icon = {
    product: Package,
    raw: Layers,
    inbound: PackageOpen,
    outbound: Truck,
  }[type];
  return (
    <div className="entity">
      <i className={type}>
        {Icon ? <Icon size={18} /> : name[0]?.toUpperCase()}
      </i>
      <div>
        <strong>{name}</strong>
        <small>{detail}</small>
      </div>
    </div>
  );
}

export function ListTools({
  all,
  choices,
  filter,
  search,
  onFilter,
  onSearch,
  hint,
  download,
  disabled,
}) {
  return (
    <div className="listTools">
      <div className="switches" role="group" aria-label="Filter data">
        {[["", "Semua", () => true], ...choices].map(([value, label, test]) => (
          <button
            key={value}
            aria-pressed={value === filter}
            onClick={() => onFilter(value)}
          >
            {label}
            <b>{all.filter(test).length}</b>
          </button>
        ))}
      </div>
      <div className="queryTools">
        <label className="search">
          <Search size={17} />
          <input
            type="search"
            aria-label={hint}
            placeholder={hint}
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </label>
        {download && (
          <button onClick={download} className="plain" disabled={disabled}>
            <Download size={16} />
            CSV
          </button>
        )}
      </div>
    </div>
  );
}

export function DataTable({ columns, rows, render }) {
  const [index, change] = useState(0);
  const size = 10;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(pages - 1, index);
  const start = current * size;
  const shown = rows.slice(start, start + size);
  return (
    <>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id ?? r.username}>
                {React.Children.map(render(r).props.children, (cell, i) =>
                  React.cloneElement(cell, { "data-label": columns[i] }),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown.length ? (
        <div className="listFoot">
          <span>
            {start + 1}–{start + shown.length} dari {rows.length} data
          </span>
          <div>
            <button
              className="plain"
              aria-label="Halaman sebelumnya"
              disabled={current === 0}
              onClick={() => change(current - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            {current + 1} / {pages}
            <button
              className="plain"
              aria-label="Halaman berikutnya"
              disabled={current + 1 === pages}
              onClick={() => change(current + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      ) : (
        <div className="empty">
          <SearchX size={28} />
          <p>Tidak ada data yang cocok.</p>
        </div>
      )}
    </>
  );
}

export function FormDialog({ title, busy, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const modal = ref.current;
    modal.showModal();
    return () => modal.close();
  }, []);
  return (
    <dialog
      className="editor"
      ref={ref}
      aria-label={title}
      onCancel={(e) => (busy ? e.preventDefault() : onClose())}
    >
      {children}
    </dialog>
  );
}
