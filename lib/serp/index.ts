import { appConfig } from "@/lib/config";
import { SerpProvider } from "@/lib/serp/provider";
import { StubSerpProvider } from "@/lib/serp/stub-provider";

export const getSerpProvider = (): SerpProvider => {
  if (appConfig.serpProvider === "stub" || !appConfig.serpApiKey) {
    return new StubSerpProvider();
  }

  return new StubSerpProvider();
};

