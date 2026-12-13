// Cards on the Extras page. Add an entry to add a card.

export interface Extra {
  title: string;
  blurb: string;
  /** Internal path ("/extras/fantasy") or full URL */
  to: string;
  status?: "new" | "live" | "in progress";
  color: "red" | "blue" | "yellow" | "green";
}

export const extras: Extra[] = [
  {
    title: "Fantasy Football",
    blurb: "The league page, with the draft lottery inside.",
    to: "/extras/fantasy",
    status: "live",
    color: "blue",
  },
  {
    title: "Ping Pong Challenge",
    blurb: "Think you can take me? Pick a time and a place.",
    to: "/extras/ping-pong",
    status: "live",
    color: "red",
  },
  {
    title: "Card Games",
    blurb: "Start a table, share the code, and play cards with friends in real time.",
    to: "/extras/cards",
    status: "new",
    color: "green",
  },
];
