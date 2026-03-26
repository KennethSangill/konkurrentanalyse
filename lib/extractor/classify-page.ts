import { pageTypeRules } from "@/lib/extractor/patterns";
import { normalizeWhitespace } from "@/lib/utils/text";
import { PageType } from "@/types/analysis";

const matchesRule = (input: string, patterns: RegExp[]): boolean => patterns.some((pattern) => pattern.test(input));

export const classifyPage = (url: string, title: string, headings: string[]): PageType => {
  const path = new URL(url).pathname.toLowerCase();
  const combined = normalizeWhitespace([path, title, ...headings].join(" ")).toLowerCase();

  if (path === "/" || path === "") {
    return "home";
  }

  for (const rule of pageTypeRules) {
    if (matchesRule(path, rule.patterns) || matchesRule(combined, rule.patterns)) {
      return rule.type as PageType;
    }
  }

  return "other";
};

