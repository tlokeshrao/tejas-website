import { NavLink, Link } from "react-router-dom";
import SpotifyChip from "./SpotifyChip";
import ThemeToggle from "./ThemeToggle";
import SocialLinks from "./SocialLinks";
import AuthButton from "./AuthButton";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/resume", label: "Resume" },
  { to: "/travel", label: "Travel" },
  { to: "/extras", label: "Extras" },
];

export default function Header() {
  return (
    <header className="header">
      <div className="header__inner">
        <Link to="/" className="logo" aria-label="Tejas, home">
          tejas<span>.</span>
        </Link>
        <nav className="nav" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => "nav__link" + (isActive ? " is-active" : "")}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="header__right">
          <SpotifyChip />
          <SocialLinks />
          <ThemeToggle />
          <AuthButton />
        </div>
      </div>
    </header>
  );
}
