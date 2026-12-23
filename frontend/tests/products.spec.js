import { test, expect } from "@playwright/test";
test.use({ channel: "msedge" });
test("Edit, batal hapus, arsip dan perlindungan transaksi", async ({
  page,
}) => {
  test.setTimeout(120000);
  const base = "http://127.0.0.1:8091";
  const btn = (root, name) => root.getByRole("button", { name, exact: true });
  const modal = page.getByRole("dialog");
  const sku = "TEST-" + Date.now();
  const search = page.getByRole("searchbox", { name: "Cari produk atau SKU" });
  const get = async (path) =>
    (await page.request.get(base + "/api/" + path)).json();
  await page.goto(base);
  await btn(page, "Gunakan akun admin").click();
  await btn(page, "Masuk").click();
  await btn(page, "Inventaris").click();
  const headers = { "X-CSRF-TOKEN": (await get("csrf")).token };
  const pending = (await get("orders")).find((o) => o.status === "MENUNGGU")
    .items[0];
  await search.fill(pending.sku);
  await btn(page, "Hapus").first().click();
  await expect(modal.getByRole("alert")).toContainText("pesanan");
  await expect(btn(modal, "Hapus produk")).toHaveCount(0);
  await page.keyboard.press("Escape");
  expect(
    (
      await page.request.delete(base + "/api/products/" + pending.productId, {
        headers,
      })
    ).status(),
  ).toBe(409);
  await btn(page, "Tambah produk").click();
  await modal.getByLabel("Kode SKU").fill(sku);
  await modal.getByLabel("Nama produk").fill("Produk Uji");
  await modal.getByLabel("Satuan").fill("kg");
  await modal.getByLabel("Stok fisik").fill("40");
  await btn(modal, "Simpan").click();
  await expect(modal).toHaveCount(0);
  await search.fill(sku);
  await btn(page, "Edit").click();
  await modal.getByLabel("Kode SKU").fill("BB-001");
  await btn(modal, "Simpan perubahan").click();
  await expect(modal.getByRole("alert")).toContainText("SKU");
  await modal.getByLabel("Kode SKU").fill(sku);
  await modal.getByLabel("Nama produk").fill("Produk Revisi");
  await modal.getByLabel("Batas minimum").fill("15");
  await btn(modal, "Simpan perubahan").click();
  await expect(page.getByText("Produk Revisi")).toBeVisible();
  const product = (await get("products")).find((p) => p.sku === sku);
  expect(product.stock).toBe(40);
  expect(product.minimum).toBe(15);
  await page.setViewportSize({ width: 390, height: 844 });
  await btn(page, "Hapus").click();
  await expect(modal).toContainText("Produk Revisi");
  await btn(modal, "Batal").click();
  await expect(page.getByText("Produk Revisi")).toBeVisible();
  await btn(page, "Hapus").click();
  await btn(modal, "Hapus produk").click();
  await expect(modal).toHaveCount(0);
  await expect(page.getByText("Produk Revisi")).toHaveCount(0);
  expect((await get("products")).some((p) => p.id === product.id)).toBe(false);
  expect(
    (await get("movements")).find((m) => m.product_id === product.id).name,
  ).toBe("Produk Uji");
  const order = await page.request.post(base + "/api/orders", {
    headers,
    data: { partner: "Uji", items: [{ productId: product.id, qty: 1 }] },
  });
  expect(order.status()).toBe(404);
});
