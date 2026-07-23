import { useState, useEffect, useMemo } from "react";

/* ---------- utilidades de fecha ---------- */

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

function addMonths(date, months) {
  const d = new Date(date.getTime());
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const daysInTarget = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, daysInTarget));
  return d;
}

function startOfDay(date) {
  const d = new Date(date.getTime());
  d.setHours(0, 0, 0, 0);
  return d;
}

function sameDay(a, b) {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

function monthsElapsed(start, now) {
  const s = startOfDay(start);
  const n = startOfDay(now);
  let months = (n.getFullYear() - s.getFullYear()) * 12 + (n.getMonth() - s.getMonth());
  if (addMonths(s, months) > n) months -= 1;
  return Math.max(0, months);
}

function fmt(date) {
  return `${date.getDate()} de ${MESES[date.getMonth()]} de ${date.getFullYear()}`;
}

/* ---------- geometria de la luna ---------- */
/* f: 0 (luna nueva) -> 1 (luna llena), creciente */
function moonPath(cx, cy, r, f) {
  const clamped = Math.max(0, Math.min(1, f));
  const rx = r * Math.abs(1 - 2 * clamped);
  const sweep = clamped < 0.5 ? 0 : 1;
  return `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweep} ${cx} ${cy - r} Z`;
}

/* ---------- almacenamiento local ---------- */

const STORAGE_KEY = "aniversario-lunar-v1";

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      startDate: parsed.startDate ? new Date(parsed.startDate) : null,
      name1: parsed.name1 || null,
      name2: parsed.name2 || null,
    };
  } catch {
    return null;
  }
}

function saveData(startDate, name1, name2) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ startDate: startDate.toISOString(), name1, name2 })
    );
  } catch {
    /* almacenamiento no disponible, se ignora silenciosamente */
  }
}

const LAST_NOTIFIED_KEY = "aniversario-lunar-last-notified";

function getLastNotified() {
  try {
    return localStorage.getItem(LAST_NOTIFIED_KEY);
  } catch {
    return null;
  }
}

function setLastNotified(dateKey) {
  try {
    localStorage.setItem(LAST_NOTIFIED_KEY, dateKey);
  } catch {
    /* se ignora si no hay almacenamiento disponible */
  }
}

function dateKey(date) {
  return startOfDay(date).toISOString().slice(0, 10);
}

/* ---------- componente principal ---------- */

