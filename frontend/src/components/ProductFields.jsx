import React from "react";
import { Pencil, Trash2, SlidersHorizontal, TriangleAlert } from "lucide-react";
import "../styles/products.css";

export function ProductActions({ product, open }) {
  return (
    <div className="productActions">
      <button className="plain" onClick={() => open("Edit produk", product)}>
        <Pencil size={15} />
        Edit
      </button>
      <button className="plain" onClick={() => open("Opname", product)}>
        <SlidersHorizontal size={15} />
        Opname
      </button>
      <button
        className="plain removeProduct"
        onClick={() => open("Hapus produk", product)}
      >
        <Trash2 size={15} />
        Hapus
      </button>
    </div>
  );
}

export function ProductFields({ action, item, waiting }) {
  const deleting = action === "Hapus produk";
  const edit = action === "Edit produk";
  const locked = edit && waiting.length > 0;
  return (
    <>
      {item && (
        <div className="productSummary">
          <div>
            <strong>{item.name}</strong>
            <small>
              {item.sku} ·{" "}
              {item.kind === "BAHAN" ? "Bahan baku" : "Barang jadi"}
            </small>
          </div>
          <div>
            <small>Stok saat ini</small>
            <strong>
              {item.stock.toLocaleString("id-ID")} {item.unit}
            </strong>
          </div>
        </div>
      )}
      {deleting ? (
        <div className="deleteInfo">
          {waiting.length ? (
            <p role="alert">
              Produk masih ada di pesanan {waiting.join(", ")}. Selesaikan atau
              batalkan pesanan terlebih dahulu.
            </p>
          ) : (
            <>
              <p>
                Produk akan dihapus dari inventaris dan tidak bisa dipilih untuk
                pesanan baru. Riwayat transaksi tetap tersimpan.
              </p>
              {item.stock > 0 && (
                <div className="stockWarning">
                  <TriangleAlert size={18} />
                  Sisa stok {item.stock.toLocaleString("id-ID")} {item.unit}{" "}
                  tidak akan dihitung dalam stok aktif.
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          <div className="formgrid">
            {(!item || edit) && (
              <>
                <label>
                  Kode SKU
                  <input
                    required
                    name="sku"
                    pattern="[A-Z0-9\-]{2,30}"
                    title="2–30 huruf kapital, angka, atau tanda hubung"
                    maxLength={30}
                    defaultValue={item?.sku}
                    placeholder="BB-005"
                    onInput={(e) =>
                      (e.target.value = e.target.value.toUpperCase())
                    }
                  />
                </label>
                <label>
                  Nama produk
                  <input
                    name="name"
                    required
                    maxLength={100}
                    defaultValue={item?.name}
                    placeholder="Nama produk"
                  />
                </label>
                <label>
                  Jenis
                  <select
                    name="kind"
                    disabled={locked}
                    defaultValue={item?.kind || "BAHAN"}
                  >
                    <option value="BAHAN">Bahan baku</option>
                    <option value="JADI">Barang jadi</option>
                  </select>
                </label>
                <label>
                  Satuan
                  <input
                    name="unit"
                    disabled={locked}
                    required
                    maxLength={20}
                    defaultValue={item?.unit}
                    placeholder="Contoh: kg"
                  />
                </label>
              </>
            )}
            {!edit && (
              <label>
                Stok fisik
                <input
                  required
                  name="stock"
                  type="number"
                  min="0"
                  defaultValue={item?.stock ?? 0}
                />
              </label>
            )}
            <label>
              Batas minimum
              <input
                required
                name="minimum"
                type="number"
                min="0"
                defaultValue={item?.minimum ?? 0}
              />
            </label>
          </div>
          {edit && (
            <small className="editHint">
              {locked
                ? "Jenis dan satuan terkunci karena ada pesanan yang menunggu. "
                : ""}
              Gunakan Opname untuk mengubah jumlah stok.
            </small>
          )}
        </>
      )}
    </>
  );
}
