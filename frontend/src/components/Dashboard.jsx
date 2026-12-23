import { StockChart, OrderQueue } from "./Widgets";
import React, { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
  RefreshCw,
  Search,
  Plus,
  Boxes,
  PackageOpen,
  Truck,
  Package,
  Layers,
  FileDown,
} from "lucide-react";

function usePhone() {
  const [phone, setPhone] = useState(() => window.innerWidth < 480);
  useEffect(() => {
    const media = window.matchMedia("(max-width:479px)");
    const update = () => setPhone(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return phone;
}
export function Toolbar({
  profile,
  products,
  orders,
  trigger,
  go,
  refresh,
  busy,
}) {
  const phone = usePhone();
  const [term, set] = useState(""),
    ref = useRef(null);
  useEffect(() => {
    const key = (e) => {
      if (document.querySelector("dialog[open]")) return;
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        ref.current.focus();
      }
      if (e.key === "Escape") {
        set("");
        ref.current.blur();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const q = term.trim().toLowerCase();
  const results = [
    ...products.map((p) => [p.name, p.sku, 1, p.sku]),
    ...orders.map((o) => [
      o.partner,
      (o.kind === "BAHAN" ? "PO" : "SO") + "-" + String(o.id).padStart(4, "0"),
      o.kind === "BAHAN" ? 2 : 3,
      o.partner,
    ]),
  ]
    .filter((r) => r.slice(0, 2).join(" ").toLowerCase().includes(q))
    .slice(0, 6);
  function select(r) {
    go(r[2], "", r[1]);
    set("");
    ref.current.blur();
  }
  return (
    <div className="toolbar">
      {trigger}
      <div className="lookup">
        <Search size={18} />
        <input
          ref={ref}
          placeholder={phone ? "Cari…" : "Cari produk atau pesanan"}
          type="search"
          aria-label="Pencarian global"
          value={term}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && results.length) select(results[0]);
          }}
        />
        <kbd>Ctrl K</kbd>
        {q && (
          <div className="results">
            {results.length ? (
              results.map((r) => (
                <button key={r[1]} onClick={() => select(r)}>
                  {r[0]}
                  <small>{r[1]}</small>
                </button>
              ))
            ) : (
              <p>Data tidak ditemukan</p>
            )}
          </div>
        )}
      </div>
      <button title="Muat ulang data" disabled={busy} onClick={refresh}>
        <RefreshCw size={17} />
      </button>

      {profile}
    </div>
  );
}
function Gauge({ total, safe }) {
  const percent = total ? Math.round((100 * safe) / total) : 0;
  return (
    <section className="gauge">
      <h2>Kondisi stok</h2>
      <div className="meter">
        <svg viewBox="0 0 220 122" aria-hidden="true">
          <defs>
            <pattern
              id="stripe"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(40)"
            >
              <rect width="2" height="6" fill="#9aaabd" />
            </pattern>
          </defs>
          {["url(#stripe)", "#1e416c", "#476f9b"].map((color, i) => (
            <path
              key={color}
              d="M20 104A90 90 0 0 1 200 104"
              pathLength="100"
              stroke={color}
              fill="none"
              strokeWidth="36"
              strokeLinecap="round"
              strokeDasharray={
                i === 0 ? "100 0" : percent * (i === 1 ? 1 : 0.74) + " 101"
              }
              opacity={i && !safe ? 0 : 1}
            />
          ))}
        </svg>
        <div>
          <b>{percent}%</b>
          <small>Stok aman</small>
        </div>
      </div>
      <div className="legend">
        <span>{safe} aman</span>
        <span>{total - safe} menipis</span>
      </div>
    </section>
  );
}
export default function Dashboard({
  products,
  pending,
  moves,
  low,
  go,
  open,
  download,
}) {
  const phone = usePhone();
  const cards = [
    ["Total produk", products.length, "Jenis produk terdaftar", 1, "", Boxes],
    [
      "Pembelian",
      pending.filter((o) => o.kind === "BAHAN").length,
      "Menunggu penerimaan",
      2,
      "MENUNGGU",
      PackageOpen,
    ],
    [
      "Penjualan",
      pending.filter((o) => o.kind === "JADI").length,
      "Menunggu pengiriman",
      3,
      "MENUNGGU",
      Truck,
    ],
    [
      "Stok menipis",
      low.length,
      "Di batas minimum atau kurang",
      1,
      "Menipis",
      Layers,
    ],
  ];
  return (
    <>
      <header className="hero">
        <div>
          <h1>Dashboard</h1>
          <p>Ringkasan inventaris dan pesanan gudang</p>
        </div>
        <button
          onClick={() => {
            go(2);
            open("Buat pesanan");
          }}
        >
          <Plus size={17} />
          Buat pembelian
        </button>
        <button
          className="outline"
          onClick={download}
          disabled={!products.length}
        >
          <FileDown size={16} />
          Ekspor stok
        </button>
      </header>
      <div className="metrics">
        {cards.map(([name, count, note, page, filter, Icon]) => (
          <button key={name} onClick={() => go(page, filter)}>
            <span>
              {name}
              <ArrowUpRight size={17} />
            </span>
            <strong>{count}</strong>
            <small>
              <Icon size={14} />
              {note}
            </small>
          </button>
        ))}
      </div>
      <div className="board">
        <div className="leftstack">
          <div className="upper">
            <StockChart products={products} go={go} phone={phone} />
            <section className="attention">
              <h2>Perlu perhatian</h2>
              {low.slice(0, 2).map((p) => (
                <button
                  className="stocklink"
                  key={p.id}
                  onClick={() => go(1, "", p.sku)}
                >
                  {p.name}
                  <small>
                    {p.stock} {p.unit} · Min. {p.minimum}
                  </small>
                </button>
              ))}
              {!low.length && <p>Semua stok aman.</p>}
              <button onClick={() => go(1, "Menipis")}>
                Cek stok <ArrowRight size={16} />
              </button>
            </section>
          </div>
          <div className="lower">
            <OrderQueue {...{ pending, open, download }} />
            <Gauge
              total={products.length}
              safe={products.length - low.length}
            />
          </div>
        </div>
        <div className="rightstack">
          <section className="recent">
            <h2>
              Aktivitas stok
              <button
                className="link"
                aria-label="Semua riwayat"
                onClick={() => go(4)}
              >
                <ArrowUpRight size={17} />
              </button>
            </h2>
            {moves.slice(0, 7).map((m) => {
              const Icon = m.order_id
                ? m.delta > 0
                  ? ArrowDownLeft
                  : ArrowUpRight
                : Package;
              return (
                <button key={m.id} onClick={() => go(4, "", m.sku)}>
                  <i>
                    <Icon size={18} />
                  </i>
                  <div>
                    {m.name}
                    <small>
                      {m.delta > 0 ? "+" : ""}
                      {m.delta} {m.unit} · {m.actor}
                    </small>
                  </div>
                </button>
              );
            })}
          </section>
        </div>
      </div>
    </>
  );
}
