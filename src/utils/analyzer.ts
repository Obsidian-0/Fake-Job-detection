export interface PortalDetails {
  telecommuting: boolean;
  has_company_logo: boolean;
  has_questions: boolean;
  employment_type: string;
  required_experience: string;
  required_education: string;
  industry: string;
  function: string;
}

export interface PortalOptions {
  employment_type: string[];
  required_experience: string[];
  required_education: string[];
  industry: string[];
  function: string[];
}

export interface TermContribution {
  term: string;
  weight: number;
}

export interface AnalysisResult {
  flagged: boolean;
  label: string;
  risk_score: number;
  threshold: number;
  model: "text_only" | "full";
  suspicious_terms: TermContribution[];
  reassuring_terms: TermContribution[];
  warnings: string[];
  disclaimer: string;
}

export const DEFAULT_PORTAL_DETAILS: PortalDetails = {
  telecommuting: false,
  has_company_logo: false,
  has_questions: false,
  employment_type: "unknown",
  required_experience: "unknown",
  required_education: "unknown",
  industry: "unknown",
  function: "unknown",
};

const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export const TERM_TOOLTIPS: Record<string, string> = {
  urltoken: "A link/URL found in the posting text.",
  phonetoken: "A phone number found in the posting text.",
  emailtoken: "An email address found in the posting text.",
  dollar: "A dollar sign ($) found in the posting text.",
  "using link": 'Often comes from phrases like "apply using the following link".',
};

export function getTermTooltip(term: string): string | undefined {
  const lower = term.toLowerCase();
  for (const [key, help] of Object.entries(TERM_TOOLTIPS)) {
    if (lower.includes(key)) return help;
  }
  return undefined;
}

export async function fetchPortalOptions(): Promise<PortalOptions> {
  const response = await fetch(`${API_BASE}/options`);
  if (!response.ok) {
    throw new Error(`Could not load portal options (${response.status}).`);
  }
  return response.json();
}

export async function analyzeJobPosting(
  text: string,
  details?: PortalDetails | null,
): Promise<AnalysisResult> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${API_BASE}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        details: details ?? null,
      }),
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Backend responded with status ${response.status}.`);
    }

    const data = await response.json();
    return {
      flagged: Boolean(data.flagged),
      label: String(data.label || (data.flagged ? "Looks suspicious" : "No strong red flags")),
      risk_score: Number(data.risk_score ?? 0),
      threshold: Number(data.threshold ?? 0.5),
      model: data.model === "full" ? "full" : "text_only",
      suspicious_terms: Array.isArray(data.suspicious_terms)
        ? data.suspicious_terms.map((t: { term?: string; weight?: number }) => ({
            term: String(t.term ?? ""),
            weight: Number(t.weight ?? 0),
          }))
        : [],
      reassuring_terms: Array.isArray(data.reassuring_terms)
        ? data.reassuring_terms.map((t: { term?: string; weight?: number }) => ({
            term: String(t.term ?? ""),
            weight: Number(t.weight ?? 0),
          }))
        : [],
      warnings: Array.isArray(data.warnings) ? data.warnings.map(String) : [],
      disclaimer: String(
        data.disclaimer ||
          "Decision-support only. The model was trained on job postings from 2012 to 2014 and has not been evaluated on Pakistani postings. The risk score is not a probability.",
      ),
    };
  } catch (err) {
    window.clearTimeout(timeout);
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("The backend request timed out. Please try again.");
    }
    throw new Error(
      err instanceof Error
        ? `Unable to reach the ML backend at ${API_BASE}. Make sure FastAPI is running. (${err.message})`
        : `Unable to reach the ML backend at ${API_BASE}.`,
    );
  }
}
