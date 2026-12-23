import { ProductActions, ProductFields } from "./components/ProductFields";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  Search,
  RefreshCw,
  X,
  ArrowRight,
  TriangleAlert,
  Download,
} from "lucide-react";
import "@fontsource-variable/dm-sans/index.css";
import Dashboard from "./components/Dashboard";
import "./styles/style.css";
import "./styles/theme.css";
import "./styles/lists.css";
import "./styles/screen.css";
import "./styles/account.css";
import Login from "./components/Login";
import { ListTools, DataTable, FormDialog, Identity } from "./components/ListUI";

import Workspace, { pages } from "./components/Workspace";
import "./styles/responsive.css";
const fmt = (n) => n.toLocaleString("id-ID");
const date = (s) =>
  new Date(s).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
const code = (o) =>
  (o.kind === "BAHAN" ? "PO" : "SO") + "-" + String(o.id).padStart(4, "0");
async function api(path, method = "GET", data) {
  const headers = {};
  if (method !== "GET") headers["X-CSRF-TOKEN"] = (await api("csrf")).token;
  const form = data instanceof URLSearchParams;
  if (data && !form) headers["Content-Type"] = "application/json";
  const res = await fetch("/api/" + path, {
    method,
    headers,
    body: form ? data : JSON.stringify(data),
  });
  if (res.status === 401 && path !== "login") throw Error("Sesi berakhir");
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.message ||
        (res.status === 401
          ? "Nama pengguna atau kata sandi salah"
          : res.status === 403
            ? "Akses ditolak"
            : "Periksa data yang diisi"),
    );
  return res.headers.get("content-type")?.includes("json") ? res.json() : null;
}

function exportCSV(rows) {
  if (rows[0]?.items)
    rows = rows.flatMap(({ items, ...order }) =>
      items.map((line) => ({ ...order, ...line })),
    );
  const escape = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const file = [Object.keys(rows[0]), ...rows.map(Object.values)]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + file], { type: "text/csv" }),
  );
  a.download = "laporan-gudang.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}

