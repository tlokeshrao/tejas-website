import { useEffect, useState } from "react";

type Mode = "system" | "light" | "dark";

function read(): Mode {
  try {
    const v = localStorage.getItem("theme");
    if (v === "light" || v === "dark") return v;
  } catch { /* storage blocked */ }
  return "system";
}

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode>(read);

  useEffect(() => {
    const root = document.documentElement;
    if (mode === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", mode);
    try {
      if (mode === "system") localStorage.removeItem("theme");
      else localStorage.setItem("theme", mode);
    } catch { /* storage blocked */ }
  }, [mode]);

  const isDark = () =>
    mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={isDark() ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setMode(isDark() ? "light" : "dark")}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    </button>
  );
}
