import { GRADE_COPY, type Grade } from "@/lib/grading";

export interface BatteryTelemetry {
  voltage_mean?: number;
  voltage_std?: number;
  voltage_min?: number;
  voltage_max?: number;
  current_mean?: number;
  current_std?: number;
  temperature_mean?: number;
  temperature_std?: number;
  cycle_number?: number;
  energy_wh?: number;
  Re?: number;
  Rct?: number;
}

export interface AiGradeSuggestion {
  grade: Grade;
  confidence: number;
  probabilities: Record<string, number>;
  recommendedApplication: string;
  disclaimer: string;
  modelVersion: string;
}

export interface AiThermalSuggestion {
  grade: Grade;
  confidence: number;
  probabilities: Record<string, number>;
  isSyntheticModel: boolean;
  disclaimer: string;
  modelVersion: string;
}

const API_GRADE_TO_APP_GRADE: Record<string, Grade> = {
  A: "A",
  B: "B",
  C: "C",
  SCRAP: "Scrap",
};

const ELECTRICAL_DISCLAIMER_FALLBACK =
  "PRELIMINARY AI ASSESSMENT. Final certification requires the PunarShakti six-stage " +
  "physical testing workflow. This system does not certify batteries.";

const THERMAL_DISCLAIMER_FALLBACK =
  "PROTOTYPE THERMAL MODEL. Trained on synthetic images, not verified against real " +
  "battery thermal scans. Advisory signal only — does not replace physical thermal " +
  "inspection (grading stage 6).";

// Deployed PunarShakti AI service (ai-service/ vendored copy, hosted on Render).
// Used automatically in production when PUNARSHAKTI_API_URL isn't set explicitly.
const DEPLOYED_PUNARSHAKTI_API_URL = "https://ev-battery-discharge-classifier.onrender.com";

function getBaseUrl(): string {
  if (process.env.PUNARSHAKTI_API_URL) return process.env.PUNARSHAKTI_API_URL;
  return process.env.NODE_ENV === "production"
    ? DEPLOYED_PUNARSHAKTI_API_URL
    : "http://localhost:8000";
}

export class AiGradingUnavailableError extends Error {}

export async function requestAiGrade(
  telemetry: BatteryTelemetry
): Promise<AiGradeSuggestion> {
  let res: Response;
  try {
    res = await fetch(`${getBaseUrl()}/analyze/electrical`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(telemetry),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new AiGradingUnavailableError(
      "AI grading service is unreachable (it may be cold-starting — try again in a moment)."
    );
  }

  if (res.status === 503) {
    throw new AiGradingUnavailableError(
      "AI grading model is not loaded on the service."
    );
  }
  if (!res.ok) {
    throw new AiGradingUnavailableError(
      `AI grading service returned an error (${res.status}).`
    );
  }

  const data = await res.json();
  const grade = API_GRADE_TO_APP_GRADE[data.electrical.grade];
  if (!grade) {
    throw new AiGradingUnavailableError("AI grading service returned an unrecognized grade.");
  }

  return {
    grade,
    confidence: data.electrical.confidence,
    probabilities: data.electrical.probabilities,
    // Some deployments of the upstream service don't include these fields on
    // /analyze/electrical (only on the combined /analyze endpoint) — fall back
    // to local copy so the UI never shows "undefined".
    recommendedApplication: data.electrical.recommended_application ?? GRADE_COPY[grade].useCase,
    disclaimer: data.electrical.disclaimer ?? ELECTRICAL_DISCLAIMER_FALLBACK,
    modelVersion: data.model_version ?? "unknown",
  };
}

const MAX_THERMAL_IMAGE_BYTES = 8 * 1024 * 1024;

export async function requestThermalGrade(
  image: Blob,
  filename: string
): Promise<AiThermalSuggestion> {
  if (image.size === 0) {
    throw new AiGradingUnavailableError("Thermal image is empty.");
  }
  if (image.size > MAX_THERMAL_IMAGE_BYTES) {
    throw new AiGradingUnavailableError("Thermal image is too large (max 8MB).");
  }

  const form = new FormData();
  form.append("image", image, filename);

  let res: Response;
  try {
    res = await fetch(`${getBaseUrl()}/analyze/thermal`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new AiGradingUnavailableError(
      "AI grading service is unreachable (it may be cold-starting — try again in a moment)."
    );
  }

  if (res.status === 503) {
    throw new AiGradingUnavailableError("Thermal model is not loaded on the service.");
  }
  if (res.status === 422) {
    throw new AiGradingUnavailableError("Could not process that image.");
  }
  if (!res.ok) {
    throw new AiGradingUnavailableError(
      `AI grading service returned an error (${res.status}).`
    );
  }

  const data = await res.json();
  const grade = API_GRADE_TO_APP_GRADE[data.thermal.grade];
  if (!grade) {
    throw new AiGradingUnavailableError("AI grading service returned an unrecognized grade.");
  }

  return {
    grade,
    confidence: data.thermal.confidence,
    probabilities: data.thermal.probabilities,
    // Some deployments don't include these on /analyze/thermal — the thermal
    // branch is only ever trained on synthetic data, so default true is safe.
    isSyntheticModel: data.thermal.is_synthetic_model ?? true,
    disclaimer: data.thermal.disclaimer ?? THERMAL_DISCLAIMER_FALLBACK,
    modelVersion: data.model_version ?? "unknown",
  };
}
