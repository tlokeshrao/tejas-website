import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTitle } from "../useTitle";

interface Contestant { name: string; percent: number; color: string; message: string }
interface Winner { name: string; color: string; message: string }

// Wheel slice colors, in contestant order.
const WHEEL = ["#2a2626", "#795454", "#d51d1d", "#78085f", "#742400", "#648a91", "#999999", "#6b0a0a", "#f47400", "#000000", "#152439", "#2f8d40"];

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

export default function LotteryPage() {
  useTitle("Draft lottery");
  const [contestants, setContestants] = useState<Contestant[]>(INITIAL_CONTESTANTS);
  const [winner, setWinner] = useState<Winner | null>(null);
  const [winners, setWinners] = useState<{ name: string; color: string }[]>([]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [remainingSpins, setRemainingSpins] = useState(12);
  const [rotation, setRotation] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const totalChance = useMemo(() => contestants.reduce((s, c) => s + c.percent, 0), [contestants]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 420;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const radius = size / 2;
    let start = 0;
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

      ctx.save();
      ctx.translate(radius, radius);
      ctx.rotate(start + slice / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = "16px Arial";
      if (ctx.measureText(c.name).width < radius - 36) {
        ctx.fillText(c.name, radius - 12, 4);
      } else {
        ctx.beginPath();
        ctx.moveTo(radius - 10, 0);
        ctx.lineTo(radius - 28, -10);
        ctx.lineTo(radius - 28, 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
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
    for (let y = 31; y < canvas.height; y += 1) {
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
    setRemainingSpins(12);
    setRotation(0);
    setShowModal(false);
  };

  const closeModal = () => {
    setShowModal(false);
    if (winner) removeContestant(winner.name);
  };

  return (
    <main className="wrap page">
      <header className="page-head page-head--row">
        <div>
          <p className="eyebrow"><Link to="/extras">Extras</Link> / <Link to="/extras/fantasy">Fantasy Football</Link> / Lottery</p>
          <h1>Welcome to the 2026 Fantasy Draft</h1>
        </div>
        <button type="button" className="btn btn--ghost" onClick={resetWheel}>Reset draft</button>
      </header>

      <div className="lottery">
        <section className="card">
          <h2 className="h3">Remaining contestants</h2>
          <ul className="plain">
            {contestants.map((c) => (
              <li key={c.name}>{c.name} <span className="muted">· {c.percent.toFixed(1)}% chance</span></li>
            ))}
          </ul>
        </section>

        <section className="lottery__wheel">
          <div className="wheel">
            <canvas ref={canvasRef} aria-label="Lottery wheel" />
            <div className="wheel__pointer" />
          </div>
          <button type="button" className="btn" onClick={spinWheel} disabled={isSpinning || remainingSpins <= 0}>
            {remainingSpins <= 0 ? "Draft complete" : isSpinning ? "Spinning…" : "Spin the wheel"}
          </button>
          <p className="muted">Spins remaining: {remainingSpins}</p>
        </section>

        <section className="card">
          <h2 className="h3">Draft order</h2>
          <ol className="plain order">
            {winners.length ? (
              winners.map((p, i) => (
                <li key={`${p.name}-${i}`}><span className="order__n">{i + 1}</span>{p.name}</li>
              ))
            ) : (
              <li className="muted">Lottery not started yet</li>
            )}
          </ol>
        </section>
      </div>

      {showModal && winner && (
        <div className="modal" onClick={closeModal} role="dialog" aria-modal="true" aria-label="Winner">
          <div className="card modal__box" onClick={(e) => e.stopPropagation()}>
            <p className="eyebrow">The winner is…</p>
            <div className="modal__name" style={{ color: winner.color === "#000000" ? "var(--fg)" : winner.color }}>{winner.name}</div>
            <p>{winner.message}</p>
            <button type="button" className="btn" onClick={closeModal} autoFocus>Close</button>
          </div>
        </div>
      )}
    </main>
  );
}