function OrderFields({ products, kind }) {
  const available = products.filter((p) => p.kind === kind);
  const [lines, setLines] = useState(() =>
    available.length ? [{ id: available[0].id, qty: "" }] : [],
  );
  const next = available.find((p) => !lines.some((line) => line.id === p.id));
  function edit(i, patch) {
    setLines(lines.map((line, j) => (i === j ? { ...line, ...patch } : line)));
  }
  return (
    <>
      <label>
        {kind === "BAHAN" ? "Pemasok" : "Distributor"}
        <input name="partner" required maxLength="100" />
      </label>
      {lines.map(({ id, qty }, i) => {
        const p = available.find((p) => p.id === id);
        return (
          <div className="line" key={i}>
            <label>
              Produk {i + 1}
              <select
                name="productId"
                value={id}
                onChange={(e) => edit(i, { id: Number(e.target.value) })}
              >
                {available
                  .filter(
                    (x) => x.id === id || !lines.some((l) => l.id === x.id),
                  )
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.sku} · {x.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Jumlah ({p.unit})
              <input
                required
                name="qty"
                min="1"
                type="number"
                value={qty}
                onChange={(e) => edit(i, { qty: e.target.value })}
              />
            </label>
            <button
              type="button"
              className="plain"
              aria-label={"Hapus produk " + (i + 1)}
              disabled={lines.length === 1}
              onClick={() => setLines(lines.filter((_, j) => j !== i))}
            >
              <X size={16} />
            </button>
            <small>
              Stok saat ini {fmt(p.stock)} {p.unit}
            </small>
          </div>
        );
      })}
      {next && (
        <button
          className="plain"
          type="button"
          onClick={() => setLines([...lines, { id: next.id, qty: "" }])}
        >
          <Plus size={15} />
          Tambah produk
        </button>
      )}
    </>
  );
}
function App() {
  const [notice, setNotice] = useState("");
  const [user, setUser] = useState(),
    [products, P] = useState([]),
    [orders, O] = useState([]),
    [moves, M] = useState([]);
  const [page, setPage] = useState(0),
    [search, Q] = useState(""),
    [filter, F] = useState("");
  const [modal, D] = useState(null),
    [busy, B] = useState(false),
    [error, E] = useState("");
  function go(i, f = "", q = "") {
    setPage(i);
    F(f);
    Q(q);
    E("");
    D(null);
  }
  async function reload() {
    const [p, o, m] = await Promise.all(
      ["products", "orders", "movements"].map((x) => api(x)),
    );
    P(p);
    O(o);
    M(m);
  }
  async function run(task) {
    B(true);
    E("");
    try {
      await task();
    } catch (e) {
      if (e.message === "Sesi berakhir") {
        setUser(null);
        go(0);
      } else E(e.message);
    } finally {
      B(false);
    }
  }
  async function init() {
    setUser(await api("me"));
    await reload();
  }
  useEffect(() => {
    run(init);
  }, []);
  if (!user)
    return (
      <Login
        notice={notice}
        api={api}
        busy={busy}
        error={error}
        submit={(e) => {
          e.preventDefault();
          const form = new URLSearchParams(new FormData(e.currentTarget));
          run(async () => {
            setNotice("");
            await api("login", "POST", form);
            await init();
          });
        }}
      />
    );
  const low = products.filter((p) => p.stock <= p.minimum);
  const pending = orders.filter((o) => o.status === "MENUNGGU");
  const kind = page === 2 ? "BAHAN" : "JADI";
  const matches = (r) =>
    (JSON.stringify(r) + (r.items ? code(r) : ""))
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  const all =
    page === 1
      ? products
      : page === 4
        ? moves
        : orders.filter((o) => o.kind === kind);
  const choices =
    page === 1
      ? [
          ["BAHAN", "Bahan baku", (r) => r.kind === "BAHAN"],
          ["JADI", "Barang jadi", (r) => r.kind === "JADI"],
          ["Menipis", "Menipis", (r) => r.stock <= r.minimum],
        ]
      : page === 4
        ? [
            ["in", "Masuk", (r) => r.delta > 0],
            ["out", "Keluar", (r) => r.delta < 0],
            ["neutral", "Tanpa perubahan", (r) => r.delta === 0],
          ]
        : ["MENUNGGU", "SELESAI", "BATAL"].map((s) => [
            s,
            s[0] + s.slice(1).toLowerCase(),
            (r) => r.status === s,
          ]);
  const test = choices.find((c) => c[0] === filter)?.[2];
  const rows = all.filter((r) => (!test || test(r)) && matches(r));
  const { action, item } = modal || {};
  const waiting =
    page === 1 && item
      ? pending
          .filter((o) => o.items.some((line) => line.productId === item.id))
          .map(code)
      : [];
  const deleting = action === "Hapus produk";
  const blocked = deleting && waiting.length > 0;
  const noProducts =
    page !== 1 && !item && !products.some((p) => p.kind === kind);
  function open(action, item) {
    E("");
    D({ action, item });
  }
  function submit(e) {
    e.preventDefault();
    if (blocked || busy || noProducts) return;
    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(form);
    for (const k of ["qty", "minimum", "stock", "productId"])
      if (k in data) data[k] = Number(data[k]);
    run(async () => {
      if (action === "Tambah produk") await api("products", "POST", data);
      else if (action === "Edit produk")
        await api("products/" + item.id + "/details", "PUT", {
          kind: item.kind,
          unit: item.unit,
          ...data,
        });
      else if (deleting) await api("products/" + item.id, "DELETE");
      else if (action === "Opname")
        await api("products/" + item.id, "PUT", {
          ...data,
          previous: item.stock,
        });
      else if (!item) {
        const amounts = form.getAll("qty");
        const items = form
          .getAll("productId")
          .map((id, i) => ({ productId: Number(id), qty: Number(amounts[i]) }));
        await api("orders", "POST", { partner: data.partner, items });
      } else
        await api(
          "orders/" +
            item.id +
            (action === "Batalkan" ? "/" + "cancel" : "/complete"),
          "POST",
        );
      if (page === 1 && item) {
        D(null);
        E("");
      } else go(page);
      await reload();
    });
  }
  const product = (r) => (
    <td>
      <Identity
        name={r.name}
        detail={r.sku}
        type={
          (r.kind ? r.kind === "BAHAN" : r.sku.startsWith("BB"))
            ? "raw"
            : "product"
        }
      />
    </td>
  );
  return (
    <Workspace
      api={api}
      onUpdate={setUser}
      onExit={(message) => {
        setNotice(message);
        setUser(null);
        go(0);
      }}
      {...{ user, products, orders, page, go, busy }}
      refresh={() => run(reload)}
      logout={() =>
        run(async () => {
          await api("logout", "POST");
          setUser(null);
          go(0);
        })
      }
    >
      <main className="work">
        {!page ? (
          <>
            {error && !modal && <p role="alert">{error}</p>}
            <Dashboard
              {...{ products, pending, moves, low, go, open }}
              download={(data) =>
                exportCSV(Array.isArray(data) ? data : products)
              }
            />
          </>
        ) : (
          <>
            <header>
              <div>
                <h1>{pages[page]}</h1>
                <p>
                  {
                    [
                      "",
                      "Kelola produk, stok fisik, dan batas minimum.",
                      "Pantau pesanan bahan baku dari pemasok.",
                      "Kelola pesanan dan pengiriman ke distributor.",
                      "Telusuri perubahan stok dan petugas yang mencatatnya.",
                    ][page]
                  }
                </p>
              </div>

              {page > 0 && page < 4 && (
                <button
                  onClick={() =>
                    open(page === 1 ? "Tambah produk" : "Buat pesanan")
                  }
                >
                  <Plus size={17} />
                  {page === 1 ? "Tambah produk" : "Buat pesanan"}
                </button>
              )}
            </header>
            {error && !modal && <p role="alert">{error}</p>}
            <section className="sheet">
              <ListTools
                {...{ all, choices, filter, search }}
                onFilter={F}
                onSearch={Q}
                hint={
                  [
                    "",
                    "Cari produk atau SKU",
                    "Cari pesanan, produk, atau pemasok",
                    "Cari pesanan, produk, atau distributor",
                    "Cari produk, SKU, atau petugas",
                  ][page]
                }
                download={() => exportCSV(rows)}
                disabled={!rows.length}
              />
              {page === 1 ? (
                <DataTable
                  key={JSON.stringify([page, search, filter])}
                  rows={rows}
                  columns={[
                    "Produk",
                    "Jenis",
                    "Stok",
                    "Minimum",
                    "Kondisi",
                    "Tindakan",
                  ]}
                  render={(r) => (
                    <>
                      {product(r)}
                      <td>
                        {r.kind === "BAHAN" ? "Bahan baku" : "Barang jadi"}
                      </td>
                      <td>
                        <strong>{fmt(r.stock)}</strong> {r.unit}
                        <div className="supply">
                          <i
                            className={r.stock <= r.minimum ? "low" : ""}
                            style={{
                              width:
                                (r.minimum
                                  ? Math.min(100, (50 * r.stock) / r.minimum)
                                  : r.stock
                                    ? 100
                                    : 0) + "%",
                            }}
                          />
                        </div>
                      </td>
                      <td>
                        {fmt(r.minimum)} {r.unit}
                      </td>
                      <td>
                        <span className={low.includes(r) ? "warn" : "ok"}>
                          {low.includes(r) ? "Menipis" : "Aman"}
                        </span>
                      </td>
                      <td>
                        <ProductActions product={r} open={open} />
                      </td>
                    </>
                  )}
                />
              ) : page === 4 ? (
                <DataTable
                  key={JSON.stringify([page, search, filter])}
                  rows={rows}
                  columns={[
                    "Waktu",
                    "Produk",
                    "Referensi",
                    "Perubahan",
                    "Saldo",
                    "Petugas",
                  ]}
                  render={(r) => (
                    <>
                      <td>
                        <strong>{date(r.recorded_at).split(",")[0]}</strong>
                        <small>
                          {new Date(r.recorded_at).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </small>
                      </td>
                      {product(r)}
                      <td>
                        {r.order_id
                          ? "Pesanan #" + r.order_id
                          : r.actor === "Saldo awal"
                            ? "Saldo awal"
                            : "Inventaris"}
                      </td>
                      <td className={r.delta < 0 ? "minus" : "plus"}>
                        <b>
                          {r.delta > 0 ? "+" : ""}
                          {fmt(r.delta)} {r.unit}
                        </b>
                      </td>
                      <td>
                        {fmt(r.balance)} {r.unit}
                      </td>
                      <td>{r.actor}</td>
                    </>
                  )}
                />
              ) : (
                <DataTable
                  key={JSON.stringify([page, search, filter])}
                  rows={rows}
                  columns={[
                    "Pesanan",
                    "Produk dan jumlah",
                    page === 2 ? "Pemasok" : "Distributor",
                    "Status",
                    "Tindakan",
                  ]}
                  render={(r) => (
                    <>
                      <td>
                        <Identity
                          type={page === 2 ? "inbound" : "outbound"}
                          name={code(r)}
                          detail={date(r.created_at)}
                        />
                      </td>
                      <td>
                        {r.items.map((l) => (
                          <div className="entry" key={l.productId}>
                            <strong>
                              {l.name}
                              <small>{l.sku}</small>
                            </strong>
                            <b>
                              {fmt(l.qty)} {l.unit}
                            </b>
                          </div>
                        ))}
                      </td>
                      <td>{r.partner}</td>
                      <td>
                        <span
                          className={
                            r.status === "SELESAI"
                              ? "ok"
                              : r.status === "BATAL"
                                ? "inactive"
                                : "warn"
                          }
                        >
                          {r.status.toLowerCase()}
                        </span>
                      </td>
                      <td>
                        {r.status !== "MENUNGGU" ? (
                          "—"
                        ) : (
                          <div className="actions">
                            <button
                              onClick={() =>
                                open(r.kind === "BAHAN" ? "Terima" : "Kirim", r)
                              }
                            >
                              {r.kind === "BAHAN" ? "Terima" : "Kirim"}
                            </button>
                            <button
                              title="Batalkan"
                              className="plain"
                              onClick={() => open("Batalkan", r)}
                            >
                              <X size={15} />
                            </button>
                          </div>
                        )}
                      </td>
                    </>
                  )}
                />
              )}
            </section>
          </>
        )}
      </main>
      {modal && (
        <FormDialog
          title={action}
          busy={busy}
          onClose={() => {
            D(null);
            E("");
          }}
        >
          <form
            className={page === 1 ? "productForm" : "cart"}
            onSubmit={submit}
          >
            <header>
              <h2>
                {action}{" "}
                {page === 1
                  ? deleting
                    ? "?"
                    : ""
                  : item?.name ||
                    (item?.items
                      ? code(item)
                      : page === 2
                        ? "pembelian"
                        : page === 3
                          ? "penjualan"
                          : "")}
              </h2>
              <button
                type="button"
                className="plain"
                aria-label="Tutup"
                disabled={busy}
                onClick={() => {
                  D(null);
                  E("");
                }}
              >
                <X size={18} />
              </button>
            </header>
            {page === 1 ? (
              <ProductFields {...{ action, item, waiting }} />
            ) : item ? (
              <>
                <p>
                  {code(item)} · {item.partner}
                </p>
                {item.items.map((l) => (
                  <div key={l.productId} className="entry">
                    <div>
                      {l.name}
                      <small>
                        Stok saat ini {fmt(l.stock)} {l.unit}
                      </small>
                    </div>
                    <b>
                      {fmt(l.qty)} {l.unit}
                    </b>
                  </div>
                ))}
              </>
            ) : noProducts ? (
              <p>
                Belum ada produk untuk pesanan ini. Tambahkan produk di
                Inventaris terlebih dahulu.
              </p>
            ) : (
              <OrderFields kind={kind} products={products} />
            )}
            {error && <p role="alert">{error}</p>}
            <div className="formActions">
              <button
                type="button"
                className="plain"
                disabled={busy}
                onClick={() => {
                  D(null);
                  E("");
                }}
              >
                {blocked || noProducts ? "Tutup" : "Batal"}
              </button>
              {!blocked && !noProducts && (
                <button
                  type="submit"
                  className={action === "Batalkan" || deleting ? "danger" : ""}
                  disabled={busy}
                >
                  {deleting
                    ? "Hapus produk"
                    : action === "Edit produk"
                      ? "Simpan perubahan"
                      : item?.items
                        ? "Konfirmasi"
                        : "Simpan"}
                </button>
              )}
            </div>
          </form>
        </FormDialog>
      )}
    </Workspace>
  );
}
createRoot(document.getElementById("root")).render(<App />);
import "./styles/widgets.css";
