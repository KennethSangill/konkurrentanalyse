import { appConfig } from "@/lib/config";
import { buildFailedPageSummary, extractContentFromHtml } from "@/lib/extractor/content-extractor";
import { classifyPage } from "@/lib/extractor/classify-page";
import {
  excludedPathPatterns,
  firstLevelSignalPatterns,
  secondLevelSignalPrefixes
} from "@/lib/extractor/patterns";
import { logger } from "@/lib/logger";
import { cleanList, frequencyList } from "@/lib/utils/text";
import { fetchHtml } from "@/lib/utils/http";
import { isLikelyHtmlUrl, normalizeDomain, normalizeUrl, toComparablePath } from "@/lib/utils/url";
import { CrawlMode, WebsiteSummary } from "@/types/analysis";

const shouldExcludePath = (path: string): boolean => excludedPathPatterns.some((pattern) => pattern.test(path));

const scoreUrl = (url: string): number => {
  const path = toComparablePath(url);
  if (path === "/") {
    return 100;
  }

  const segments = path.split("/").filter(Boolean);
  const firstSegment = segments[0] ?? "";
  let score = 0;

  if (segments.length === 1) {
    score += 30;
  }

  if (segments.length === 2) {
    score += 16;
  }

  if (firstLevelSignalPatterns.includes(firstSegment)) {
    score += 60;
  }

  if (secondLevelSignalPrefixes.some((prefix) => path.startsWith(prefix))) {
    score += 40;
  }

  if (path.includes("/pricing")) {
    score += 20;
  }

  if (path.includes("/blog/")) {
    score -= 10;
  }

  score -= segments.length * 2;

  return score;
};

const isRelevantCandidate = (url: string, mode: CrawlMode): boolean => {
  const path = toComparablePath(url);
  if (path === "/") {
    return true;
  }

  const segments = path.split("/").filter(Boolean);
  const firstSegment = segments[0] ?? "";

  if (segments.length === 1) {
    return true;
  }

  if (mode === "standard" && segments.length === 2) {
    return firstLevelSignalPatterns.includes(firstSegment) || secondLevelSignalPrefixes.some((prefix) => path.startsWith(prefix));
  }

  if (mode === "standard" && path.startsWith("/blog/")) {
    return true;
  }

  return false;
};

const selectCandidateUrls = (site: string, internalLinks: string[], mode: CrawlMode): string[] => {
  const base = normalizeUrl(site);
  const domain = normalizeDomain(base);
  const cap = mode === "light" ? appConfig.crawlCapLight : appConfig.crawlCapStandard;

  const allCandidates = Array.from(new Set([base, ...internalLinks]))
    .filter((url) => normalizeDomain(url) === domain && isLikelyHtmlUrl(url))
    .filter((url) => !shouldExcludePath(toComparablePath(url)));

  const selected = allCandidates
    .filter((url) => isRelevantCandidate(url, mode))
    .sort((left, right) => scoreUrl(right) - scoreUrl(left))
    .slice(0, cap);

  if (!selected.includes(base)) {
    selected.unshift(base);
  }

  return Array.from(new Set(selected)).slice(0, cap);
};

const aggregateWebsiteSummary = (
  site: string,
  crawlMode: CrawlMode,
  pages: WebsiteSummary["pages"],
  crawlMetadata: WebsiteSummary["crawlMetadata"]
): WebsiteSummary => {
  const successfulPages = pages.filter((page) => page.crawlStatus === "success");
  const aggregate = {
    likelyAudience: frequencyList(successfulPages.flatMap((page) => page.targetAudienceHints), 8),
    repeatedMessages: frequencyList(
      successfulPages.flatMap((page) => [page.title, page.metaDescription, ...page.headings].filter(Boolean)),
      10
    ),
    primaryOffers: frequencyList(successfulPages.flatMap((page) => page.offerHints), 10),
    primaryTopics: frequencyList(successfulPages.flatMap((page) => page.keyTopics), 12),
    toneHints: frequencyList(successfulPages.flatMap((page) => page.toneHints), 8),
    trustSignalSummary: frequencyList(successfulPages.flatMap((page) => page.trustSignals), 10),
    strongestCTAs: frequencyList(successfulPages.flatMap((page) => page.primaryCTAs), 10),
    likelyFunnelFocus: frequencyList(
      successfulPages.flatMap((page) => [page.pageType, ...page.primaryCTAs.map((cta) => cta.toLowerCase())]),
      8
    ),
    notableIndustriesOrUseCases: cleanList(
      successfulPages.flatMap((page) =>
        page.targetAudienceHints.filter((hint) => /(industry|healthcare|retail|fintech|saas|e-commerce)/i.test(hint))
      ),
      10
    )
  };

  return {
    site: normalizeUrl(site),
    normalizedDomain: normalizeDomain(site),
    crawlMode,
    pages,
    aggregate,
    crawlMetadata
  };
};

