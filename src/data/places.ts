// Travel places. To add a trip, add one line here.
//
// To add photos for a place, drop image files (jpg, png, webp) into
// src/assets/travel/<code>/, e.g. src/assets/travel/MEX/street.jpg.
// They show up automatically when that place is clicked on the map.

export interface Place {
  code: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  /** Optional, shown in the place card: "Mar 2025" */
  when?: string;
  /** Optional one-liner shown in the place card */
  note?: string;
}

export const places: Place[] = [
  { code: "IAD", name: "Washington D.C.", country: "USA", lat: 38.95, lng: -77.46 },
  { code: "ATL", name: "Atlanta", country: "USA", lat: 33.64, lng: -84.43 },
  { code: "DEN", name: "Denver", country: "USA", lat: 39.86, lng: -104.67 },
  { code: "JFK", name: "New York", country: "USA", lat: 40.64, lng: -73.78 },
  { code: "SAT", name: "San Antonio", country: "USA", lat: 29.53, lng: -98.47 },
  { code: "SFO", name: "San Francisco", country: "USA", lat: 37.62, lng: -122.38 },
  { code: "SAV", name: "Savannah", country: "USA", lat: 32.13, lng: -81.2 },
  { code: "CHS", name: "Charleston", country: "USA", lat: 32.9, lng: -80.04 },
  { code: "MQI", name: "Outer Banks", country: "USA", lat: 35.96, lng: -75.62 },
  { code: "AUS", name: "Austin", country: "USA", lat: 30.19, lng: -97.67 },
  { code: "MSY", name: "New Orleans", country: "USA", lat: 29.99, lng: -90.26 },
  { code: "STT", name: "St. Thomas", country: "USVI", lat: 18.34, lng: -64.97 },
  { code: "PUJ", name: "Punta Cana", country: "Dominican Republic", lat: 18.57, lng: -68.37 },
  { code: "YYZ", name: "Toronto", country: "Canada", lat: 43.68, lng: -79.63 },
  { code: "YUL", name: "Montreal", country: "Canada", lat: 45.47, lng: -73.74 },
  { code: "YQB", name: "Quebec City", country: "Canada", lat: 46.79, lng: -71.39 },
  { code: "LIS", name: "Lisbon", country: "Portugal", lat: 38.78, lng: -9.14 },
  { code: "BCN", name: "Barcelona", country: "Spain", lat: 41.3, lng: 2.08 },
  { code: "GRX", name: "Granada", country: "Spain", lat: 37.19, lng: -3.78 },
  { code: "COR", name: "Córdoba", country: "Spain", lat: 37.89, lng: -4.77 },
  { code: "SVQ", name: "Seville", country: "Spain", lat: 37.38, lng: -5.99 },
  { code: "LHR", name: "London", country: "UK", lat: 51.47, lng: -0.45 },
  { code: "CDG", name: "Paris", country: "France", lat: 49.01, lng: 2.55 },
  { code: "KEF", name: "Reykjavik", country: "Iceland", lat: 64.15, lng: -21.94 },
  { code: "NRT", name: "Tokyo", country: "Japan", lat: 35.77, lng: 140.39 },
  { code: "UKY", name: "Kyoto", country: "Japan", lat: 35.01, lng: 135.77 },
  { code: "KIX", name: "Osaka", country: "Japan", lat: 34.69, lng: 135.5 },
  { code: "NRA", name: "Nara", country: "Japan", lat: 34.69, lng: 135.8 },
  { code: "LIM", name: "Lima", country: "Peru", lat: -12.02, lng: -77.11 },
  { code: "CUZ", name: "Cusco", country: "Peru", lat: -13.54, lng: -71.94 },
  { code: "MEX", name: "Mexico City", country: "Mexico", lat: 19.44, lng: -99.07 },
];

// Photos are discovered by folder name (the place code).
const photoModules = import.meta.glob("../assets/travel/*/*.{jpg,jpeg,png,webp,avif}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

export function photosFor(code: string): { src: string; alt: string }[] {
  return Object.entries(photoModules)
    .filter(([path]) => path.split("/").slice(-2, -1)[0] === code)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, src]) => ({ src, alt: `${path.split("/").pop()?.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ")}` }));
}
