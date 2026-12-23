import React, { useState, useEffect, useRef } from "react";
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  LayoutDashboard,
  Boxes,
  PackageOpen,
  Truck,
  History,
} from "lucide-react";
import ProfileMenu from "./ProfileMenu";
import { Toolbar } from "./Dashboard";

export const pages = [
  "Ringkasan",
  "Inventaris",
  "Pembelian",
  "Penjualan",
  "Riwayat stok",
];
const icons = [LayoutDashboard, Boxes, PackageOpen, Truck, History];
const mobile = window.matchMedia("(max-width: 1000px)");

export default function Workspace({
  user,
  products,
  orders,
  go,
  page,
  busy,
  refresh,
  logout,
  api,
  onUpdate,
  onExit,
  children,
}) {
  const [small, setSmall] = useState(mobile.matches);
  const [compact, setCompact] = useState(
    () => localStorage.getItem("gudang.compact") === "true",
  );
  const drawer = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const update = () => {
      drawer.current?.close();
      setOpen(false);
      setSmall(mobile.matches);
    };
    mobile.addEventListener("change", update);
    return () => mobile.removeEventListener("change", update);
  }, []);
  function toggle() {
    if (small) {
      drawer.current.showModal();
      setOpen(true);
      return;
    }
    localStorage.setItem("gudang.compact", String(!compact));
    setCompact(!compact);
  }
  function navigate(...args) {
    drawer.current?.close();
    go(...args);
    window.scrollTo(0, 0);
  }
  const folded = !small && compact;
  const label = small ? "Menu" : folded ? "Perluas sidebar" : "Lipat sidebar";
  const Toggle = small ? Menu : folded ? PanelLeftOpen : PanelLeftClose;
  const trigger = (
    <button
      className="toggleNav"
      onClick={toggle}
      aria-expanded={small ? open : !compact}
      aria-label={label}
      title={label}
      aria-controls="navigation"
    >
      <Toggle size={21} />
      {small && "Menu"}
    </button>
  );
  const navigation = (
    <aside id="navigation">
      <div className="navBrand">
        <div className="brand" aria-label="Gudang Garam">
          <strong>Gudang Garam</strong>
        </div>
        {!small && trigger}
        {small && (
          <button
            className="closeNav"
            aria-label="Tutup menu"
            onClick={() => drawer.current.close()}
          >
            <X size={20} />
          </button>
        )}
      </div>
      <nav aria-label="Navigasi utama">
        {pages.map((name, i) => {
          const Icon = icons[i];
          return (
            <button
              key={name}
              aria-label={name}
              title={folded ? name : undefined}
              aria-current={page === i ? "page" : undefined}
              className={page === i ? "active" : ""}
              onClick={() => navigate(i)}
            >
              <Icon size={20} />
              {!folded && name}
            </button>
          );
        })}
      </nav>
    </aside>
  );
  return (
    <div className={"shell" + (folded ? " folded" : "")}>
      {small ? (
        <dialog
          ref={drawer}
          className="drawer"
          aria-label="Menu utama"
          onClose={() => setOpen(false)}
          onClick={(e) => {
            if (e.target === drawer.current) drawer.current.close();
          }}
        >
          {navigation}
        </dialog>
      ) : (
        navigation
      )}
      <div className="content">
        <Toolbar
          trigger={small ? trigger : null}
          profile={<ProfileMenu {...{ user, api, onUpdate, onExit, logout }} />}
          {...{ products, orders, busy, refresh }}
          go={navigate}
        />
        {children}
      </div>
    </div>
  );
}
