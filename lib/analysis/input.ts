import { appConfig } from "@/lib/config";
import { normalizeUrl, sanitizeSiteList } from "@/lib/utils/url";
import { AnalysisInput, analysisInputSchema } from "@/types/analysis";

export class InputValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InputValidationError";
  }
}

export const normalizeAnalysisInput = (payload: unknown): AnalysisInput => {
  const parsed = analysisInputSchema.parse(payload);
  let ownSite: string;

  try {
    ownSite = normalizeUrl(parsed.ownSite.trim());
  } catch {
    throw new InputValidationError("Own site must be a valid URL.");
  }

  let competitorSites: string[];
  try {
    competitorSites = sanitizeSiteList(parsed.competitorSites, ownSite);
  } catch {
    throw new InputValidationError("One or more competitor URLs are invalid.");
  }

  return {
    ...parsed,
    ownSite,
    competitorSites,
    targetCountry: "Denmark",
    targetLanguage: "Danish",
    seedKeywords: parsed.seedKeywords?.map((keyword) => keyword.trim()).filter(Boolean).slice(0, 30),
    crawlMode: parsed.crawlMode ?? "standard"
  };
};

export const validateAnalysisInput = (payload: unknown): AnalysisInput => {
  const normalized = normalizeAnalysisInput(payload);

  if (normalized.competitorSites.length > appConfig.maxCompetitors) {
    throw new InputValidationError(`Maximum ${appConfig.maxCompetitors} competitors allowed.`);
  }

  return normalized;
};