export default function App() {
  const saved = useMemo(loadSaved, []);

  const [now, setNow] = useState(new Date());
  const [startDate, setStartDate] = useState(() => saved?.startDate || addMonths(new Date(), -3));
  const [name1, setName1] = useState(() => saved?.name1 || "Alex");
  const [name2, setName2] = useState(() => saved?.name2 || "Sam");
  const [showSettings, setShowSettings] = useState(!saved);
  const [preview, setPreview] = useState(false);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    saveData(startDate, name1, name2);
  }, [startDate, name1, name2]);

  const months = useMemo(() => monthsElapsed(startDate, now), [startDate, now]);
  const lastAnniv = useMemo(() => addMonths(startDate, months), [startDate, months]);
  const nextAnniv = useMemo(() => addMonths(startDate, months + 1), [startDate, months]);

  const isCelebratingReal = months >= 1 && sameDay(now, lastAnniv);
  const isCelebrating = isCelebratingReal || preview;

  function requestNotifications() {
    if (typeof Notification === "undefined") return;
    Notification.requestPermission().then((result) => setNotifPermission(result));
  }

  useEffect(() => {
    if (!isCelebratingReal) return;
    if (notifPermission !== "granted") return;
    if (typeof Notification === "undefined") return;

    const today = dateKey(now);
    if (getLastNotified() === today) return;

    const notif = new Notification(`🌕 ¡Un mes más, ${name1} y ${name2}!`, {
      body: `Hoy se cumple el mes número ${months}. La luna está llena otra vez.`,
      tag: "aniversario-lunar",
    });
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
    setLastNotified(today);
  }, [isCelebratingReal, notifPermission, now, months, name1, name2]);

  const progress = isCelebrating
    ? 1
    : Math.min(1, Math.max(0, (now - lastAnniv) / (nextAnniv - lastAnniv)));

  const daysLeft = Math.max(0, Math.ceil((nextAnniv - startOfDay(now)) / 86400000));

  const stars = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        top: Math.random() * 100,
        left: Math.random() * 100,
        size: Math.random() * 1.6 + 0.6,
        delay: Math.random() * 5,
        dur: Math.random() * 3 + 2.5,
      })),
    []
  );

  const confetti = useMemo(() => {
    if (!isCelebrating) return [];
    const colors = ["#F4CD7C", "#F0A8C0", "#B7ADD9", "#FFE9B3", "#8FD9C4"];
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      color: colors[i % colors.length],
      tx: Math.round((Math.random() - 0.5) * 620),
      ty: Math.round(280 + Math.random() * 260),
      rot: Math.round(Math.random() * 720 - 360),
      delay: (Math.random() * 0.7).toFixed(2),
      left: 50 + (Math.random() - 0.5) * 30,
      size: Math.round(6 + Math.random() * 6),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCelebrating, months]);

  const monthList = useMemo(
    () => Array.from({ length: months }, (_, i) => addMonths(startDate, i + 1)),
    [startDate, months]
  );

  const monthsByYear = useMemo(() => {
    const groups = {};
    monthList.forEach((d, idx) => {
      const yearIndex = Math.floor(idx / 12) + 1;
      if (!groups[yearIndex]) groups[yearIndex] = [];
      groups[yearIndex].push({ date: d, count: idx + 1 });
    });
    return groups;
  }, [monthList]);

  const R = 88;
  const CX = 110;
  const CY = 110;
  const lit = moonPath(CX, CY, R, progress);
  const glowStrength = 18 + progress * 46;

  return (
    <div style={styles.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Jost:wght@300;400;500;600&display=swap');

        * { box-sizing: border-box; }
        html, body, #root { margin: 0; padding: 0; min-height: 100%; }

        .al-star {
          position: absolute;
          background: #F5EFE6;
          border-radius: 50%;
          animation: al-twinkle var(--dur) ease-in-out infinite;
          animation-delay: var(--delay);
        }
        @keyframes al-twinkle {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.9; }
        }

        .al-moon-svg {
          filter: drop-shadow(0 0 var(--glow) rgba(244, 205, 124, 0.55));
          transition: filter 1.2s ease;
        }

        .al-trail-chip {
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }
        .al-trail-chip:hover {
          transform: translateY(-4px) scale(1.08);
        }

        .al-settings-btn, .al-preview-btn, .al-save-btn {
          cursor: pointer;
          transition: transform 0.15s ease, background 0.2s ease;
        }
        .al-settings-btn:hover, .al-preview-btn:hover, .al-save-btn:hover {
          transform: translateY(-1px);
        }
        .al-settings-btn:active, .al-preview-btn:active, .al-save-btn:active {
          transform: scale(0.96);
        }

        .al-confetti {
          position: absolute;
          top: 40%;
          left: 50%;
          border-radius: 2px;
          opacity: 0;
          animation: al-burst 2.1s cubic-bezier(0.15, 0.7, 0.3, 1) forwards;
          animation-delay: var(--delay);
        }
        @keyframes al-burst {
          0% { transform: translate(-50%, -50%) rotate(0deg); opacity: 1; }
          100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) rotate(var(--rot)); opacity: 0; }
        }

        @keyframes al-fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .al-fade-in { animation: al-fade-in 0.9s ease both; }

        .al-input {
          background: rgba(245, 239, 230, 0.06);
          border: 1px solid rgba(183, 173, 217, 0.35);
          color: #F5EFE6;
          border-radius: 8px;
          padding: 8px 10px;
          font-family: 'Jost', sans-serif;
          font-size: 14px;
          width: 100%;
        }
        .al-input:focus {
          outline: none;
          border-color: #F4CD7C;
        }

        @media (prefers-reduced-motion: reduce) {
          .al-star, .al-confetti, .al-fade-in { animation: none !important; }
        }

        @media (max-width: 560px) {
          .al-title { font-size: 34px !important; }
          .al-count { font-size: 58px !important; }
        }
      `}</style>

      <div style={styles.starsLayer}>
        {stars.map((s) => (
          <span
            key={s.id}
            className="al-star"
            style={{
              top: `${s.top}%`,
              left: `${s.left}%`,
              width: s.size,
              height: s.size,
              "--delay": `${s.delay}s`,
              "--dur": `${s.dur}s`,
            }}
          />
        ))}
      </div>

      {isCelebrating && (
        <div style={styles.confettiLayer} aria-hidden="true">
          {confetti.map((c) => (
            <span
              key={c.id}
              className="al-confetti"
              style={{
                left: `${c.left}%`,
                width: c.size,
                height: c.size * 1.7,
                background: c.color,
                "--tx": `${c.tx}px`,
                "--ty": `${c.ty}px`,
                "--rot": `${c.rot}deg`,
                "--delay": `${c.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      <button
        className="al-settings-btn"
        onClick={() => setShowSettings((v) => !v)}
        style={styles.settingsBtn}
        aria-label="Ajustar fecha y nombres"
      >
        ⚙
      </button>

      {showSettings && (
        <div style={styles.settingsPanel} className="al-fade-in">
          <p style={styles.settingsLabel}>Fecha de inicio</p>
          <input
            className="al-input"
            type="date"
            value={startDate.toISOString().slice(0, 10)}
            onChange={(e) => {
              const [y, m, d] = e.target.value.split("-").map(Number);
              if (y && m && d) setStartDate(new Date(y, m - 1, d));
            }}
          />
          <p style={styles.settingsLabel}>Nombre 1</p>
          <input
            className="al-input"
            type="text"
            value={name1}
            onChange={(e) => setName1(e.target.value)}
            maxLength={20}
          />
          <p style={styles.settingsLabel}>Nombre 2</p>
          <input
            className="al-input"
            type="text"
            value={name2}
            onChange={(e) => setName2(e.target.value)}
            maxLength={20}
          />
          <p style={styles.settingsLabel}>Notificaciones</p>
          {notifPermission === "granted" && (
            <p style={styles.notifStatus}>🔔 activadas</p>
          )}
          {notifPermission === "denied" && (
            <p style={styles.notifStatus}>
              bloqueadas — actívalas en los ajustes de tu navegador para este sitio
            </p>
          )}
          {notifPermission === "unsupported" && (
            <p style={styles.notifStatus}>no disponibles en este navegador</p>
          )}
          {notifPermission === "default" && (
            <button
              className="al-save-btn"
              style={{ ...styles.saveBtn, background: "transparent", color: "#F4CD7C", border: "1px solid rgba(244,205,124,0.4)" }}
              onClick={requestNotifications}
            >
              🔔 Activar avisos
            </button>
          )}
          <button
            className="al-save-btn"
            style={styles.saveBtn}
            onClick={() => setShowSettings(false)}
          >
            Guardar
          </button>
        </div>
      )}

      <div style={styles.container}>
        <p style={styles.eyebrow}>diario lunar de aniversario</p>
        <h1 className="al-title" style={styles.coupleNames}>
          {name1} <span style={styles.amp}>&amp;</span> {name2}
        </h1>

        <div style={styles.moonWrap}>
          <svg
            className="al-moon-svg"
            width="220"
            height="220"
            viewBox="0 0 220 220"
            style={{ "--glow": `${glowStrength}px` }}
          >
            <defs>
              <radialGradient id="litGrad" cx="35%" cy="35%" r="75%">
                <stop offset="0%" stopColor="#FFF3D0" />
                <stop offset="100%" stopColor="#F4CD7C" />
              </radialGradient>
              <radialGradient id="shadowGrad" cx="50%" cy="50%" r="60%">
                <stop offset="0%" stopColor="#232852" />
                <stop offset="100%" stopColor="#141834" />
              </radialGradient>
            </defs>
            <circle cx={CX} cy={CY} r={R} fill="url(#shadowGrad)" />
            <path d={lit} fill="url(#litGrad)" />
            <circle cx={82} cy={78} r={7} fill="#141834" opacity={0.12 + progress * 0.12} />
            <circle cx={128} cy={100} r={4.5} fill="#141834" opacity={0.1 + progress * 0.1} />
            <circle cx={100} cy={140} r={5.5} fill="#141834" opacity={0.1 + progress * 0.1} />
          </svg>
        </div>

        {isCelebrating ? (
          <div style={styles.celebrateBlock} className="al-fade-in">
            <p className="al-count" style={styles.countNumber}>{months}</p>
            <p style={styles.countLabel}>
              {months === 1 ? "mes juntos" : "meses juntos"} — ¡luna llena!
            </p>
            <p style={styles.celebrateMsg}>
              Hoy, {fmt(lastAnniv)}, el cielo vuelve a estar completo. Feliz mes
              número {months}, {name1} y {name2}.
            </p>
          </div>
        ) : (
          <div style={styles.countBlock}>
            <p className="al-count" style={styles.countNumber}>{months}</p>
            <p style={styles.countLabel}>
              {months === 1 ? "mes juntos" : "meses juntos"}
            </p>
            <p style={styles.countdownText}>
              faltan {daysLeft} {daysLeft === 1 ? "día" : "días"} para la
              próxima luna llena · {fmt(nextAnniv)}
            </p>
          </div>
        )}

        <button
          className="al-preview-btn"
          style={styles.previewBtn}
          onClick={() => setPreview((v) => !v)}
        >
          {preview ? "ver cuenta regresiva real" : "vista previa de la celebración"}
        </button>

        <p style={styles.sinceLine}>desde el {fmt(startDate)}</p>

        {monthList.length > 0 && (
          <div style={styles.trailSection}>
            {Object.entries(monthsByYear).map(([year, items]) => (
              <div key={year} style={styles.yearGroup}>
                <p style={styles.yearLabel}>
                  año {year}
                  <span style={styles.yearRule} />
                </p>
                <div style={styles.chipsRow}>
                  {items.map((item) => (
                    <div
                      key={item.count}
                      className="al-trail-chip"
                      style={styles.chip}
                      title={fmt(item.date)}
                    >
                      <svg width="30" height="30" viewBox="0 0 30 30">
                        <circle cx="15" cy="15" r="13" fill="#1A1E42" />
                        <circle cx="15" cy="15" r="13" fill="url(#litGrad)" />
                      </svg>
                      <span style={styles.chipLabel}>
                        {MESES[item.date.getMonth()].slice(0, 3)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- estilos ---------- */

const styles = {
  app: {
    position: "relative",
    minHeight: "100vh",
    width: "100%",
    overflow: "hidden",
    background: "linear-gradient(180deg, #0B0F24 0%, #131736 55%, #1B1F45 100%)",
    fontFamily: "'Jost', sans-serif",
    color: "#F5EFE6",
    padding: "0 0 60px",
  },
  starsLayer: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
  },
  confettiLayer: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    overflow: "hidden",
    zIndex: 5,
  },
  settingsBtn: {
    position: "absolute",
    top: 20,
    right: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: "50%",
    border: "1px solid rgba(183,173,217,0.4)",
    background: "rgba(20, 24, 52, 0.6)",
    color: "#F4CD7C",
    fontSize: 18,
  },
  settingsPanel: {
    position: "absolute",
    top: 68,
    right: 20,
    zIndex: 10,
    width: 220,
    background: "rgba(19, 23, 54, 0.92)",
    border: "1px solid rgba(183,173,217,0.3)",
    borderRadius: 12,
    padding: "16px 16px 12px",
    backdropFilter: "blur(6px)",
  },
  settingsLabel: {
    fontSize: 11,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "#B7ADD9",
    margin: "10px 0 6px",
  },
  notifStatus: {
    fontSize: 12,
    color: "#B7ADD9",
    margin: "0 0 4px",
    lineHeight: 1.4,
  },
  saveBtn: {
    marginTop: 14,
    width: "100%",
    padding: "9px 0",
    borderRadius: 8,
    border: "none",
    background: "#F4CD7C",
    color: "#171B3A",
    fontFamily: "'Jost', sans-serif",
    fontWeight: 500,
    fontSize: 13,
  },
  container: {
    position: "relative",
    zIndex: 2,
    maxWidth: 640,
    margin: "0 auto",
    padding: "56px 24px 0",
    textAlign: "center",
  },
  eyebrow: {
    fontSize: 12,
    letterSpacing: "0.22em",
    textTransform: "uppercase",
    color: "#9C8FD9",
    margin: "0 0 14px",
  },
  coupleNames: {
    fontFamily: "'Playfair Display', serif",
    fontWeight: 600,
    fontSize: "clamp(30px, 6vw, 46px)",
    margin: "0 0 34px",
    color: "#F5EFE6",
  },
  amp: {
    color: "#F4CD7C",
    fontStyle: "italic",
  },
  moonWrap: {
    display: "flex",
    justifyContent: "center",
    marginBottom: 20,
  },
  countBlock: { marginBottom: 8 },
  celebrateBlock: { marginBottom: 8 },
  countNumber: {
    fontFamily: "'Playfair Display', serif",
    fontWeight: 700,
    fontSize: "clamp(48px, 10vw, 72px)",
    margin: 0,
    lineHeight: 1,
    color: "#F4CD7C",
  },
  countLabel: {
    fontSize: 15,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#F5EFE6",
    margin: "6px 0 4px",
  },
  countdownText: {
    fontSize: 13,
    color: "#B7ADD9",
    margin: "10px 0 0",
  },
  celebrateMsg: {
    fontFamily: "'Playfair Display', serif",
    fontStyle: "italic",
    fontSize: 16,
    color: "#F0A8C0",
    maxWidth: 420,
    margin: "14px auto 0",
    lineHeight: 1.6,
  },
  previewBtn: {
    marginTop: 26,
    background: "transparent",
    border: "1px solid rgba(244,205,124,0.4)",
    color: "#F4CD7C",
    borderRadius: 999,
    padding: "9px 20px",
    fontFamily: "'Jost', sans-serif",
    fontSize: 12,
    letterSpacing: "0.04em",
  },
  sinceLine: {
    marginTop: 18,
    fontSize: 12,
    color: "#6E6A94",
  },
  trailSection: {
    marginTop: 46,
    textAlign: "left",
  },
  yearGroup: { marginBottom: 26 },
  yearLabel: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    fontSize: 11,
    letterSpacing: "0.18em",
    textTransform: "uppercase",
    color: "#9C8FD9",
    margin: "0 0 14px",
  },
  yearRule: {
    flex: 1,
    height: 1,
    background: "rgba(156,143,217,0.25)",
  },
  chipsRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 14,
  },
  chip: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
    width: 52,
  },
  chipLabel: {
    fontSize: 10,
    color: "#B7ADD9",
    textTransform: "capitalize",
  },
};
