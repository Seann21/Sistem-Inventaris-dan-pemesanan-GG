import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  UserRoundPen,
  KeyRound,
  LogOut,
  X,
  Check,
} from "lucide-react";
import { FormDialog } from "./ListUI";

export default function ProfileMenu({ user, api, onUpdate, onExit, logout }) {
  const [open, show] = useState(false),
    [action, setAction] = useState(""),
    [error, setError] = useState(""),
    [saving, save] = useState(false),
    [saved, notify] = useState(false);
  const root = useRef(null),
    button = useRef(null);
  const name = user.fullName || user.username;
  const role = "Administrator";
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const password = action === "Ganti kata sandi";
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!root.current?.contains(e.target)) show(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        show(false);
        button.current.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  useEffect(() => {
    if (saved) {
      const id = setTimeout(() => notify(false), 3000);
      return () => clearTimeout(id);
    }
  }, [saved]);
  function choose(label) {
    show(false);
    button.current.focus();
    setError("");
    notify(false);
    setAction(label);
  }
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    if (password && data.newPassword !== data.repeat) {
      setError("Konfirmasi kata sandi belum sama.");
      return;
    }
    save(true);
    try {
      if (password) {
        await api("me/password", "PUT", {
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        });
        onExit(
          "Kata sandi berhasil diganti. Masuk kembali dengan kata sandi baru.",
        );
      } else {
        const profile = await api("me", "PUT", {
          fullName: data.fullName.trim(),
          email: data.email.trim() || null,
        });
        onUpdate(profile);
        setAction("");
        notify(true);
      }
    } catch (e) {
      if (e.message === "Sesi berakhir")
        onExit("Sesi berakhir. Silakan masuk kembali.");
      else setError(e.message);
    } finally {
      save(false);
    }
  }
  return (
    <>
      <div className="account" ref={root}>
        <button
          ref={button}
          className="accountButton"
          type="button"
          aria-label="Menu profil"
          aria-expanded={open}
          aria-controls="profileActions"
          onClick={() => show(!open)}
        >
          <b>{initials}</b>
          <span title={name}>
            {name}
            <small>{role}</small>
          </span>
          <ChevronDown size={16} />
        </button>
        {open && (
          <div className="accountList" id="profileActions">
            <div>
              <strong>{name}</strong>
              <small>
                @{user.username} · {role}
              </small>
            </div>
            <button onClick={() => choose("Edit profil")}>
              <UserRoundPen size={17} />
              Edit profil
            </button>
            <button onClick={() => choose("Ganti kata sandi")}>
              <KeyRound size={17} />
              Ganti kata sandi
            </button>
            <button
              onClick={() => {
                show(false);
                logout();
              }}
            >
              <LogOut size={17} />
              Keluar dari akun
            </button>
          </div>
        )}
        {saved && (
          <div role="status" className="profileSaved">
            <Check size={16} />
            Profil diperbarui
          </div>
        )}
      </div>
      {action && (
        <FormDialog title={action} busy={saving} onClose={() => setAction("")}>
          <form onSubmit={submit}>
            <header>
              <h2>{action}</h2>
              <button
                type="button"
                disabled={saving}
                className="plain"
                aria-label="Tutup"
                onClick={() => setAction("")}
              >
                <X size={18} />
              </button>
            </header>
            <p>
              @{user.username} · {role}
            </p>
            {password ? (
              <>
                <input
                  type="hidden"
                  name="username"
                  value={user.username}
                  autoComplete="username"
                />
                <label>
                  Kata sandi saat ini
                  <input
                    name="currentPassword"
                    type="password"
                    required
                    autoComplete="current-password"
                  />
                </label>
                <label>
                  Kata sandi baru
                  <input
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    required
                  />
                </label>
                <label>
                  Konfirmasi kata sandi
                  <input
                    name="repeat"
                    type="password"
                    autoComplete="new-password"
                    required
                  />
                </label>
                <small>
                  Minimal 8 karakter, maksimal 72 byte. Setelah disimpan, semua
                  sesi akun ini akan berakhir.
                </small>
              </>
            ) : (
              <>
                <label>
                  Nama lengkap
                  <input
                    name="fullName"
                    defaultValue={user.fullName}
                    required
                    maxLength={100}
                  />
                </label>
                <label>
                  Email (opsional)
                  <input
                    type="email"
                    name="email"
                    defaultValue={user.email || ""}
                    maxLength={160}
                  />
                </label>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="formActions">
              <button
                type="button"
                disabled={saving}
                className="plain"
                onClick={() => setAction("")}
              >
                Batal
              </button>
              <button disabled={saving}>
                {password ? "Simpan kata sandi" : "Simpan profil"}
              </button>
            </div>
          </form>
        </FormDialog>
      )}
    </>
  );
}