export const crawlWebsite = async (site: string, crawlMode: CrawlMode): Promise<WebsiteSummary> => {
  const normalizedSite = normalizeUrl(site);
  const startedAt = Date.now();
  const notes: string[] = [];

  logger.info("Starting crawl", { site: normalizedSite, crawlMode });

  try {
    const homepageHtml = await fetchHtml(normalizedSite);
    const homepageSummary = extractContentFromHtml(normalizedSite, homepageHtml);
    const cap = crawlMode === "light" ? appConfig.crawlCapLight : appConfig.crawlCapStandard;
    const additionalUrls = selectCandidateUrls(normalizedSite, homepageSummary.internalLinks, crawlMode).filter(
      (url) => url !== homepageSummary.url
    );
    const pages: WebsiteSummary["pages"] = [homepageSummary];
    const failures: string[] = [];
    const seen = new Set<string>(pages.map((page) => page.url));
    const queued = new Set<string>(additionalUrls);
    let pointer = 0;

    const enqueueDiscoveredLinks = (links: string[]) => {
      if (queued.size + pages.length >= cap) {
        return;
      }

      const discovered = selectCandidateUrls(normalizedSite, links, crawlMode).filter(
        (url) => !seen.has(url) && !queued.has(url)
      );

      for (const url of discovered) {
        if (queued.size + pages.length >= cap) {
          break;
        }

        additionalUrls.push(url);
        queued.add(url);
      }
    };

    const worker = async () => {
      while (pointer < additionalUrls.length) {
        const currentIndex = pointer;
        pointer += 1;
        const url = additionalUrls[currentIndex];

        if (Date.now() - startedAt > appConfig.domainTimeoutMs) {
          notes.push(`Domain timeout reached before fetching ${url}`);
          return;
        }

        if (seen.has(url)) {
          continue;
        }

        seen.add(url);

        try {
          const html = await fetchHtml(url);
          const pageSummary = extractContentFromHtml(url, html);
          pages.push(pageSummary);

          if (crawlMode === "standard" && pageSummary.pageType !== "blog") {
            enqueueDiscoveredLinks(pageSummary.internalLinks);
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : "Unknown crawl error";
          failures.push(url);
          pages.push(buildFailedPageSummary(url, classifyPage(url, "", []), message));
          logger.warn("Page crawl failed", { url, message });
        }
      }
    };

    await Promise.all(Array.from({ length: 4 }, () => worker()));

    const durationMs = Date.now() - startedAt;
    const requestedPages = Math.min(1 + queued.size, cap);
    const result = aggregateWebsiteSummary(normalizedSite, crawlMode, pages, {
      requestedPages,
      fetchedPages: pages.filter((page) => page.crawlStatus === "success").length,
      failedPages: failures.length,
      skippedPages: Math.max(requestedPages - pages.length, 0),
      discoveredLinks: homepageSummary.internalLinks.length,
      durationMs,
      notes
    });

    logger.info("Finished crawl", {
      site: normalizedSite,
      fetchedPages: result.crawlMetadata.fetchedPages,
      failedPages: result.crawlMetadata.failedPages,
      durationMs
    });

    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown crawl error";
    logger.error("Homepage crawl failed", { site: normalizedSite, message });

    return aggregateWebsiteSummary(
      normalizedSite,
      crawlMode,
      [buildFailedPageSummary(normalizedSite, "home", message)],
      {
        requestedPages: 1,
        fetchedPages: 0,
        failedPages: 1,
        skippedPages: 0,
        discoveredLinks: 0,
        durationMs: Date.now() - startedAt,
        notes: [`Homepage failed: ${message}`]
      }
    );
  }
};
