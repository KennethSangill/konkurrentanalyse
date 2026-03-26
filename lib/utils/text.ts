import { compact, unique } from "@/lib/utils/arrays";

const stopWords = new Set([
  "og",
  "eller",
  "med",
  "uden",
  "fra",
  "til",
  "for",
  "hos",
  "som",
  "der",
  "det",
  "den",
  "de",
  "et",
  "en",
  "vi",
  "du",
  "din",
  "dine",
  "jeres",
  "vores",
  "kan",
  "skal",
  "bliver",
  "mere",
  "mindre",
  "bedre",
  "om",
  "pa",
  "på",
  "af",
  "at",
  "i",
  "the",
  "and",
  "for",
  "that",
  "with",
  "your",
  "from",
  "this",
  "have",
  "will",
  "into",
  "their",
  "about",
  "more",
  "than",
  "over",
  "under",
  "without",
  "company",
  "business",
  "team",
  "virksomhed",
  "virksomheder",
  "kunde",
  "kunder",
  "losning",
  "losninger",
  "løsning",
  "løsninger",
  "service",
  "services",
  "platform",
  "product",
  "products",
  "produkt",
  "produkter",
  "system",
  "teamet",
  "teams"
]);

export const normalizeWhitespace = (value: string): string => value.replace(/\s+/g, " ").trim();

export const truncate = (value: string, maxLength: number): string => {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
};

export const splitSentences = (value: string): string[] =>
  normalizeWhitespace(value)
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 20);

export const summarizeText = (value: string, maxSentences = 3, maxLength = 360): string => {
  const sentences = splitSentences(value).slice(0, maxSentences);
  return truncate(sentences.join(" "), maxLength);
};

export const slugifyText = (value: string): string =>
  normalizeWhitespace(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-");

export const normalizePhrase = (value: string): string =>
  normalizeWhitespace(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

export const toTokens = (value: string): string[] =>
  normalizePhrase(value)
    .split(/\s+/)
    .filter((token) => token.length > 2 && !stopWords.has(token));

export const isMeaningfulPhrase = (value: string): boolean => {
  const normalized = normalizePhrase(value);
  if (!normalized || normalized.length < 4 || normalized.length > 70) {
    return false;
  }

  const tokens = normalized.split(" ");
  if (tokens.length === 0 || tokens.length > 5) {
    return false;
  }

  return tokens.some((token) => !stopWords.has(token));
};

export const extractTopPhrases = (inputs: string[], max = 12): string[] => {
  const frequency = new Map<string, number>();

  for (const input of inputs) {
    const tokens = toTokens(input);
    for (let size = 1; size <= 3; size += 1) {
      for (let index = 0; index <= tokens.length - size; index += 1) {
        const phrase = tokens.slice(index, index + size).join(" ");
        if (!isMeaningfulPhrase(phrase)) {
          continue;
        }

        frequency.set(phrase, (frequency.get(phrase) ?? 0) + 1);
      }
    }
  }

  return Array.from(frequency.entries())
    .filter(([, count]) => count > 1)
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, max)
    .map(([phrase]) => phrase);
};

export const extractWeightedKeywords = (
  inputs: Array<{ text: string; weight?: number }>,
  max = 20
): string[] => {
  const scores = new Map<string, number>();

  for (const input of inputs) {
    const weight = input.weight ?? 1;
    const normalized = normalizeWhitespace(input.text);
    if (!normalized) {
      continue;
    }

    const tokens = toTokens(normalized);
    for (let size = 1; size <= Math.min(3, tokens.length); size += 1) {
      for (let index = 0; index <= tokens.length - size; index += 1) {
        const phrase = tokens.slice(index, index + size).join(" ");
        if (!isMeaningfulPhrase(phrase)) {
          continue;
        }

        const phraseWeight = size === 1 ? 0.75 : size === 2 ? 1.4 : 1.9;
        scores.set(phrase, (scores.get(phrase) ?? 0) + weight * phraseWeight);
      }
    }

    if (isMeaningfulPhrase(normalized)) {
      const phrase = normalizePhrase(normalized);
      scores.set(phrase, (scores.get(phrase) ?? 0) + weight * 2.2);
    }
  }

  return Array.from(scores.entries())
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, max)
    .map(([phrase]) => phrase);
};

export const frequencyList = (values: string[], max = 10): string[] => {
  const frequency = new Map<string, number>();

  for (const value of values.map((item) => normalizeWhitespace(item.toLowerCase())).filter(Boolean)) {
    frequency.set(value, (frequency.get(value) ?? 0) + 1);
  }

  return Array.from(frequency.entries())
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, max)
    .map(([value]) => value);
};

export const cleanList = (values: Array<string | null | undefined>, max = 12): string[] =>
  unique(compact(values).map(normalizeWhitespace)).slice(0, max);
