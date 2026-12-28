import { useEffect, useState } from "react";
import { GLOSSARY_TERMS, type AccessibilityState, type FontFamilyOption, type ThemeOption } from "../utils/accessibility";
import { Icon } from "./Icons";

interface AccessibilityPopoverProps {
  open: boolean;
  onClose: () => void;
  state: AccessibilityState;
  update: (patch: Partial<AccessibilityState>) => void;
  onReset: () => void;
  isSpeaking: boolean;
  isPaused: boolean;
  onPlaySpeech: () => void;
  onPauseSpeech: () => void;
  onStopSpeech: () => void;
}

export function AccessibilityPopover({
  open,
  onClose,
  state,
  update,
  onReset,
  isSpeaking,
  isPaused,
  onPlaySpeech,
  onPauseSpeech,
  onStopSpeech,
}: AccessibilityPopoverProps) {
  const [showGlossary, setShowGlossary] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) {
      setShowGlossary(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filteredTerms = q
    ? GLOSSARY_TERMS.filter(
        (item) =>
          item.term.toLowerCase().includes(q) ||
          item.definition.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q),
      )
    : GLOSSARY_TERMS;

  return (
    <div
      className="a11y-popover"
      role="dialog"
      aria-label="Accessibility settings"
    >
      <div className="a11y-popover-head">
        <div>
          <strong>Accessibility</strong>
          <span>Display &amp; reading tools</span>
        </div>
        <div className="a11y-popover-head-actions">
          <button
            type="button"
            className="a11y-text-btn"
            onClick={() => setShowGlossary((prev) => !prev)}
          >
            {showGlossary ? "← Settings" : "A–Z Glossary"}
          </button>
          <button
            type="button"
            className="a11y-icon-close"
            onClick={onClose}
            aria-label="Close accessibility menu"
          >
            ✕
          </button>
        </div>
      </div>

      {showGlossary ? (
        <div className="a11y-popover-glossary">
          <input
            type="search"
            className="a11y-popover-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search terms (e.g., TF-IDF, WCAG)..."
            aria-label="Search glossary terms"
            autoFocus
          />
          <div className="a11y-popover-glossary-list">
            {filteredTerms.length === 0 ? (
              <p className="a11y-empty">No matching terms found.</p>
            ) : (
              filteredTerms.map((item) => (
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
      ) : (
        <div className="a11y-popover-body">
          {/* Text size */}
          <div className="setting-row">
            <span>Text size</span>
            <div className="stepper">
              <button
                type="button"
                onClick={() => update({ fontScale: Math.max(85, state.fontScale - 10) })}
                disabled={state.fontScale <= 85}
                aria-label="Decrease text size"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => update({ fontScale: 100 })}
                title="Reset text size"
                className="stepper-val"
              >
                {state.fontScale}%
              </button>
              <button
                type="button"
                onClick={() => update({ fontScale: Math.min(140, state.fontScale + 10) })}
                disabled={state.fontScale >= 140}
                aria-label="Increase text size"
              >
                A+
              </button>
            </div>
          </div>

          {/* Font style */}
          <div className="setting-row">
            <label htmlFor="pop-font">Font style</label>
            <select
              id="pop-font"
              className="a11y-pop-select"
              value={state.fontFamily}
              onChange={(e) => update({ fontFamily: e.target.value as FontFamilyOption })}
            >
              <option value="default">Default</option>
              <option value="arial">Arial</option>
              <option value="dyslexia">Dyslexia-friendly</option>
            </select>
          </div>

          {/* Theme */}
          <div className="setting-row">
            <label htmlFor="pop-theme">Color theme</label>
            <select
              id="pop-theme"
              className="a11y-pop-select"
              value={state.theme}
              onChange={(e) => update({ theme: e.target.value as ThemeOption })}
            >
              <option value="light">Light</option>
              <option value="dark">Dark mode</option>
              <option value="contrast">High contrast</option>
              <option value="sepia">Soft sepia</option>
              <option value="yellow-black">Yellow on black</option>
            </select>
          </div>

          {/* Toggles */}
          <label className="setting-row">
            <span>Reading ruler</span>
            <input
              type="checkbox"
              checked={state.readingRuler}
              onChange={(e) => update({ readingRuler: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>Screen mask</span>
            <input
              type="checkbox"
              checked={state.screenMask}
              onChange={(e) => update({ screenMask: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>Large cursor</span>
            <input
              type="checkbox"
              checked={state.largeCursor}
              onChange={(e) => update({ largeCursor: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>Highlight links &amp; buttons</span>
            <input
              type="checkbox"
              checked={state.highlightLinks}
              onChange={(e) => update({ highlightLinks: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>Extra text spacing</span>
            <input
              type="checkbox"
              checked={state.textSpacing}
              onChange={(e) => update({ textSpacing: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>Simplified mode</span>
            <input
              type="checkbox"
              checked={state.simpleMode}
              onChange={(e) => update({ simpleMode: e.target.checked })}
            />
          </label>

          {/* Read aloud */}
          <div className="a11y-popover-speech">
            <div className="a11y-popover-speech-row">
              <button
                type="button"
                className="read-button"
                style={{ marginTop: 0, flex: 1 }}
                onClick={isSpeaking && !isPaused ? onPauseSpeech : onPlaySpeech}
              >
                <Icon name="volume" /> {isSpeaking && !isPaused ? "Pause reading" : "Read aloud"}
              </button>
              {isSpeaking && (
                <button type="button" className="secondary-button" onClick={onStopSpeech}>
                  Stop
                </button>
              )}
            </div>
            <div className="a11y-popover-foot">
              <label className="a11y-speed-label">
                <span>Speed</span>
                <select
                  className="a11y-pop-select"
                  value={state.speechRate}
                  onChange={(e) => update({ speechRate: Number(e.target.value) })}
                >
                  <option value={0.75}>0.75x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                </select>
              </label>
              <button type="button" className="text-button" onClick={onReset}>
                Reset all
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
