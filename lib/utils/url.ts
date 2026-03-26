import { appConfig } from "@/lib/config";

export const ensureAbsoluteUrl = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) {
    return trimmed;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
};

export const normalizeUrl = (value: string): string => {
  const absolute = ensureAbsoluteUrl(value);
  const url = new URL(absolute);
  url.hash = "";
  url.search = "";
  url.username = "";
  url.password = "";
  url.hostname = url.hostname.toLowerCase();

  if ((url.protocol === "https:" && url.port === "443") || (url.protocol === "http:" && url.port === "80")) {
    url.port = "";
  }

  if (url.pathname !== "/") {
    url.pathname = url.pathname.replace(/\/+$/, "") || "/";
  }

  return url.toString();
};

export const normalizeDomain = (value: string): string => {
  const url = new URL(normalizeUrl(value));
  return url.hostname.replace(/^www\./, "");
};

export const isInternalUrl = (candidate: string, domain: string): boolean => {
  try {
    return normalizeDomain(candidate) === domain;
  } catch {
    return false;
  }
};

export const toComparablePath = (value: string): string => {
  const url = new URL(normalizeUrl(value));
  return url.pathname.toLowerCase();
};

export const isLikelyHtmlUrl = (value: string): boolean => !/\.(pdf|jpg|jpeg|png|gif|svg|webp|zip|xml|json)$/i.test(value);

export const sanitizeSiteList = (sites: string[], ownSite: string): string[] => {
  const ownDomain = normalizeDomain(ownSite);
  const seen = new Set<string>();

  return sites
    .map((site) => normalizeUrl(site))
    .filter((site) => {
      const domain = normalizeDomain(site);
      if (domain === ownDomain || seen.has(domain)) {
        return false;
      }

      seen.add(domain);
      return true;
    })
    .slice(0, appConfig.maxCompetitors);
};

