import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import HomePage from "./pages/HomePage";
import ResumePage from "./pages/ResumePage";
import TravelPage from "./pages/TravelPage";
import ExtrasPage from "./pages/ExtrasPage";
import FantasyPage from "./pages/FantasyPage";
import PingPongPage from "./pages/PingPongPage";
import LeaguesPage from "./pages/fantasy/LeaguesPage";
import SeasonPage from "./pages/fantasy/SeasonPage";
import TeamPage from "./pages/fantasy/TeamPage";
import LotteryPage from "./pages/LotteryPage";
const CardsPage = lazy(() => import("./pages/CardsPage"));
const CardRoomPage = lazy(() => import("./pages/CardRoomPage"));
import ExperimentsPage from "./pages/ExperimentsPage";
const PropsLabPage = lazy(() => import("./pages/PropsLabPage"));
import NotFoundPage from "./pages/NotFoundPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <ScrollToTop />
      <Header />
      <div id="main">
        <Suspense fallback={<p className="wrap muted">Loading…</p>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/resume" element={<ResumePage />} />
          <Route path="/travel" element={<TravelPage />} />
          <Route path="/extras" element={<ExtrasPage />} />
          <Route path="/extras/fantasy" element={<FantasyPage />} />
          <Route path="/extras/fantasy/lottery" element={<LotteryPage />} />
          <Route path="/extras/fantasy/leagues" element={<LeaguesPage />} />
          <Route path="/extras/fantasy/leagues/:slug" element={<SeasonPage />} />
          <Route path="/extras/fantasy/leagues/:slug/:season" element={<SeasonPage />} />
          <Route path="/extras/fantasy/leagues/:slug/:season/:roster" element={<TeamPage />} />
          <Route path="/extras/fantasy/experiments" element={<ExperimentsPage />} />
          <Route path="/extras/fantasy/experiments/props" element={<PropsLabPage />} />
          <Route path="/extras/cards" element={<CardsPage />} />
          <Route path="/extras/cards/:code" element={<CardRoomPage />} />
          <Route path="/extras/ping-pong" element={<PingPongPage />} />
          {/* Old routes from the previous site */}
          <Route path="/things" element={<Navigate to="/extras" replace />} />
          <Route path="/now" element={<Navigate to="/" replace />} />
          <Route path="/fantasy" element={<Navigate to="/extras/fantasy" replace />} />
          <Route path="/fantasy/lottery" element={<Navigate to="/extras/fantasy/lottery" replace />} />
          <Route path="/ping-pong" element={<Navigate to="/extras/ping-pong" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
      </div>
      <Footer />
    </>
  );
}
