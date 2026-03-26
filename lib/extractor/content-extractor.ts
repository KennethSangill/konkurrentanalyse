import { load } from "cheerio";

import { classifyPage } from "@/lib/extractor/classify-page";
import {
  companySizePatterns,
  ctaPatterns,
  industryPatterns,
  painPatterns,
  rolePatterns,
  trustPatterns
} from "@/lib/extractor/patterns";
import { cleanList, extractTopPhrases, frequencyList, normalizeWhitespace, summarizeText, truncate } from "@/lib/utils/text";
import { isInternalUrl, normalizeDomain, normalizeUrl } from "@/lib/utils/url";
import { PageSummary } from "@/types/analysis";

const cleanupSelectors = [
  "script",
  "style",
  "noscript",
  "svg",
  "canvas",
  "iframe",
  "template",
  "form",
  "nav",
  "footer",
  "aside",
  "[role='dialog']",
  "[aria-modal='true']",
  ".cookie",
  ".cookies",
  ".cookie-banner",
  ".newsletter",
  ".modal",
  ".popup",
  ".site-footer",
  ".site-nav"
].join(",");

const extractLinks = ($: ReturnType<typeof load>, currentUrl: string) => {
  const domain = normalizeDomain(currentUrl);
  const internalLinks: string[] = [];
  const externalLinks: string[] = [];

  $("a[href]").each((_, element) => {
    const href = $(element).attr("href");
    if (!href) {
      return;
    }

    try {
      const resolved = normalizeUrl(new URL(href, currentUrl).toString());
      if (isInternalUrl(resolved, domain)) {
        internalLinks.push(resolved);
        return;
      }

      externalLinks.push(resolved);
    } catch {
      return;
    }
  });

  return {
    internalLinks: cleanList(internalLinks, 100),
    externalLinks: cleanList(externalLinks, 50)
  };
};

const matchPatterns = (text: string, patterns: RegExp[], max = 10): string[] => {
  const snippets = text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => patterns.some((pattern) => pattern.test(sentence)))
    .map((sentence) => truncate(normalizeWhitespace(sentence), 120));

  return cleanList(snippets, max);
};

const inferToneHints = (text: string): string[] => {
  const lower = text.toLowerCase();
  const hints: string[] = [];

  if (/(expert|trusted|leading|proven|certified|secure)/i.test(lower)) {
    hints.push("authoritative");
  }
  if (/(simple|easy|fast|quick|effortless)/i.test(lower)) {
    hints.push("clear");
  }
  if (/(innovative|transform|future|reimagine|unlock)/i.test(lower)) {
    hints.push("ambitious");
  }
  if (/(friendly|partner|support|help|together)/i.test(lower)) {
    hints.push("warm");
  }
  if (/(api|infrastructure|architecture|technical|developer)/i.test(lower)) {
    hints.push("technical");
  }
  if (/(premium|enterprise|white glove|concierge)/i.test(lower)) {
    hints.push("premium");
  }
  if (/(bold|challenger|outperform|differentiate|break through)/i.test(lower)) {
    hints.push("challenger");
  }

  return cleanList(hints, 6);
};

const inferAudienceHints = (text: string): string[] => {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const hints = sentences.filter((sentence) =>
    [...rolePatterns, ...companySizePatterns, ...industryPatterns].some((pattern) => pattern.test(sentence))
  );

  return cleanList(hints.map((sentence) => truncate(sentence, 120)), 12);
};

const inferOfferHints = (title: string, headings: string[], pageType: string): string[] => {
  const signals = [title, ...headings, pageType];
  const hints = signals.filter((signal) =>
    /(platform|software|service|solution|demo|pricing|trial|consulting|audit|automation|analytics)/i.test(signal)
  );

  return cleanList(hints.map((hint) => truncate(hint, 80)), 8);
};

