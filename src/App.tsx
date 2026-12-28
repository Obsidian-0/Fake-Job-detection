import { useEffect, useRef, useState } from "react";
import { AccessibilityPopover } from "./components/AccessibilityPopover";
import { ReadingRuler, ScreenMask } from "./components/AccessibilityOverlays";
import { Icon, ShieldLogo } from "./components/Icons";
import {
  DEFAULT_ACCESSIBILITY,
  loadAccessibilityState,
  saveAccessibilityState,
  type AccessibilityState,
} from "./utils/accessibility";
import {
  analyzeJobPosting,
  DEFAULT_PORTAL_DETAILS,
  fetchPortalOptions,
  getTermTooltip,
  type AnalysisResult,
  type PortalDetails,
  type PortalOptions,
  type TermContribution,
} from "./utils/analyzer";

type Screen = "home" | "detect" | "analyzing" | "result" | "about";

const genuineSample = `Software Engineer Intern

We are looking for a Computer Science student to join our engineering team for a three-month paid internship. You will work with a mentor on internal web applications, write tests, and participate in code reviews.

Requirements:
- Currently studying Computer Science or a related field
- Basic knowledge of JavaScript and Git
- Good communication skills

Apply through our official careers page. Shortlisted candidates will be contacted by our HR team for an interview.`;

const suspiciousSample = `Data entry clerk needed. Earn $500 daily from home. Apply using the following link: http://example.com`;

