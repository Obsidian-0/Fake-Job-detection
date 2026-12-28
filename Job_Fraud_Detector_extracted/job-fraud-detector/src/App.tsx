import { useEffect, useState } from "react";

type Screen = "board" | "home" | "detect" | "analyzing" | "genuine" | "fraudulent" | "about" | "accessibility";

const genuineSample = `Software Engineer Intern

We are looking for a Computer Science student to join our engineering team for a three-month paid internship. You will work with a mentor on internal web applications, write tests, and participate in code reviews.

Requirements:
- Currently studying Computer Science or a related field
- Basic knowledge of JavaScript and Git
- Good communication skills

Apply through our official careers page. Shortlisted candidates will be contacted by our HR team for an interview.`;

const suspiciousSample = `URGENT HIRING - Work From Home

Earn easy income of $500 daily with no experience required. Limited positions available! Pay a small registration fee today to confirm your job. No interview needed. Contact us immediately on WhatsApp and send your bank details to start earning.`;

function ShieldLogo() {
  return (
    <span className="logo-mark" aria-hidden="true">
      <svg viewBox="0 0 28 32" fill="none">
        <path d="M14 2.5 25 6.8v8.3c0 7-4.5 12.1-11 14.4C7.5 27.2 3 22.1 3 15.1V6.8L14 2.5Z" stroke="currentColor" strokeWidth="2" />
        <path d="m9 15.7 3.2 3.2 6.8-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function Icon({ name }: { name: "check" | "warning" | "info" | "settings" | "volume" }) {
  const paths = {
    check: <path d="m5 12 4 4L19 6" />,
    warning: <><path d="M12 3 2.8 20h18.4L12 3Z" /><path d="M12 9v4.5M12 17h.01" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7h.01" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1-2.9 2.9-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21h-4v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1-2.9-2.9.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3v-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1 2.9-2.9.1.1A1.6 1.6 0 0 0 9 4.6a1.6 1.6 0 0 0 1-1.5V3h4v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1 2.9 2.9-.1.1a1.6 1.6 0 0 0-.3 1.8 1.6 1.6 0 0 0 1.5 1h.1v4h-.1a1.6 1.6 0 0 0-1.5 1Z" /></>,
    volume: <><path d="M5 10v4h4l5 4V6l-5 4H5Z" /><path d="M17 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" /></>,
  };
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function App() {
  const isFrame = new URLSearchParams(window.location.search).has("frame");
  const getScreenFromHash = (): Screen => {
    const route = window.location.hash.replace("#/", "");
    const screens: Screen[] = ["board", "home", "detect", "analyzing", "genuine", "fraudulent", "about", "accessibility"];
    return screens.includes(route as Screen) ? route as Screen : isFrame ? "home" : "board";
  };

  const [screen, setScreen] = useState<Screen>(getScreenFromHash);
  const [boardZoom, setBoardZoom] = useState(24);
  const [jobText, setJobText] = useState("");
  const [fontScale, setFontScale] = useState(100);
  const [darkMode, setDarkMode] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [readableFont, setReadableFont] = useState(false);

  useEffect(() => {
    document.documentElement.style.fontSize = `${fontScale}%`;
  }, [fontScale]);

  useEffect(() => {
    const handleRouteChange = () => {
      setScreen(getScreenFromHash());
    };
    window.addEventListener("hashchange", handleRouteChange);
    return () => window.removeEventListener("hashchange", handleRouteChange);
  }, []);

  const navigate = (nextScreen: Screen) => {
    setScreen(nextScreen);
    window.location.hash = `/${nextScreen}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const analyze = () => {
    if (!jobText.trim()) return;
    navigate("analyzing");
    window.setTimeout(() => {
      const suspicious = /registration fee|easy income|urgent hiring|bank details|whatsapp|no interview/i.test(jobText);
      navigate(suspicious ? "fraudulent" : "genuine");
    }, 1600);
  };

  const reset = () => {
    setJobText("");
    navigate("detect");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const readPage = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text = document.querySelector("main")?.textContent || "";
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  if (screen === "board") {
    return <PrototypeBoard zoom={boardZoom} setZoom={setBoardZoom} onOpen={(route) => navigate(route)} />;
  }

  return (
    <div className={`${darkMode ? "dark" : ""} ${highContrast ? "contrast" : ""} ${readableFont ? "readable" : ""}`}>
      <div className="site-shell">
        <header className="site-header">
          <div className="container nav-wrap">
            <button className="brand" onClick={() => navigate(isFrame ? "home" : "board")} aria-label="FakeJob Detector home">
              <ShieldLogo />
              <span>FakeJob <strong>Detector</strong></span>
            </button>
            <nav aria-label="Main navigation">
              {!isFrame && <button onClick={() => navigate("board")}>All Screens</button>}
              <button className={screen === "home" ? "active" : ""} onClick={() => navigate("home")}>Home</button>
              <button className={screen === "detect" ? "active" : ""} onClick={() => navigate("detect")}>Detect Fake Job</button>
              <button className={screen === "about" ? "active" : ""} onClick={() => navigate("about")}>About Project</button>
            </nav>
            <button className={`settings-button ${screen === "accessibility" ? "active" : ""}`} onClick={() => navigate("accessibility")} aria-label="Accessibility settings">
              <Icon name="settings" /> <span>Accessibility</span>
            </button>
          </div>
        </header>

        <main>
          {screen === "home" ? (
            <HomePage onStart={() => navigate("detect")} onAbout={() => navigate("about")} />
          ) : screen === "about" ? (
            <AboutPage />
          ) : screen === "accessibility" ? (
            <AccessibilityPage
              fontScale={fontScale}
              setFontScale={setFontScale}
              darkMode={darkMode}
              setDarkMode={setDarkMode}
              highContrast={highContrast}
              setHighContrast={setHighContrast}
              readableFont={readableFont}
              setReadableFont={setReadableFont}
              onRead={readPage}
              onBack={() => navigate("home")}
            />
          ) : screen === "analyzing" ? (
            <LoadingState />
          ) : screen === "genuine" || screen === "fraudulent" ? (
            <ResultPage type={screen} onReset={reset} />
          ) : (
            <DetectionPage
              jobText={jobText}
              setJobText={setJobText}
              onAnalyze={analyze}
              onClear={() => setJobText("")}
              onSample={() => setJobText(jobText ? suspiciousSample : genuineSample)}
            />
          )}
        </main>

        <footer>
          <div className="container footer-inner">
            <div><strong>FakeJob Detector</strong><span>University Machine Learning Project</span></div>
            <p>Prototype for educational purposes. Always verify employers independently.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}

const prototypeScreens: { route: Exclude<Screen, "board">; number: string; title: string; note: string }[] = [
  { route: "home", number: "01", title: "Home Page", note: "Start" },
  { route: "detect", number: "02", title: "Detection Page", note: "Paste advertisement" },
  { route: "analyzing", number: "03", title: "Analysis Process", note: "Processing" },
  { route: "genuine", number: "04A", title: "Genuine Result", note: "Result branch A" },
  { route: "fraudulent", number: "04B", title: "Fraudulent Result", note: "Result branch B" },
  { route: "about", number: "05", title: "About Project", note: "Project information" },
  { route: "accessibility", number: "06", title: "Accessibility", note: "Display settings" },
];

function PrototypeBoard({ zoom, setZoom, onOpen }: {
  zoom: number;
  setZoom: (zoom: number) => void;
  onOpen: (route: Exclude<Screen, "board">) => void;
}) {
  const scale = zoom / 100;
  return (
    <div className="prototype-board">
      <header className="board-toolbar">
        <div className="board-title">
          <ShieldLogo />
          <div><strong>FakeJob Detector — Prototype Wireflow</strong><span>All screens are shown below on separate white artboards</span></div>
        </div>
        <div className="zoom-controls" aria-label="Canvas zoom controls">
          <button onClick={() => setZoom(Math.max(18, zoom - 2))} disabled={zoom <= 18} aria-label="Zoom out">−</button>
          <span>{zoom}%</span>
          <button onClick={() => setZoom(Math.min(50, zoom + 2))} disabled={zoom >= 50} aria-label="Zoom in">+</button>
          <button className="fit-button" onClick={() => setZoom(24)}>Fit screens</button>
        </div>
      </header>
      <div className="wireflow-strip">
        <span>01 Home</span><b>→</b><span>02 Detect</span><b>→</b><span>03 Analyzing</span><b>→</b>
        <span className="branch">04A Genuine<br />04B Fraudulent</span>
        <i>Supporting pages: 05 About · 06 Accessibility</i>
      </div>
      <main className="board-canvas">
        <div className="artboard-grid">
          {prototypeScreens.map((item) => (
            <section className="artboard-item" key={item.route} style={{ width: 1440 * scale }}>
              <div className="artboard-label">
                <div><span>{item.number}</span><strong>{item.title}</strong><small>{item.note}</small></div>
                <button onClick={() => onOpen(item.route)} title={`Maximize ${item.title}`}>Maximize ↗</button>
              </div>
              <div className="artboard-window" style={{ width: 1440 * scale, height: 900 * scale }}>
                <iframe
                  title={item.title}
                  src={`${window.location.pathname}?frame=1#/${item.route}`}
                  style={{ width: 1440, height: 900, transform: `scale(${scale})` }}
                />
              </div>
              {(item.route === "home" || item.route === "detect" || item.route === "analyzing") && <div className="wire-arrow" aria-hidden="true">→</div>}
              {item.route === "genuine" && <div className="branch-label">Analysis result branches</div>}
            </section>
          ))}
        </div>
      </main>
      <div className="board-help">Use − and + to minimize or enlarge all artboards. Select “Maximize” to open one screen at full size.</div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="setting-row">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

function AccessibilityPage({
  fontScale, setFontScale, darkMode, setDarkMode, highContrast, setHighContrast,
  readableFont, setReadableFont, onRead, onBack,
}: {
  fontScale: number;
  setFontScale: (value: number) => void;
  darkMode: boolean;
  setDarkMode: (value: boolean) => void;
  highContrast: boolean;
  setHighContrast: (value: boolean) => void;
  readableFont: boolean;
  setReadableFont: (value: boolean) => void;
  onRead: () => void;
  onBack: () => void;
}) {
  return (
    <section className="accessibility-page">
      <div className="container accessibility-layout">
        <div className="accessibility-intro">
          <span className="project-tag">ACCESSIBILITY SETTINGS</span>
          <h1>Adjust the interface for easier reading</h1>
          <p>These settings change how the prototype looks and reads. Your selections remain active while you use the website.</p>
          <button className="back-button" onClick={onBack}>← Return to Home</button>
        </div>
        <div className="settings-sheet">
          <div className="settings-sheet-heading"><h2>Display and reading</h2><span>5 options</span></div>
          <div className="large-setting-row">
            <div><strong>Text size</strong><p>Increase or decrease text across every page.</p></div>
            <div className="stepper large-stepper">
              <button onClick={() => setFontScale(Math.max(85, fontScale - 10))} aria-label="Decrease text size">A−</button>
              <span>{fontScale}%</span>
              <button onClick={() => setFontScale(Math.min(125, fontScale + 10))} aria-label="Increase text size">A+</button>
            </div>
          </div>
          <AccessibleToggle label="Dark mode" description="Use a dark background with light text." checked={darkMode} onChange={setDarkMode} />
          <AccessibleToggle label="High contrast" description="Increase the difference between text and backgrounds." checked={highContrast} onChange={setHighContrast} />
          <AccessibleToggle label="Readable font" description="Use a simple Arial font with wider character spacing." checked={readableFont} onChange={setReadableFont} />
          <div className="large-setting-row">
            <div><strong>Read aloud</strong><p>Listen to the visible page content using your browser.</p></div>
            <button className="read-button inline-read" onClick={onRead}><Icon name="volume" /> Read page</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function AccessibleToggle({ label, description, checked, onChange }: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="large-setting-row">
      <div><strong>{label}</strong><p>{description}</p></div>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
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
            <p>FakeJob Detector analyzes the written content of an existing job posting and predicts whether it appears genuine or potentially fraudulent.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={onStart}>Detect a Fake Job <span aria-hidden="true">→</span></button>
              <button className="secondary-button" onClick={onAbout}>About the Project</button>
            </div>
            <small>No account required. Do not paste private personal information.</small>
          </div>
          <div className="hero-example" aria-label="Example detection overview">
            <div className="example-header"><ShieldLogo /><div><strong>Advertisement check</strong><span>Text classification preview</span></div></div>
            <div className="example-lines"><span /><span /><span /><span /></div>
            <div className="example-result"><Icon name="warning" /><div><span>Potential warning found</span><strong>Requests for payment should be verified.</strong></div></div>
          </div>
        </div>
      </section>
      <section className="purpose-section">
        <div className="container purpose-grid">
          <div><span className="section-number">01</span><h2>One clear purpose</h2></div>
          <p>This is not a job portal. The tool does not list vacancies or accept applications. It only checks text copied from job portals, social media, email or messaging platforms.</p>
        </div>
      </section>
      <ProcessSteps />
      <section className="home-cta">
        <div className="container">
          <div><span>READY TO CHECK A POSTING?</span><h2>Paste the advertisement into the detector.</h2></div>
          <button className="primary-button" onClick={onStart}>Open Detector →</button>
        </div>
      </section>
    </>
  );
}

function DetectionPage({ jobText, setJobText, onAnalyze, onClear, onSample }: {
  jobText: string;
  setJobText: (value: string) => void;
  onAnalyze: () => void;
  onClear: () => void;
  onSample: () => void;
}) {
  return (
    <>
      <section className="intro-section">
        <div className="container intro-grid">
          <div>
            <span className="project-tag">JOB POSTING ANALYZER</span>
            <h1>Fake Job Posting Detection</h1>
            <p>Check whether an online job advertisement is genuine or potentially fraudulent using Machine Learning.</p>
          </div>
          <div className="purpose-note">
            <Icon name="info" />
            <p><strong>How it works</strong><br />Paste a job advertisement below. The system checks its language for patterns commonly found in fake postings.</p>
          </div>
        </div>
      </section>

      <section className="detector-section">
        <div className="container detector-layout">
          <div className="detector-card">
            <div className="field-heading">
              <div><label htmlFor="job-description">Paste Job Description</label><span>Include the title, description, requirements and contact details if available.</span></div>
              <span className="character-count">{jobText.length.toLocaleString()} characters</span>
            </div>
            <textarea
              id="job-description"
              value={jobText}
              onChange={(e) => setJobText(e.target.value)}
              placeholder="Paste the complete job advertisement here..."
              spellCheck="true"
            />
            <div className="form-actions">
              <button className="text-button" onClick={onClear} disabled={!jobText}>Clear</button>
              <div>
                <button className="secondary-button" onClick={onSample}>Try Sample Job</button>
                <button className="primary-button" onClick={onAnalyze} disabled={!jobText.trim()}>
                  Analyze Job <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </div>
          <aside className="input-guidance">
            <h2>Before you analyze</h2>
            <ul>
              <li>Copy the complete text of the advertisement.</li>
              <li>Do not include passwords or private information.</li>
              <li>The result is a prediction, not a guarantee.</li>
            </ul>
            <p><Icon name="info" /> Analyze advertisements from job portals, social media or messaging platforms.</p>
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
        <div className="section-heading"><span>DETECTION PROCESS</span><h2>From job description to prediction</h2></div>
        <div className="steps">
          {[
            ["01", "Paste advertisement", "Enter the complete text from an existing job post."],
            ["02", "Text is processed", "Unnecessary words are removed and useful features are extracted."],
            ["03", "Review the result", "The model shows a genuine or fraudulent prediction."],
          ].map(([number, title, text]) => (
            <div className="step" key={number}><span>{number}</span><div><h3>{title}</h3><p>{text}</p></div></div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LoadingState() {
  return (
    <section className="state-section">
      <div className="loading-box">
        <div className="loader" aria-hidden="true"><span /><span /><span /></div>
        <p className="eyebrow">PLEASE WAIT</p>
        <h1>Analyzing Job Posting...</h1>
        <p>Processing text and checking fraud-related patterns.</p>
        <div className="loading-track"><span /></div>
        <small>This usually takes a few seconds.</small>
      </div>
    </section>
  );
}

function ResultPage({ type, onReset }: { type: "genuine" | "fraudulent"; onReset: () => void }) {
  const fake = type === "fraudulent";
  const probability = fake ? 89 : 12;
  return (
    <section className="result-section">
      <div className="container result-container">
        <div className="result-topline"><button className="back-button" onClick={onReset}>← Back to detector</button><span>ANALYSIS COMPLETE</span></div>
        <div className={`result-card ${fake ? "result-fake" : "result-genuine"}`}>
          <div className="result-summary">
            <div className="result-icon"><Icon name={fake ? "warning" : "check"} /></div>
            <div>
              <span className="result-label">PREDICTION RESULT</span>
              <h1>{fake ? "Potential Fake Job Detected" : "Genuine Job Posting"}</h1>
              <p>{fake
                ? "The advertisement contains several language patterns that are commonly associated with fraudulent job postings."
                : "The advertisement appears to contain the details and professional language expected in a legitimate job posting."}</p>
            </div>
            <div className="status-box"><span>Status</span><strong>{fake ? "FRAUDULENT" : "GENUINE"}</strong></div>
          </div>
          <div className="probability-block">
            <div><h2>Fraud Probability</h2><strong>{probability}%</strong></div>
            <div className="probability-track" aria-label={`Fraud probability ${probability} percent`}><span style={{ width: `${probability}%` }} /></div>
            <p>{fake ? "High probability of fraud" : "Low probability of fraud"}</p>
          </div>
        </div>

        <div className="result-details">
          <div className="explanation">
            <h2>{fake ? "Why was this flagged?" : "Why does this look genuine?"}</h2>
            <p>{fake
              ? "The model detected urgency, unrealistic earning claims, requests for payment, and informal contact methods. These signals often appear together in scam advertisements."
              : "The text includes specific responsibilities, realistic requirements, a structured hiring process, and no requests for money or sensitive personal information."}</p>
            <h3>Important Words and Features</h3>
            <div className="keyword-list">
              {(fake ? ["Registration Fee", "Urgent Hiring", "Easy Income"] : ["Specific Requirements", "Interview Process", "Official Careers Page"]).map((word) => <span key={word}>{word}</span>)}
            </div>
          </div>
          <aside className="next-step">
            <h2>{fake ? "Protect yourself" : "Recommended next step"}</h2>
            <p>{fake
              ? "Do not send money, bank details or identity documents. Verify the employer using its official website and independently listed contact details."
              : "Even with a genuine result, confirm the employer and application link before sharing personal information."}</p>
            <button className="primary-button" onClick={onReset}>Check Another Job</button>
          </aside>
        </div>
        <div className="prototype-note"><Icon name="info" /><p><strong>Prototype result:</strong> The percentage and highlighted keywords shown here demonstrate the planned interface. They are not actual measured model results.</p></div>
      </div>
    </section>
  );
}

function AboutPage() {
  const models = ["Logistic Regression", "Naive Bayes", "Support Vector Machine", "Random Forest", "XGBoost"];
  const technologies = ["Python", "React.js", "FastAPI", "Scikit-learn", "Pandas", "NumPy", "TF-IDF"];
  return (
    <>
      <section className="about-hero">
        <div className="container">
          <span className="project-tag">ABOUT THE PROJECT</span>
          <h1>Detecting fraudulent job advertisements with text classification</h1>
          <p>This university project studies how Machine Learning can help identify suspicious job postings before users respond to them or share personal information.</p>
        </div>
      </section>
      <section className="about-section">
        <div className="container about-grid">
          <div className="about-copy">
            <h2>Project objective</h2>
            <p>Online recruitment scams often use misleading job descriptions to collect money or personal data. Our system accepts the text of an existing advertisement, preprocesses it and uses a trained classification model to predict whether it is genuine or fraudulent.</p>
            <p>The tool is designed as a decision-support prototype. It does not replace careful verification of an employer.</p>
          </div>
          <div className="dataset-box">
            <span>DATASET</span><h2>EMSCAD Dataset</h2>
            <div><strong>17,880</strong><p>Total job postings</p></div>
            <div><strong>866</strong><p>Fraudulent postings</p></div>
          </div>
        </div>
      </section>
      <section className="workflow-section">
        <div className="container">
          <div className="section-heading"><span>SYSTEM WORKFLOW</span><h2>How the prediction is generated</h2></div>
          <div className="workflow">
            {["Job Description", "Text Preprocessing", "TF-IDF", "ML Model", "Genuine / Fraudulent Prediction"].map((item, index) => (
              <div className="workflow-item" key={item}><span>{index + 1}</span><strong>{item}</strong>{index < 4 && <b aria-hidden="true">→</b>}</div>
            ))}
          </div>
        </div>
      </section>
      <section className="technical-section">
        <div className="container technical-grid">
          <div>
            <div className="section-heading"><span>MODEL COMPARISON</span><h2>Machine Learning models</h2></div>
            <ol className="model-list">{models.map((model, index) => <li key={model}><span>0{index + 1}</span>{model}</li>)}</ol>
          </div>
          <div>
            <div className="section-heading"><span>IMPLEMENTATION</span><h2>Technologies used</h2></div>
            <div className="tech-list">{technologies.map((tech) => <span key={tech}>{tech}</span>)}</div>
            <p className="tech-note">The React interface communicates with a FastAPI backend, which serves the trained Python classification model.</p>
          </div>
        </div>
      </section>
    </>
  );
}
