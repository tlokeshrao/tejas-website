import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTitle } from "../useTitle";

interface Contestant { name: string; percent: number; color: string; message: string }
interface Winner { name: string; color: string; message: string }

// Wheel slice colors, in contestant order: brick colors, each one unique because the
// winner is read from the pixel color under the pointer.
const WHEEL = ["#c91a09", "#0055bf", "#f2cd37", "#237841", "#fe8a18", "#81007b", "#36aebf", "#720e0f", "#a5ca18", "#0a3463", "#e4cd9e", "#6c6e68"];
const TOTAL_PICKS = 12;

const INITIAL_CONTESTANTS: Contestant[] = [
  { name: "Grosgab", percent: 17.3, color: WHEEL[0], message: "Anything has to be better than 2024 right?" },
  { name: "Aster", percent: 13.2, color: WHEEL[1], message: "Pay your fines" },
  { name: "Tac", percent: 12.7, color: WHEEL[2], message: "Maybe make the playoffs this year?" },
  { name: "Djez", percent: 12.2, color: WHEEL[3], message: "2026-2027 Froots Fantasy Champion!" },
  { name: "Keshav", percent: 10.7, color: WHEEL[4], message: "Welcome" },
  { name: "Pratek", percent: 9.1, color: WHEEL[5], message: "All his players are gonna be named aster anyway" },
  { name: "Rishi", percent: 7.6, color: WHEEL[6], message: "No Achane keeper this year" },
  { name: "Vinay", percent: 6.1, color: WHEEL[7], message: "Welcome." },
  { name: "Prote", percent: 4.6, color: WHEEL[8], message: "Remember Drew Brees is not in this draft!" },
  { name: "Moon", percent: 3.0, color: WHEEL[9], message: "I hate Moon." },
  { name: "Gman", percent: 2.0, color: WHEEL[10], message: "You're not getting Bijan JSN and Kyren again." },
  { name: "Boonx", percent: 1.5, color: WHEEL[11], message: "Last year's champ, last year as champ." },
];

