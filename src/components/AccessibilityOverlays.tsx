import { useEffect, useState } from "react";
import { GLOSSARY_TERMS } from "../utils/accessibility";

export function ReadingRuler({ enabled }: { enabled: boolean }) {
  const [y, setY] = useState(240);

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: MouseEvent) => setY(e.clientY);
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      className="a11y-reading-ruler"
      style={{ top: Math.max(0, y - 18) }}
      aria-hidden="true"
    />
  );
}

export function ScreenMask({ enabled }: { enabled: boolean }) {
  const [y, setY] = useState(260);

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: MouseEvent) => setY(e.clientY);
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [enabled]);

  if (!enabled) return null;

  const bandHeight = 110;
  const topHeight = Math.max(0, y - bandHeight / 2);
  const bottomTop = topHeight + bandHeight;

  return (
    <>
      <div className="a11y-mask-panel" style={{ top: 0, height: topHeight }} aria-hidden="true" />
      <div
        className="a11y-mask-panel"
        style={{ top: bottomTop, bottom: 0 }}
        aria-hidden="true"
      />
    </>
  );
}

export function DictionaryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? GLOSSARY_TERMS.filter(
        (item) =>
          item.term.toLowerCase().includes(q) ||
          item.definition.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q),
      )
    : GLOSSARY_TERMS;

  return (
    <div
      className="a11y-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="glossary-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="a11y-modal">
        <div className="a11y-modal-header">
          <div>
            <span className="project-tag" style={{ marginBottom: 4 }}>A–Z GLOSSARY</span>
            <h2 id="glossary-title">Dictionary of Key Terms</h2>
          </div>
          <button type="button" className="secondary-button" onClick={onClose} aria-label="Close glossary">
            Close ✕
          </button>
        </div>
        <div className="a11y-modal-search">
          <label htmlFor="glossary-search" className="sr-only">Search terms</label>
          <input
            id="glossary-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search terms (e.g., TF-IDF, WCAG, Reading Ruler)..."
            autoFocus
          />
        </div>
        <div className="a11y-modal-list">
          {filtered.length === 0 ? (
            <p className="a11y-empty">No matching terms found for "{query}".</p>
          ) : (
            filtered.map((item) => (
              <div className="a11y-glossary-item" key={item.term}>
                <div className="a11y-glossary-head">
                  <strong>{item.term}</strong>
                  <span>{item.category}</span>
                </div>
                <p>{item.definition}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