export default function App() {
  const getScreenFromHash = (): Screen => {
    const route = window.location.hash.replace("#/", "");
    const screens: Screen[] = ["home", "detect", "about"];
    return screens.includes(route as Screen) ? (route as Screen) : "home";
  };

  const [screen, setScreen] = useState<Screen>(getScreenFromHash);
  const [jobText, setJobText] = useState("");
  const [usePortalDetails, setUsePortalDetails] = useState(false);
  const [portalDetails, setPortalDetails] = useState<PortalDetails>(DEFAULT_PORTAL_DETAILS);
  const [portalOptions, setPortalOptions] = useState<PortalOptions | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [nextSampleType, setNextSampleType] = useState<"genuine" | "suspicious">("genuine");
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const [a11y, setA11y] = useState<AccessibilityState>(loadAccessibilityState);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const menuWrapperRef = useRef<HTMLDivElement | null>(null);

  const updateA11y = (patch: Partial<AccessibilityState>) => {
    setA11y((prev) => ({ ...prev, ...patch }));
  };

  const resetA11y = () => {
    stopSpeech();
    setA11y(DEFAULT_ACCESSIBILITY);
  };

  useEffect(() => {
    document.documentElement.style.fontSize = `${a11y.fontScale}%`;
    saveAccessibilityState(a11y);
  }, [a11y]);

  useEffect(() => {
    if (!usePortalDetails || portalOptions) return;
    let cancelled = false;
    setOptionsError(null);
    fetchPortalOptions()
      .then((opts) => {
        if (!cancelled) setPortalOptions(opts);
      })
      .catch((err) => {
        if (!cancelled) {
          setOptionsError(err instanceof Error ? err.message : "Could not load dropdown options.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [usePortalDetails, portalOptions]);

  useEffect(() => {
    const handleRouteChange = () => {
      setScreen(getScreenFromHash());
    };
    window.addEventListener("hashchange", handleRouteChange);
    return () => window.removeEventListener("hashchange", handleRouteChange);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuWrapperRef.current && !menuWrapperRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const navigate = (nextScreen: Screen) => {
    setScreen(nextScreen);
    if (nextScreen !== "analyzing" && nextScreen !== "result") {
      window.location.hash = `/${nextScreen}`;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const analyze = async () => {
    if (!jobText.trim()) return;
    setAnalyzeError(null);
    navigate("analyzing");

    try {
      const minDelay = new Promise((resolve) => window.setTimeout(resolve, 450));
      const [analysisResult] = await Promise.all([
        analyzeJobPosting(jobText, usePortalDetails ? portalDetails : null),
        minDelay,
      ]);
      setResult(analysisResult);
      navigate("result");
    } catch (err) {
      setAnalyzeError(err instanceof Error ? err.message : "Analysis failed.");
      navigate("detect");
    }
  };

  const handleSample = () => {
    setAnalyzeError(null);
    if (nextSampleType === "genuine") {
      setJobText(genuineSample);
      setNextSampleType("suspicious");
    } else {
      setJobText(suspiciousSample);
      setNextSampleType("genuine");
    }
  };

  const reset = () => {
    setJobText("");
    setResult(null);
    setAnalyzeError(null);
    navigate("detect");
  };

  const playSpeech = () => {
    if (!("speechSynthesis" in window)) return;
    if (isSpeaking && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      return;
    }
    window.speechSynthesis.cancel();
    const text = document.querySelector("main")?.textContent?.trim() || "";
    if (!text) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = a11y.speechRate;
    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };
    setIsSpeaking(true);
    setIsPaused(false);
    window.speechSynthesis.speak(utterance);
  };

  const pauseSpeech = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  };

  const stopSpeech = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  const wrapperClasses = [
    a11y.theme === "dark" ? "dark" : "",
    a11y.theme === "contrast" ? "contrast" : "",
    a11y.theme === "sepia" ? "theme-sepia" : "",
    a11y.theme === "yellow-black" ? "theme-yellow-black" : "",
    a11y.fontFamily === "arial" ? "readable" : "",
    a11y.fontFamily === "dyslexia" ? "font-dyslexia" : "",
    a11y.textSpacing ? "extra-spacing" : "",
    a11y.highlightLinks ? "highlight-links" : "",
    a11y.largeCursor ? "large-cursor" : "",
    a11y.simpleMode ? "simple-mode" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={wrapperClasses}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <div className="site-shell">
        <header className="site-header">
          <div className="container nav-wrap">
            <button className="brand" onClick={() => navigate("home")} aria-label="FakeJob Detector home">
              <ShieldLogo />
              <span>
                FakeJob <strong>Detector</strong>
              </span>
            </button>
            <nav aria-label="Main navigation">
              <button className={screen === "home" ? "active" : ""} onClick={() => navigate("home")}>
                Home
              </button>
              <button
                className={screen === "detect" || screen === "analyzing" || screen === "result" ? "active" : ""}
                onClick={() => navigate("detect")}
              >
                Detect Fake Job
              </button>
              <button className={screen === "about" ? "active" : ""} onClick={() => navigate("about")}>
                About Project
              </button>
            </nav>

            <div className="a11y-anchor" ref={menuWrapperRef}>
              <button
                className={`settings-button ${menuOpen ? "active" : ""}`}
                onClick={() => setMenuOpen((open) => !open)}
                aria-expanded={menuOpen}
                aria-haspopup="dialog"
                aria-label="Accessibility settings"
              >
                <Icon name="settings" /> <span>Accessibility</span>
              </button>
              <AccessibilityPopover
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
                state={a11y}
                update={updateA11y}
                onReset={resetA11y}
                isSpeaking={isSpeaking}
                isPaused={isPaused}
                onPlaySpeech={playSpeech}
                onPauseSpeech={pauseSpeech}
                onStopSpeech={stopSpeech}
              />
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1}>
          {screen === "home" ? (
            <HomePage onStart={() => navigate("detect")} onAbout={() => navigate("about")} />
          ) : screen === "about" ? (
            <AboutPage />
          ) : screen === "analyzing" ? (
            <LoadingState />
          ) : screen === "result" && result ? (
            <ResultPage result={result} onReset={reset} />
          ) : (
            <DetectionPage
              jobText={jobText}
              setJobText={setJobText}
              usePortalDetails={usePortalDetails}
              setUsePortalDetails={setUsePortalDetails}
              portalDetails={portalDetails}
              setPortalDetails={setPortalDetails}
              portalOptions={portalOptions}
              optionsError={optionsError}
              analyzeError={analyzeError}
              onAnalyze={analyze}
              onClear={() => {
                setJobText("");
                setAnalyzeError(null);
              }}
              onSample={handleSample}
            />
          )}
        </main>

        <footer>
          <div className="container footer-inner">
            <div>
              <strong>FakeJob Detector</strong>
              <span>Rachna College of Engineering and Technology — ML & HCI Project</span>
            </div>
            <p>Decision-support only. Always verify employers independently. Pasted postings are not stored.</p>
          </div>
        </footer>
      </div>

      <ReadingRuler enabled={a11y.readingRuler} />
      <ScreenMask enabled={a11y.screenMask} />
    </div>
  );
}

function HomePage({ onStart, onAbout }: { onStart: () => void; onAbout: () => void }) {
  return (
    <>
      <section className="home-hero">
        <div className="container home-hero-grid">
          <div>
            <span className="project-tag">MACHINE LEARNING PROJECT</span>
            <h1>Check a job advertisement before you trust it.</h1>
            <p>
              FakeJob Detector analyzes the written content of an existing job posting and computes a risk score with
              explainable terms to support your decision.
            </p>
            <div className="hero-actions">
              <button className="primary-button" onClick={onStart}>
                Detect a Fake Job <span aria-hidden="true">→</span>
              </button>
              <button className="secondary-button" onClick={onAbout}>
                About the Project
              </button>
            </div>
            <small>No account required. Pasted postings are not stored or logged.</small>
          </div>
          <div className="hero-example decorative-block" aria-label="Example detection overview">
            <div className="example-header">
              <ShieldLogo />
              <div>
                <strong>Advertisement check</strong>
                <span>Text classification preview</span>
              </div>
            </div>
            <div className="example-lines">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="example-result">
              <Icon name="warning" />
              <div>
                <span>Decision support signal</span>
                <strong>Requests for payment should be verified.</strong>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="purpose-section">
        <div className="container purpose-grid">
          <div>
            <span className="section-number">01</span>
            <h2>One clear purpose</h2>
          </div>
          <p>
            This is not a job portal. The tool does not list vacancies or accept applications. It only checks text
            copied from job portals, social media, email or messaging platforms.
          </p>
        </div>
      </section>
      <ProcessSteps />
      <section className="home-cta">
        <div className="container">
          <div>
            <span>READY TO CHECK A POSTING?</span>
            <h2>Paste the advertisement into the detector.</h2>
          </div>
          <button className="primary-button" onClick={onStart}>
            Open Detector →
          </button>
        </div>
      </section>
    </>
  );
}

function DetectionPage({
  jobText,
  setJobText,
  usePortalDetails,
  setUsePortalDetails,
  portalDetails,
  setPortalDetails,
  portalOptions,
  optionsError,
  analyzeError,
  onAnalyze,
  onClear,
  onSample,
}: {
  jobText: string;
  setJobText: (value: string) => void;
  usePortalDetails: boolean;
  setUsePortalDetails: (value: boolean) => void;
  portalDetails: PortalDetails;
  setPortalDetails: (value: PortalDetails) => void;
  portalOptions: PortalOptions | null;
  optionsError: string | null;
  analyzeError: string | null;
  onAnalyze: () => void;
  onClear: () => void;
  onSample: () => void;
}) {
  const updateDetail = <K extends keyof PortalDetails>(key: K, value: PortalDetails[K]) => {
    setPortalDetails({ ...portalDetails, [key]: value });
  };

  return (
    <>
      <section className="intro-section">
        <div className="container intro-grid">
          <div>
            <span className="project-tag">JOB POSTING ANALYZER</span>
            <h1>Fake Job Posting Detection</h1>
            <p>
              Paste a job advertisement to compute its risk score and inspect the words pushing the score up or down.
            </p>
          </div>
          <div className="purpose-note">
            <Icon name="info" />
            <p>
              <strong>Two modes supported</strong>
              <br />
              Text-only mode is the default and works for any source (Facebook, WhatsApp, email, or portals). Optionally
              add job-portal fields only when copying directly from a job portal.
            </p>
          </div>
        </div>
      </section>

      <section className="detector-section">
        <div className="container detector-layout">
          <div className="detector-card">
            {analyzeError && (
              <div className="error-banner" role="alert">
                <Icon name="warning" />
                <span>{analyzeError}</span>
              </div>
            )}

            <div className="field-heading">
              <div>
                <label htmlFor="job-description">Paste Job Description</label>
                <span>Include the title, description, requirements, and benefits pasted together.</span>
              </div>
              <span className="character-count">{jobText.length.toLocaleString()} characters</span>
            </div>
            <textarea
              id="job-description"
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              placeholder="Paste the complete job advertisement here..."
              spellCheck="true"
            />

            <div className="portal-toggle-box">
              <label className="portal-toggle-label">
                <input
                  type="checkbox"
                  checked={usePortalDetails}
                  onChange={(e) => setUsePortalDetails(e.target.checked)}
                />
                <span>
                  <strong>This posting comes from a job portal (optional)</strong>
                  <small>
                    Leave unchecked for Facebook, WhatsApp, or email postings. A missing company logo raises the risk
                    score in full mode.
                  </small>
                </span>
              </label>

              {usePortalDetails && (
                <div className="portal-fields">
                  {optionsError && <p className="portal-error">{optionsError}</p>}

                  <div className="portal-checkboxes">
                    <label>
                      <input
                        type="checkbox"
                        checked={portalDetails.telecommuting}
                        onChange={(e) => updateDetail("telecommuting", e.target.checked)}
                      />
                      Remote / telecommuting
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={portalDetails.has_company_logo}
                        onChange={(e) => updateDetail("has_company_logo", e.target.checked)}
                      />
                      Has company logo
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={portalDetails.has_questions}
                        onChange={(e) => updateDetail("has_questions", e.target.checked)}
                      />
                      Has screening questions
                    </label>
                  </div>

                  <div className="portal-select-grid">
                    {(
                      [
                        ["employment_type", "Employment type"],
                        ["required_experience", "Required experience"],
                        ["required_education", "Required education"],
                        ["industry", "Industry"],
                        ["function", "Job function"],
                      ] as const
                    ).map(([field, label]) => (
                      <div className="portal-select-field" key={field}>
                        <label htmlFor={`portal-${field}`}>{label}</label>
                        <select
                          id={`portal-${field}`}
                          value={portalDetails[field]}
                          onChange={(e) => updateDetail(field, e.target.value)}
                          disabled={!portalOptions}
                        >
                          {(portalOptions?.[field] ?? ["unknown"]).map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="form-actions">
              <button className="text-button" onClick={onClear} disabled={!jobText}>
                Clear
              </button>
              <div>
                <button className="secondary-button" onClick={onSample}>
                  Try Sample Job
                </button>
                <button className="primary-button" onClick={onAnalyze} disabled={!jobText.trim()}>
                  Analyze Job <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>

          <aside className="input-guidance">
            <h2>Before you analyze</h2>
            <ul>
              <li>Paste the complete text of the advertisement.</li>
              <li>Do not include passwords or private personal details.</li>
              <li>The model outputs a risk score, not a real-world probability.</li>
            </ul>
            <p>
              <Icon name="info" /> Pasted text is processed in memory and is never stored or logged by this demo.
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}

function ProcessSteps() {
  return (
    <section className="steps-section">
      <div className="container">
        <div className="section-heading">
          <span>DETECTION PROCESS</span>
          <h2>From job description to explainable risk score</h2>
        </div>
        <div className="steps">
          {[
            ["01", "Paste advertisement", "Enter the complete text from a job portal, email, or messaging group."],
            ["02", "Text is preprocessed", "Shared cleaning and TF-IDF features feed the trained Logistic Regression pipeline."],
            ["03", "Review the risk score", "Compare the risk score against the model threshold and inspect the top contributing terms."],
          ].map(([number, title, text]) => (
            <div className="step" key={number}>
              <span>{number}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LoadingState() {
  return (
    <section className="state-section" role="status" aria-live="polite">
      <div className="loading-box">
        <div className="loader" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p className="eyebrow">PLEASE WAIT</p>
        <h1>Analyzing Job Posting...</h1>
        <p>Scoring the posting and extracting top contributing terms.</p>
        <div className="loading-track">
          <span />
        </div>
        <small>This usually takes a moment.</small>
      </div>
    </section>
  );
}

function TermBars({
  terms,
  variant,
  compact = false,
}: {
  terms: TermContribution[];
  variant: "suspicious" | "reassuring";
  compact?: boolean;
}) {
  if (terms.length === 0) {
    return <p className="empty-terms">None reported for this posting.</p>;
  }

  const maxAbs = Math.max(...terms.map((t) => Math.abs(t.weight)), 0.01);

  return (
    <ul className={`term-bars ${variant} ${compact ? "compact" : ""}`}>
      {terms.map((item) => {
        const pct = Math.max(8, (Math.abs(item.weight) / maxAbs) * 100);
        const tooltip = getTermTooltip(item.term);
        return (
          <li key={`${variant}-${item.term}`} title={tooltip}>
            <div className="term-bar-row">
              <span className="term-name">
                {item.term}
                {tooltip && (
                  <span className="term-help" title={tooltip} aria-label={tooltip}>
                    ?
                  </span>
                )}
              </span>
              <span className="term-weight">
                {item.weight > 0 ? `+${item.weight.toFixed(3)}` : item.weight.toFixed(3)} log-odds
              </span>
            </div>
            <div className="term-bar-track" aria-hidden="true">
              <span style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ResultPage({ result, onReset }: { result: AnalysisResult; onReset: () => void }) {
  const flagged = result.flagged;
  const scorePct = Math.max(0, Math.min(100, result.risk_score * 100));
  const thresholdPct = Math.max(0, Math.min(100, result.threshold * 100));

  return (
    <section className="result-section">
      <div className="container result-container">
        <div className="result-topline">
          <button className="back-button" onClick={onReset}>
            ← Back to detector
          </button>
          <span>MODEL: {result.model === "full" ? "FULL (TEXT + PORTAL DETAILS)" : "TEXT ONLY"}</span>
        </div>

        <div className={`result-card ${flagged ? "result-fake" : "result-genuine"}`}>
          <div className="result-summary">
            <div className="result-icon">
              <Icon name={flagged ? "warning" : "check"} />
            </div>
            <div>
              <span className="result-label">VERDICT</span>
              <h1>{result.label}</h1>
              <p>
                {flagged
                  ? "The risk score is at or above the model's decision threshold. Review the suspicious terms below before taking action."
                  : "The risk score is below the model's decision threshold. No strong red flags were triggered by this model."}
              </p>
            </div>
            <div className="status-box">
              <span>Status</span>
              <strong>{flagged ? "FLAGGED" : "NOT FLAGGED"}</strong>
            </div>
          </div>

          <div className="probability-block">
            <div>
              <h2>Risk Score</h2>
              <strong>{result.risk_score.toFixed(3)}</strong>
            </div>
            <div
              className="risk-gauge"
              role="meter"
              aria-valuenow={result.risk_score}
              aria-valuemin={0}
              aria-valuemax={1}
              aria-label={`Risk score ${result.risk_score.toFixed(3)} out of 1, decision threshold ${result.threshold.toFixed(3)}`}
            >
              <div className="probability-track">
                <span style={{ width: `${scorePct}%` }} />
              </div>
              <div className="threshold-marker" style={{ left: `${thresholdPct}%` }}>
                <span>Threshold {result.threshold.toFixed(3)}</span>
              </div>
            </div>
            <p>
              Risk score is between 0 and 1 (not a probability). This posting is compared against the{" "}
              <strong>{result.model === "full" ? "full" : "text-only"}</strong> model threshold of{" "}
              <strong>{result.threshold.toFixed(3)}</strong>.
            </p>
          </div>
        </div>

        {result.warnings.length > 0 && (
          <div className="warnings-box" role="alert">
            <Icon name="warning" />
            <div>
              <strong>Warnings</strong>
              <ul>
                {result.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="result-details">
          <div className="explanation">
            {flagged ? (
              <>
                <h2>Suspicious terms (pushing risk score up)</h2>
                <p>Bar lengths are relative to each other in log-odds units (not percentages).</p>
                <TermBars terms={result.suspicious_terms} variant="suspicious" />

                <details className="minor-signals">
                  <summary>
                    Reassuring terms — minor signals ({result.reassuring_terms.length})
                  </summary>
                  <TermBars terms={result.reassuring_terms} variant="reassuring" compact />
                </details>
              </>
            ) : (
              <>
                <h2>Reassuring terms (pushing risk score down)</h2>
                <p>Bar lengths are relative to each other in log-odds units (not percentages).</p>
                <TermBars terms={result.reassuring_terms} variant="reassuring" />

                <details className="minor-signals">
                  <summary>
                    Minor signals — mild red-flag terms ({result.suspicious_terms.length})
                  </summary>
                  <p className="minor-note">
                    Genuine postings often contain a few mild red-flag words; these did not push the score above the
                    threshold.
                  </p>
                  <TermBars terms={result.suspicious_terms} variant="suspicious" compact />
                </details>
              </>
            )}

            <p className="token-legend">
              <strong>Token guide:</strong> <code>urltoken</code> = link, <code>phonetoken</code> = phone number,{" "}
              <code>emailtoken</code> = email address, <code>dollar</code> = $ sign.
            </p>
          </div>

          <aside className="next-step">
            <h2>{flagged ? "Protect yourself" : "Recommended next step"}</h2>
            <p>
              {flagged
                ? "Do not send money, bank details, or identity documents. Verify the employer through its official website and independently listed contact details."
                : "Even with no strong red flags, verify the employer and application link before sharing personal information."}
            </p>
            <button className="primary-button" onClick={onReset}>
              Check Another Job
            </button>
          </aside>
        </div>

        <div className="prototype-note disclaimer-note">
          <Icon name="info" />
          <p>
            <strong>Disclaimer:</strong> {result.disclaimer}
          </p>
        </div>
      </div>
    </section>
  );
}

function AboutPage() {
  const technologies = ["Python", "FastAPI", "React.js", "Scikit-learn 1.6.1", "NLTK WordNet", "TF-IDF", "Logistic Regression"];
  return (
    <>
      <section className="about-hero">
        <div className="container">
          <span className="project-tag">ABOUT THE PROJECT</span>
          <h1>Detecting fraudulent job advertisements with explainable ML</h1>
          <p>
            Rachna College of Engineering and Technology — supervised by Dr. Natasha Nigar. Model & API by Bilal Rafiq;
            Frontend & deployment by Muhammad Zain Bin Zafar.
          </p>
        </div>
      </section>
      <section className="about-section">
        <div className="container about-grid">
          <div className="about-copy">
            <h2>Model facts & performance</h2>
            <p>
              Trained on the EMSCAD dataset (about 17,880 English postings from 2012–2014, ~4.8% fraudulent; 13,198
              postings after deduplication) using class-weighted Logistic Regression on TF-IDF features.
            </p>
            <ul className="facts-list">
              <li>
                <strong>Full model (held-out test set, 2,640 postings, 122 fraudulent):</strong> precision 0.782, recall
                0.852, F1 0.816, average precision 0.904 (caught 104 of 122 fraudulent postings; 29 false alarms of
                2,518 genuine ones).
              </li>
              <li>
                <strong>Text-only model (cross-validation only):</strong> out-of-fold F1 0.795, average precision 0.859.
              </li>
            </ul>
            <h2>Known limitations</h2>
            <ul className="facts-list">
              <li>Trained on 2012–2014 postings; has not been evaluated on Pakistani postings.</li>
              <li>Administrative, assistant, receptionist, and data-entry roles get more false alarms.</li>
              <li>Scams written like ordinary technology job postings can be missed.</li>
              <li>Very short texts are less reliable.</li>
              <li>In full mode, a missing company logo raises the score, which can disadvantage small genuine employers.</li>
              <li>The tool supports a human decision. It is not a verdict.</li>
            </ul>
          </div>
          <div className="dataset-box">
            <span>DATASET</span>
            <h2>EMSCAD Dataset</h2>
            <div>
              <strong>13,198</strong>
              <p>Postings after deduplication</p>
            </div>
            <div>
              <strong>~4.8%</strong>
              <p>Fraudulent rate (raw)</p>
            </div>
          </div>
        </div>
      </section>
      <section className="workflow-section">
        <div className="container">
          <div className="section-heading">
            <span>SYSTEM WORKFLOW</span>
            <h2>How the prediction is generated</h2>
          </div>
          <div className="workflow">
            {["Job Description", "Shared Cleaning (fakejob.py)", "TF-IDF (+ Portal Fields)", "Logistic Regression", "Risk Score & Terms"].map(
              (item, index) => (
                <div className="workflow-item" key={item}>
                  <span>{index + 1}</span>
                  <strong>{item}</strong>
                  {index < 4 && <b aria-hidden="true">→</b>}
                </div>
              ),
            )}
          </div>
        </div>
      </section>
      <section className="technical-section">
        <div className="container technical-grid">
          <div>
            <div className="section-heading">
              <span>IMPLEMENTATION</span>
              <h2>Technologies used</h2>
            </div>
            <div className="tech-list">
              {technologies.map((tech) => (
                <span key={tech}>{tech}</span>
              ))}
            </div>
            <p className="tech-note">
              The React interface communicates with the FastAPI backend serving both the <code>text_only</code> and{" "}
              <code>full</code> Logistic Regression pipelines.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