export const extractContentFromHtml = (url: string, html: string): PageSummary => {
  const $ = load(html);
  const linkData = extractLinks($, url);

  const title = normalizeWhitespace($("title").first().text());
  const metaDescription = normalizeWhitespace($("meta[name='description']").attr("content") ?? "");
  const canonical = normalizeWhitespace($("link[rel='canonical']").attr("href") ?? "");

  $(cleanupSelectors).remove();
  $("header").each((_, element) => {
    if ($(element).find("h1,h2,h3").length === 0) {
      $(element).remove();
    }
  });

  const main = $("main").first().length ? $("main").first() : $("body");
  const headings = cleanList(
    main
      .find("h1, h2, h3")
      .map((_, element) => $(element).text())
      .get(),
    24
  );
  const paragraphs = cleanList(
    main
      .find("p, li")
      .map((_, element) => $(element).text())
      .get()
      .filter((text) => normalizeWhitespace(text).length > 35),
    40
  );

  const rawText = normalizeWhitespace([...headings, ...paragraphs].join(" "));
  const pageType = classifyPage(url, title, headings);
  const ctas = cleanList(
    main
      .find("a, button")
      .map((_, element) => normalizeWhitespace($(element).text()))
      .get()
      .filter((text) => text.length <= 80 && ctaPatterns.some((pattern) => pattern.test(text))),
    12
  );
  const trustSignals = cleanList(
    [
      ...matchPatterns(rawText, trustPatterns, 8),
      ...main
        .find("[class*='testimonial'],[class*='review'],[class*='logo'],[class*='badge'],[class*='trust']")
        .map((_, element) => truncate(normalizeWhitespace($(element).text()), 120))
        .get()
    ],
    12
  );

  const structuralSignals = {
    headingCount: headings.length,
    ctaCount: ctas.length,
    trustSignalCount: trustSignals.length,
    sectionEstimate: Math.max(main.find("section").length, Math.ceil(paragraphs.length / 3)),
    pricingSignals: (rawText.match(/price|pricing|plan|subscription|quote/gi) ?? []).length,
    benefitSignals: (rawText.match(/benefit|save|faster|reduce|increase|improve|outcome/gi) ?? []).length,
    socialProofSignals: (rawText.match(/trusted|customer|client|review|award|certified|case study/gi) ?? []).length
  };

  const keyTopics = cleanList(extractTopPhrases([title, metaDescription, ...headings, ...paragraphs], 14), 14);
  const bodySummary = summarizeText(paragraphs.join(" "), 3, 360);
  const targetAudienceHints = inferAudienceHints(rawText);
  const offerHints = inferOfferHints(title, headings, pageType);
  const toneHints = inferToneHints(rawText);

  return {
    url: normalizeUrl(url),
    pageType,
    title,
    metaDescription,
    headings,
    bodySummary,
    primaryCTAs: ctas,
    trustSignals,
    keyTopics,
    targetAudienceHints,
    offerHints,
    toneHints,
    internalLinks: linkData.internalLinks,
    externalLinks: linkData.externalLinks,
    structuralSignals,
    crawlStatus: "success",
    extractionStatus: rawText.length ? "success" : "partial",
    errorMessage: null,
    metadata: {
      canonical,
      paragraphCount: paragraphs.length,
      topPhrases: frequencyList(keyTopics, 8),
      painSignals: matchPatterns(rawText, painPatterns, 6),
      roleSignals: matchPatterns(rawText, rolePatterns, 6),
      industrySignals: matchPatterns(rawText, industryPatterns, 6),
      companySizeSignals: matchPatterns(rawText, companySizePatterns, 6)
    }
  };
};

export const buildFailedPageSummary = (url: string, pageType: PageSummary["pageType"], errorMessage: string): PageSummary => ({
  url: normalizeUrl(url),
  pageType,
  title: "",
  metaDescription: "",
  headings: [],
  bodySummary: "",
  primaryCTAs: [],
  trustSignals: [],
  keyTopics: [],
  targetAudienceHints: [],
  offerHints: [],
  toneHints: [],
  internalLinks: [],
  externalLinks: [],
  structuralSignals: {
    headingCount: 0,
    ctaCount: 0,
    trustSignalCount: 0,
    sectionEstimate: 0,
    pricingSignals: 0,
    benefitSignals: 0,
    socialProofSignals: 0
  },
  crawlStatus: "failed",
  extractionStatus: "failed",
  errorMessage,
  metadata: {}
});

