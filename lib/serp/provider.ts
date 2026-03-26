import { SerpSummary, WebsiteSummary } from "@/types/analysis";

export interface SerpProvider {
  providerName: string;
  hasLiveData: boolean;
  compareKeywords(input: {
    ownSite: WebsiteSummary;
    competitors: WebsiteSummary[];
    seedKeywords?: string[];
  }): Promise<SerpSummary>;
}

