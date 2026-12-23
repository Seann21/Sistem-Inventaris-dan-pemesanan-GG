import { test, expect } from "@playwright/test";
test.use({ channel: "msedge" });
test("Admin membuat dan menerima pesanan", async ({ page }) => {
  const btn = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  async function login(name, password) {
    await page.goto("http://127.0.0.1:8091");
    await page.getByLabel("Nama pengguna").fill(name);
    await page.getByLabel("Kata sandi").fill(password);
    await btn("Masuk");
    await expect(page.getByText("Antrean pesanan")).toBeVisible();
  }
  await login("admin", "AdminDemo!23");
  await btn("Pembelian");
  await btn("Buat pesanan");
  await page
    .getByRole("dialog")
    .getByLabel("Pemasok", { exact: true })
    .fill("Uji browser");
  await page.getByLabel("Jumlah").fill("50");
  await btn("Tambah produk");
  await page.getByLabel("Jumlah").nth(1).fill("37");
  await expect(
    page.getByLabel("Produk 2").locator('option[value="1"]'),
  ).toHaveCount(0);
  await page.screenshot({ path: "test-results/pesanan.png" });
  await btn("Simpan");
  await expect(page.getByText("Uji browser").first()).toBeVisible();
  const token = (
    await (await page.request.get("http://127.0.0.1:8091/api/csrf")).json()
  ).token;
  for (const ids of [[], [1, 1], [1, 5]]) {
    const bad = await page.request.post("http://127.0.0.1:8091/api/orders", {
      headers: { "X-CSRF-TOKEN": token },
      data: {
        partner: "test",
        items: ids.map((productId) => ({ productId, qty: 2 })),
      },
    });
    expect(bad.status()).toBe(400);
  }
  await btn("Menu profil");
  await btn("Keluar dari akun");
  await expect(page.getByText("Masuk ke gudang")).toBeVisible();
  await login("admin", "AdminDemo!23");
  await btn("Terima");
  await btn("Konfirmasi");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await btn("Riwayat stok");
  await expect(page.getByText("+37").first()).toBeVisible();
  await expect(page.getByText("+50").first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await btn("Menu");
  await btn("Ringkasan");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});