const toHex = (rgb: [number, number, number]) => `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;

// Dark text on light bricks, white on dark ones. Neither color is in WHEEL.
const textOn = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 150 ? "#1d1c19" : "#ffffff";
};

const WHEEL_SIZE = 420;

export default function LotteryPage() {
  useTitle("Draft lottery");
  const [contestants, setContestants] = useState<Contestant[]>(INITIAL_CONTESTANTS);
  const [winner, setWinner] = useState<Winner | null>(null);
  const [winners, setWinners] = useState<{ name: string; color: string }[]>([]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [remainingSpins, setRemainingSpins] = useState(TOTAL_PICKS);
  const [rotation, setRotation] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const totalChance = useMemo(() => contestants.reduce((s, c) => s + c.percent, 0), [contestants]);
  const topChance = useMemo(() => Math.max(1, ...contestants.map((c) => c.percent)), [contestants]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = WHEEL_SIZE;
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const radius = size / 2;
    let start = -Math.PI / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(radius, radius);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.translate(-radius, -radius);

    contestants.forEach((c) => {
      const slice = (c.percent / totalChance) * 2 * Math.PI;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.moveTo(radius, radius);
      ctx.arc(radius, radius, radius, start, start + slice);
      ctx.closePath();
      ctx.fill();
      if (contestants.length > 1) {
        ctx.strokeStyle = "rgba(0, 0, 0, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Only label slices wide enough to hold the name, and keep labels upright on the left half.
      if (slice * (radius - 24) > 16) {
        const mid = start + slice / 2;
        const flip = Math.cos(mid + (rotation * Math.PI) / 180) < 0;
        ctx.save();
        ctx.translate(radius, radius);
        ctx.rotate(flip ? mid + Math.PI : mid);
        ctx.textAlign = flip ? "left" : "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = textOn(c.color);
        ctx.font = "700 15px 'DM Sans', system-ui, sans-serif";
        ctx.fillText(c.name, flip ? -(radius - 18) : radius - 18, 0);
        ctx.restore();
      }
      start += slice;
    });
    ctx.restore();
  }, [contestants, rotation, totalChance]);

  const removeContestant = (name: string) => {
    setContestants((current) => {
      const next = current.filter((c) => c.name !== name);
      const total = next.reduce((s, c) => s + c.percent, 0);
      return total === 0 ? [] : next.map((c) => ({ ...c, percent: (c.percent / total) * 100 }));
    });
  };

  // The winner is whichever slice color sits under the pointer.
  const pickWinnerByPointerColor = (): Winner | null => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx) return null;
    const x = Math.floor(canvas.width / 2);
    for (let y = 2; y < canvas.height; y += 1) {
      const px = ctx.getImageData(x, y, 1, 1).data;
      const hex = toHex([px[0], px[1], px[2]]);
      const hit = contestants.find((c) => c.color.toLowerCase() === hex.toLowerCase());
      if (hit) return { name: hit.name, color: hit.color, message: hit.message };
    }
    return null;
  };

  const spinWheel = () => {
    if (isSpinning || remainingSpins <= 0 || contestants.length === 0) return;
    setIsSpinning(true);
    setWinner(null);

    const duration = 10000 + Math.random() * 5000;
    const startTime = performance.now();
    const startRotation = rotation;
    const spinSpeed = 720;

    const animate = (t: number) => {
      const progress = Math.min((t - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setRotation(startRotation + eased * spinSpeed * (duration / 1000));
      if (progress < 1) {
        requestAnimationFrame(animate);
        return;
      }
      const selected = pickWinnerByPointerColor();
      if (selected) {
        setWinner(selected);
        setWinners((cur) => [...cur, { name: selected.name, color: selected.color }]);
        setRemainingSpins((cur) => cur - 1);
        setShowModal(true);
      }
      setIsSpinning(false);
    };
    requestAnimationFrame(animate);
  };

  const resetWheel = () => {
    setContestants(INITIAL_CONTESTANTS);
    setWinner(null);
    setWinners([]);
    setIsSpinning(false);
    setRemainingSpins(TOTAL_PICKS);
    setRotation(0);
    setShowModal(false);
  };

  const closeModal = () => {
    setShowModal(false);
    if (winner) removeContestant(winner.name);
  };

  useEffect(() => {
    if (!showModal) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const done = remainingSpins <= 0;
  const pickNumber = TOTAL_PICKS - remainingSpins + 1;

  return (
    <main className="wrap page lotto-page">
      <header className="page-head page-head--row">
        <div>
          <p className="eyebrow"><Link to="/extras">Extras</Link> / <Link to="/extras/fantasy">Fantasy Football</Link> / Lottery</p>
          <h1>Draft lottery</h1>
          <p className="lede">Twelve spins set the draft order. Each winner comes off the wheel, and everyone else's odds go up.</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={resetWheel} disabled={isSpinning}>Start over</button>
      </header>

      <div className="lottery">
        <section className="lottery__stage" aria-label="Wheel">
          <div className={`wheel${isSpinning ? " is-spinning" : ""}`}>
            <div className="wheel__pointer" aria-hidden="true" />
            <canvas ref={canvasRef} aria-label="Lottery wheel" />
            <div className="wheel__hub" aria-hidden="true"><span /></div>
          </div>
          <p className="lottery__status" aria-live="polite">
            {done ? "All twelve picks are in." : isSpinning ? `Spinning for pick ${pickNumber}…` : `Up next: pick ${pickNumber} of ${TOTAL_PICKS}`}
          </p>
          <button type="button" className="btn btn--big" onClick={spinWheel} disabled={isSpinning || done || contestants.length === 0}>
            {done ? "Draft order set" : isSpinning ? "Spinning…" : "Spin the wheel"}
          </button>
        </section>

        <section className="card lottery__board">
          <h2 className="h3">Draft order</h2>
          <ol className="slots">
            {Array.from({ length: TOTAL_PICKS }, (_, i) => {
              const p = winners[i];
              const next = !p && i === winners.length && !done;
              return (
                <li key={i} className={`slot${p ? " is-filled" : ""}${next ? " is-next" : ""}`}>
                  <span className="slot__n">{i + 1}</span>
                  {p ? (
                    <>
                      <span className="swatch" style={{ background: p.color }} />
                      <span className="slot__name">{p.name}</span>
                    </>
                  ) : (
                    <span className="slot__empty">{next ? (isSpinning ? "On the clock…" : "Next up") : "Open"}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section className="card lottery__odds">
          <h2 className="h3">Still on the wheel <span className="count">{contestants.length}</span></h2>
          {contestants.length ? (
            <ul className="odds">
              {contestants.map((c) => (
                <li key={c.name} className="odds__row">
                  <span className="swatch" style={{ background: c.color }} />
                  <span className="odds__name">{c.name}</span>
                  <span className="odds__pct">{c.percent.toFixed(1)}%</span>
                  <span className="odds__bar" aria-hidden="true">
                    <i style={{ width: `${(c.percent / topChance) * 100}%`, background: c.color }} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Everyone has a pick. Good luck this season.</p>
          )}
        </section>
      </div>

      {showModal && winner && (
        <div className="modal" onClick={closeModal} role="dialog" aria-modal="true" aria-label="Winner">
          <div className="card modal__box" onClick={(e) => e.stopPropagation()}>
            <div className="modal__brick" style={{ background: winner.color }} aria-hidden="true">
              <span /><span />
            </div>
            <p className="eyebrow">Pick {winners.length}</p>
            <div className="modal__name">{winner.name}</div>
            <p className="modal__msg">“{winner.message}”</p>
            <button type="button" className="btn" onClick={closeModal} autoFocus>Lock it in</button>
          </div>
        </div>
      )}
    </main>
  );
}
