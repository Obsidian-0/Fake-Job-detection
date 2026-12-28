export type FontFamilyOption = "default" | "arial" | "dyslexia";
export type ThemeOption = "light" | "dark" | "contrast" | "sepia" | "yellow-black";

export interface AccessibilityState {
  fontScale: number;
  fontFamily: FontFamilyOption;
  theme: ThemeOption;
  textSpacing: boolean;
  highlightLinks: boolean;
  largeCursor: boolean;
  readingRuler: boolean;
  screenMask: boolean;
  simpleMode: boolean;
  speechRate: number;
}

export const DEFAULT_ACCESSIBILITY: AccessibilityState = {
  fontScale: 100,
  fontFamily: "default",
  theme: "light",
  textSpacing: false,
  highlightLinks: false,
  largeCursor: false,
  readingRuler: false,
  screenMask: false,
  simpleMode: false,
  speechRate: 1,
};

export const ACCESSIBILITY_STORAGE_KEY = "fakejob-accessibility-v2";

export function loadAccessibilityState(): AccessibilityState {
  try {
    const raw = window.localStorage.getItem(ACCESSIBILITY_STORAGE_KEY);
    if (!raw) return DEFAULT_ACCESSIBILITY;
    const p = JSON.parse(raw);
    const validFonts: FontFamilyOption[] = ["default", "arial", "dyslexia"];
    const validThemes: ThemeOption[] = ["light", "dark", "contrast", "sepia", "yellow-black"];
    return {
      fontScale: typeof p.fontScale === "number" ? Math.min(140, Math.max(85, p.fontScale)) : 100,
      fontFamily: validFonts.includes(p.fontFamily) ? p.fontFamily : "default",
      theme: validThemes.includes(p.theme) ? p.theme : "light",
      textSpacing: Boolean(p.textSpacing),
      highlightLinks: Boolean(p.highlightLinks),
      largeCursor: Boolean(p.largeCursor),
      readingRuler: Boolean(p.readingRuler),
      screenMask: Boolean(p.screenMask),
      simpleMode: Boolean(p.simpleMode),
      speechRate: typeof p.speechRate === "number" ? Math.min(1.5, Math.max(0.75, p.speechRate)) : 1,
    };
  } catch {
    return DEFAULT_ACCESSIBILITY;
  }
}

export function saveAccessibilityState(state: AccessibilityState): void {
  try {
    window.localStorage.setItem(ACCESSIBILITY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export interface GlossaryEntry {
  term: string;
  category: string;
  definition: string;
}

export const GLOSSARY_TERMS: GlossaryEntry[] = [
  {
    term: "Fraudulent Job Posting",
    category: "Safety",
    definition: "A fake advertisement created to steal money (e.g., registration fees) or personal/bank information from job seekers.",
  },
  {
    term: "Fraud Probability",
    category: "ML Output",
    definition: "A percentage score (0%–100%) estimating how closely a job posting matches patterns found in known scam advertisements.",
  },
  {
    term: "TF-IDF",
    category: "Machine Learning",
    definition: "Term Frequency–Inverse Document Frequency: converts job description text into numerical weights so ML models can spot meaningful words.",
  },
  {
    term: "EMSCAD Dataset",
    category: "Dataset",
    definition: "Employment Scam Aegean Dataset containing 17,880 real-world job advertisements, including 866 labeled as fraudulent.",
  },
  {
    term: "Logistic Regression",
    category: "Machine Learning",
    definition: "A fast, interpretable classification algorithm widely used with TF-IDF features to predict binary outcomes (Genuine vs. Fraudulent).",
  },
  {
    term: "Registration Fee Scam",
    category: "Red Flag",
    definition: "A common tactic where fake recruiters ask applicants to pay an upfront fee, deposit, or shipping cost before starting work.",
  },
  {
    term: "Informal Contact",
    category: "Red Flag",
    definition: "Using personal Gmail/Yahoo emails, WhatsApp, or Telegram instead of an official company domain or careers portal.",
  },
  {
    term: "WCAG 2.2 AA",
    category: "Accessibility",
    definition: "Web Content Accessibility Guidelines: international standard requiring at least 4.5:1 contrast for normal text and keyboard accessibility.",
  },
  {
    term: "Screen Reader (NVDA / JAWS)",
    category: "Accessibility",
    definition: "Assistive software that reads screen content aloud and lets visually impaired users navigate websites via keyboard.",
  },
  {
    term: "Reading Ruler",
    category: "Accessibility",
    definition: "A horizontal visual guide that follows the pointer to help readers stay focused on one line of text at a time.",
  },
  {
    term: "Screen Mask",
    category: "Accessibility",
    definition: "A dimmed overlay with a clear horizontal reading window to reduce glare and visual clutter around the line you are reading.",
  },
  {
    term: "WAVE & axe",
    category: "Evaluation",
    definition: "Automated accessibility evaluation tools used to detect contrast issues, missing labels, and semantic HTML errors.",
  },
];
