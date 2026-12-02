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
];
