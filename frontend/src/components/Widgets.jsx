import React, { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Truck,
  PackageOpen,
  FileDown,
  X,
  CheckCircle2,
} from "lucide-react";

const number = (value) => value.toLocaleString("id-ID");
const ratio = (p) => (100 * p.stock) / p.minimum;
const percent = (value) =>
  value > 9999 ? ">9.999%" : number(Math.round(value)) + "%";

export function StockChart({ products, go, phone }) {
  const [kind, setKind] = useState("");
  const [offset, setOffset] = useState(0);
  const [highlight, select] = useState(null);
  const count = phone ? 4 : 8;
  const list = products.filter(
    (p) => p.minimum > 0 && (!kind || kind === p.kind),
  );
  const start = offset < list.length && list.length > count ? offset : 0;
  const visible = list.slice(start, start + count);
  const current =
    visible.find((p) => p.id === highlight) ||
    visible.reduce(
      (lowest, p) => (!lowest || ratio(p) < ratio(lowest) ? p : lowest),
      null,
    );
  const ceiling = Math.max(
    200,
    Math.ceil(Math.max(0, ...list.map(ratio)) / 100) * 100,
  );
  const ticks = [ceiling, ceiling / 2, 0];
  function changePage(next) {
    setOffset(next);
    select(null);
  }
  return (
    <section className="balanceChart">
      <div className="widgetTitle">
        <h2>Stok per produk</h2>
        <select
          aria-label="Jenis produk pada grafik"
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            changePage(0);
          }}
        >
          <option value="">Semua jenis</option>
          <option value="BAHAN">Bahan baku</option>
          <option value="JADI">Barang jadi</option>
        </select>
      </div>
      {current ? (
        <>
          <div className="chartKey">
            <span>Stok aman</span>
            <span>Menipis</span>
            <span>Batas minimum (100%)</span>
          </div>
          <div className="stockPlot">
            {ticks.map((t) => (
              <div
                key={t}
                className="gridline"
                style={{ bottom: (t / ceiling) * 100 + "%" }}
              >
                <small>{percent(t)}</small>
              </div>
            ))}
            <div
              className="limitLine"
              style={{ bottom: 10000 / ceiling + "%" }}
            />
            {visible.map((p) => {
              const value = ratio(p);
              const title =
                p.name +
                " · " +
                number(p.stock) +
                " " +
                p.unit +
                " / minimum " +
                number(p.minimum) +
                " " +
                p.unit;
              return (
                <button
                  key={p.id}
                  title={title}
                  aria-label={title}
                  aria-pressed={p.id === current.id}
                  className={value <= 100 ? "below" : ""}
                  onFocus={() => select(p.id)}
                  onMouseEnter={() => select(p.id)}
                  onClick={() => select(p.id)}
                >
                  <i style={{ height: (value / ceiling) * 100 + "%" }}>
                    <strong>{percent(value)}</strong>
                  </i>
                  <span>{p.sku.replace("-00", "")}</span>
                </button>
              );
            })}
          </div>
          <div className="chartFoot">
            <button
              className="stockDetail"
              onClick={() => go(1, "", current.sku)}
            >
              <span>{current.name}</span>
              <small>
                {number(current.stock)} {current.unit} · Min.{" "}
                {number(current.minimum)}
              </small>
              <ArrowUpRight size={15} />
            </button>
            {list.length > count && (
              <div className="chartPager">
                <button
                  disabled={!start}
                  aria-label="Sebelumnya"
                  onClick={() => changePage(Math.max(0, start - count))}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  disabled={start + count >= list.length}
                  aria-label="Berikutnya"
                  onClick={() => changePage(start + count)}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="empty">Belum ada produk dengan batas minimum.</p>
      )}
    </section>
  );
}

export function OrderQueue({ pending, open, download }) {
  const [filter, choose] = useState("");
  const orders = pending.filter((o) => !filter || o.kind === filter);
  return (
    <section className="orderQueue">
      <div className="widgetTitle">
        <h2>
          Antrean pesanan <b>{orders.length}</b>
        </h2>
        <div>
          <select
            aria-label="Jenis antrean"
            value={filter}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">Semua</option>
            <option value="BAHAN">Pembelian</option>
            <option value="JADI">Penjualan</option>
          </select>
          <button
            className="csvAction"
            aria-label="Unduh CSV antrean"
            title="Unduh CSV antrean"
            disabled={!orders.length}
            onClick={() => download(orders)}
          >
            <FileDown size={16} />
          </button>
        </div>
      </div>
      <div className="orderRows" key={filter}>
        {orders.map((o) => {
          const incoming = o.kind === "BAHAN";
          const Icon = incoming ? PackageOpen : Truck;
          const action = incoming ? "Terima" : "Kirim";
          const code =
            (incoming ? "PO" : "SO") + "-" + String(o.id).padStart(4, "0");
          return (
            <div
              key={o.id}
              className={"orderRow " + (incoming ? "incoming" : "outgoing")}
            >
              <i>
                <Icon size={17} />
              </i>
              <div className="partner">
                <strong>{o.partner}</strong>
                <small>
                  {code}
                  <span>·</span>
                  {o.items.length} produk
                </small>
              </div>
              <button
                className="processOrder"
                title={action + " " + code}
                onClick={() => open(action, o)}
              >
                {action}
              </button>
              <button
                className="cancelOrder"
                aria-label={"Batalkan " + code}
                title={"Batalkan " + code}
                onClick={() => open("Batalkan", o)}
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
        {!orders.length && (
          <div className="queueEmpty">
            <CheckCircle2 size={23} />
            Tidak ada pesanan yang menunggu.
          </div>
        )}
      </div>
    </section>
  );
}
