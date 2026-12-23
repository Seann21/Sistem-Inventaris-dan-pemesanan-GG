import React, { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";

function Depot() {
  return (
    <svg
      className="depot"
      viewBox="0 0 800 510"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="horizon" x2="0" y2="1">
          <stop stopColor="#90b1cb" stopOpacity="0" />
          <stop offset=".52" stopColor="#acc2d5" />
          <stop offset=".75" stopColor="#efcf9e" />
        </linearGradient>
        <linearGradient id="yard" x2=".45" y2="1">
          <stop stopColor="#5f83a1" />
          <stop offset="1" stopColor="#1a3553" />
        </linearGradient>
        <linearGradient id="wall" x2=".1" y2="1">
          <stop stopColor="#cbdce6" />
          <stop offset="1" stopColor="#7391b0" />
        </linearGradient>
        <pattern id="ridges" width="8" height="8" patternUnits="userSpaceOnUse">
          <path stroke="#1a4164" opacity=".22" d="M0 0v8" />
        </pattern>
        <pattern
          id="shutter"
          width="8"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <rect width="8" height="6" fill="#2b5075" />
          <path stroke="#63819c" d="M0 0h8" />
        </pattern>
      </defs>
      <path fill="url(#horizon)" d="M0 0H800V420H0z" />
      <circle cx="632" cy="165" r="55" fill="#ffe3a8" />
      <g stroke="#f5e8cb" strokeLinecap="round" opacity=".65">
        <path d="M485 158h110m-78-7h39m110 25h108m-90 8h48M190 94h98m-54-6h79M397 128h47" />
      </g>
      <path
        fill="#7895b0"
        d="M0 208 168 137 245 186 350 148 421 185 512 137 573 168 617 200 706 151 727 158 800 127V331H0Z"
      />
      <path
        fill="#4d7194"
        d="M0 209 140 185 290 230 446 180 580 218 669 192 765 173 800 177V357H0Z"
      />
      <path fill="#34597a" d="M0 244 427 224 550 248 680 210 800 192V331H0Z" />
      <g fill="#1c3c60">
        {Array.from({ length: 32 }, (_, i) => (
          <path
            key={i}
            transform={
              "translate(" +
              (445 + 12 * i) +
              " 319) scale(1 " +
              (0.45 + Math.sin(i * 43) ** 2 * 0.55) +
              ")"
            }
            d="M-20 0 0-85 19 0Z"
          />
        ))}
      </g>
      <path fill="url(#yard)" d="M0 333 800 300V510H0Z" />
      <path fill="#172e49" d="M0 351 573 304 714 321 0 454Z" />
      {[2, 1, 0].map((i) => (
        <g
          key={i}
          transform={
            "translate(" +
            (i === 0 ? -63 : i === 1 ? 205 : 416) +
            " " +
            (i === 0 ? 0 : i === 1 ? 86 : 147) +
            ") scale(" +
            (i === 0 ? 1 : i === 1 ? 0.74 : 0.55) +
            ")"
          }
        >
          <path fill="#1b3c5b" d="M0 164 160 56 314 168V333L0 372Z" />
          <path fill="url(#wall)" d="M0 174 160 68 310 174V324L0 359Z" />
          <path fill="url(#ridges)" d="M0 174 160 68 310 174V324L0 359Z" />
          <path
            fill="#365a7e"
            d="M0 174 160 68 310 174 310 186 160 92 0 194Z"
          />
          <path
            fill="#122f50"
            d="M-6 161 160 50 324 169 315 178 160 69 0 181Z"
          />
          <path stroke="#afc9df" strokeWidth="4" d="M0 157 160 50 321 166" />
          <circle
            cx="160"
            cy="141"
            r="13"
            fill="#305276"
            stroke="#d9e2e6"
            strokeWidth="4"
          />
          <g transform="matrix(1 -.066 0 1 0 0)">
            <path fill="#112e4e" d="M0 204H314L298 228H0Z" opacity=".55" />
            <path fill="#254666" d="M0 198H322V208H0Z" />
            <path stroke="#f4d197" strokeWidth="3" d="M0 205H322" />
            {[0, 1, 2].map((j) => (
              <g key={j} transform={"translate(" + (j * 91 + 20) + " 0)"}>
                <path fill="#193756" d="M0 240H76V351H0Z" />
                <path fill="url(#shutter)" d="M6 245H70V337H6Z" />
                <path stroke="#ffda87" strokeWidth="5" d="M23 224H54" />
                <path fill="#f5b853" d="M-6 304H-1V345H-6Z" />
              </g>
            ))}
            <path fill="#1a3958" d="M0 338 310 330V349L0 375Z" />
          </g>
        </g>
      ))}
      <path fill="#e6c483" d="M0 470 554 350 0 482Zm293 40 381-154-365 154Z" />
      <path
        stroke="#9db0bc"
        strokeWidth="2"
        d="M0 434 570 340M397 510 729 350"
      />
      <g transform="translate(320 266)">
        <path fill="#152f49" d="M-100 148 138 116 300 129 46 166Z" />
        <path fill="#102945" d="M5 101H276V132L10 144Z" />
        {[34, 64, 230].map((x) => (
          <g key={x}>
            <circle cx={x} cy={x === 230 ? 129 : 141} r="17" fill="#10243d" />
            <circle cx={x} cy={x === 230 ? 129 : 141} r="9" fill="#577593" />
            <circle cx={x} cy={x === 230 ? 129 : 141} r="5" fill="#193c5e" />
          </g>
        ))}
        <path fill="#d8e4eb" d="M0 0 181 7V113L0 126Z" />
        <path fill="url(#ridges)" d="M0 0 181 7V113L0 126Z" />
        <path fill="#6585a4" d="M181 7 213 3V109L181 113Z" />
        <path stroke="#285385" strokeWidth="11" d="M0 105 181 95" />
        <path stroke="#d2a257" strokeWidth="3" d="M0 114 181 104" />
        <path
          fill="#214b79"
          d="M189 114V42H236L260 82V123H250L238 108H220L207 125H189Z"
        />
        <path fill="#3e6890" d="M189 42V15H221L243 42Z" />
        <path fill="#12365d" d="M242 42H273L297 82V121L260 123V82Z" />
        <path fill="#102843" d="M201 52H231L246 80H201Z" />
        <path fill="#9cbed7" d="M250 51H272L290 80H263Z" />
        <path
          stroke="#95adc5"
          strokeWidth="3"
          d="M202 90H214M267 96H291M267 103H291"
        />
        <path stroke="#ffe39d" strokeWidth="6" d="M253 112H269M289 111H297" />
      </g>
    </svg>
  );
}

export default function Login({ submit, busy, error, notice, api }) {
  const [accounts, setAccounts] = useState([]);
  React.useEffect(() => {
    let current = true;
    api("demo-accounts")
      .then((data) => {
        if (current) setAccounts(data);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [api]);
  function fill(e, demo) {
    const form = e.currentTarget.form;
    form.elements.username.value = demo.username;
    form.elements.password.value = demo.password;
    setShown(false);
    form.querySelector(".enter").focus();
  }
  const [shown, setShown] = useState(false);
  const Visibility = shown ? EyeOff : Eye;
  return (
    <main className="access">
      <section className="scene">
        <div className="sceneCopy">
          <span>PT Gudang Garam Tbk.</span>
          <h1>
            Inventaris <em>&amp;</em>
            <br />
            Pemesanan
          </h1>
        </div>
        <Depot />
      </section>
      <div className="signin">
        <form onSubmit={submit}>
          <img
            className="wordmark"
            src="/assets/gudang-garam.png"
            alt="PT Gudang Garam Tbk."
          />
          <h2>Masuk ke gudang</h2>
          {notice ? (
            <p className="loginNotice" role="status">
              {notice}
            </p>
          ) : (
            <p>Masuk dengan akun administrator.</p>
          )}
          <label htmlFor="account">Nama pengguna</label>
          <div className="credential">
            <UserRound size={19} />
            <input
              id="account"
              name="username"
              placeholder="Masukkan nama pengguna"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
            />
          </div>
          <label htmlFor="secret">Kata sandi</label>
          <div className="credential">
            <LockKeyhole size={18} />
            <input
              id="secret"
              type={shown ? "text" : "password"}
              name="password"
              placeholder="Masukkan kata sandi"
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              aria-label={shown ? "Sembunyikan sandi" : "Tampilkan sandi"}
              aria-pressed={shown}
              onClick={() => setShown(!shown)}
            >
              <Visibility size={19} />
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="enter" disabled={busy}>
            {busy ? "Memeriksa akun…" : "Masuk"}
            <ArrowRight size={19} />
          </button>
          {accounts.length > 0 && (
            <div className="demos">
              <div>
                <strong>Akun demo</strong>
                <small>Klik untuk mengisi otomatis</small>
              </div>
              {accounts.map((d) => (
                <button
                  type="button"
                  key={d.username}
                  onClick={(e) => fill(e, d)}
                  aria-label={"Gunakan akun " + d.username}
                >
                  <span>Admin</span>
                  <code>{d.username}</code>
                  <code>{d.password}</code>
                  <ArrowRight size={15} />
                </button>
              ))}
            </div>
          )}
        </form>
      </div>
    </main>
  );
}
