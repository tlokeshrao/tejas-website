import type { CSSProperties, PointerEventHandler } from "react";
import { SUIT_GLYPH, parseCard } from "../games/cards";

interface Props {
  id: string;
  up?: boolean;
  selected?: boolean;
  style?: CSSProperties;
  className?: string;
  onPointerDown?: PointerEventHandler<HTMLDivElement>;
  label?: string;
}

export default function PlayingCard({ id, up = true, selected, style, className = "", onPointerDown, label }: Props) {
  const c = parseCard(id);
  const cls = ["pcard", up ? (c.red ? "pcard--red" : "pcard--black") : "pcard--back", selected ? "is-selected" : "", className].join(" ");
  return (
    <div
      className={cls}
      style={style}
      onPointerDown={onPointerDown}
      role="img"
      aria-label={label ?? (up ? (c.joker ? "Joker" : `${c.rank} of ${c.suit}`) : "Face-down card")}
    >
      {up && (c.joker ? (
        <span className="pcard__joker">★<small>Joker</small></span>
      ) : (
        <>
          <span className="pcard__corner">{c.rank}<br />{SUIT_GLYPH[c.suit]}</span>
          <span className="pcard__pip">{SUIT_GLYPH[c.suit]}</span>
        </>
      ))}
    </div>
  );
}
