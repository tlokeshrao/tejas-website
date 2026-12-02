// Decorative hero: a small wall of bricks that drops into place on load.
// Brick widths are in studs. Rows are offset like real masonry.
const ROWS: { w: number; c: "red" | "blue" | "yellow" | "green" | "grey" }[][] = [
  [{ w: 2, c: "yellow" }, { w: 4, c: "red" }, { w: 2, c: "blue" }],
  [{ w: 3, c: "blue" }, { w: 2, c: "green" }, { w: 3, c: "yellow" }],
  [{ w: 2, c: "red" }, { w: 2, c: "grey" }, { w: 4, c: "green" }],
  [{ w: 4, c: "yellow" }, { w: 2, c: "red" }, { w: 2, c: "blue" }],
];

export default function BrickStack() {
  let i = 0;
  return (
    <div className="bricks" aria-hidden="true">
      {ROWS.map((row, r) => (
        <div className="bricks__row" key={r}>
          {row.map((b, k) => {
            const delay = i++ * 90;
            return (
              <div key={k} className={`brick brick--${b.c}`} style={{ ["--w" as string]: b.w, animationDelay: `${delay}ms` }}>
                {Array.from({ length: b.w }).map((_, s) => <span className="stud" key={s} />)}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
