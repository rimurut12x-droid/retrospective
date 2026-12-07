import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "./styles.css";
import Lobby from "./pages/Lobby";
import Create from "./pages/Create";
import Gallery from "./pages/Gallery";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          Retrospective<span className="brand-dot">.</span>
        </Link>
        <nav>
          <Link to="/">Lobby</Link>
          <Link to="/new" className="btn btn-small">Curate my year</Link>
        </nav>
      </header>
      <main>{children}</main>
      <footer className="footer">
        <p>
          Retrospective stores the moments you hang, the curated exhibition and guestbook notes in Netlify Database so your show stays on the wall.
          Exhibitions are unlisted unless you choose to show them in the lobby. Don't hang anything you wouldn't put on a gallery wall. Curation is
          written by AI through Netlify AI Gateway. Delete your exhibition from its owner view at any time.
        </p>
        <p className="mono">Built for Netlify Unwrapped 2026 · Netlify Database + Netlify AI Gateway</p>
      </footer>
    </>
  );
}

function NotFound() {
  return (
    <section className="wrap center pad">
      <p className="eyebrow">Gallery closed</p>
      <h1>Nothing hangs here.</h1>
      <Link className="btn" to="/">Back to the lobby</Link>
    </section>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Shell>
        <Routes>
          <Route path="/" element={<Lobby />} />
          <Route path="/new" element={<Create />} />
          <Route path="/x/:slug" element={<Gallery />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
    </BrowserRouter>
  </StrictMode>,
);
