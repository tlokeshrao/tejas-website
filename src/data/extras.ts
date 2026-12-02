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
    title: "Fantasy football lottery",
    blurb: "The draft-order countdown and the spin-the-wheel lottery for the league.",
    to: "/extras/fantasy",
    status: "live",
    color: "blue",
  },
];
