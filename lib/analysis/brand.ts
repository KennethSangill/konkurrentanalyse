import { dedupeSemanticList } from "@/lib/analysis/comparison";
import { BrandProfile, WebsiteSummary } from "@/types/analysis";

const archetypeRules = [
  {
    name: "Sage",
    patterns: /(insight|intelligence|expert|research|strategy|knowledge|clarity|evidence)/i
  },
  {
    name: "Hero",
    patterns: /(achieve|win|perform|outperform|grow|results|success|lead)/i
  },
  {
    name: "Magician",
    patterns: /(transform|unlock|reinvent|future|innovation|breakthrough)/i
  },
  {
    name: "Ruler",
    patterns: /(enterprise|control|governance|compliance|command|standard)/i
  },
  {
    name: "Caregiver",
    patterns: /(support|care|help|service|trust|together|protect)/i
  },
  {
    name: "Creator",
    patterns: /(build|create|design|craft|creative|custom)/i
  },
  {
    name: "Explorer",
    patterns: /(discover|explore|freedom|expand)/i
  },
  {
    name: "Everyman",
    patterns: /(simple|practical|easy|accessible)/i
  },
  {
    name: "Rebel",
    patterns: /(challenge|different|defy|disrupt)/i
  }
];

const inferVoice = (summary: WebsiteSummary) => {
  const hints = summary.aggregate.toneHints.join(" ").toLowerCase();

  if (hints.includes("technical") && hints.includes("authoritative")) {
    return "Technical and authoritative";
  }
  if (hints.includes("warm")) {
    return "Warm and supportive";
  }
  if (hints.includes("ambitious")) {
    return "Ambitious and forward-looking";
  }
  if (hints.includes("premium")) {
    return "Premium and polished";
  }

  return "Clear and pragmatic";
};

export const inferBrandProfile = (summary: WebsiteSummary): BrandProfile => {
  const textCorpus = [
    summary.site,
    ...summary.aggregate.repeatedMessages,
    ...summary.aggregate.primaryTopics,
    ...summary.pages.flatMap((page) => [page.title, page.metaDescription, ...page.headings, page.bodySummary])
  ].join(" ");

  const archetypeScores = archetypeRules.map((rule) => ({
    name: rule.name,
    score: (textCorpus.match(new RegExp(rule.patterns.source, "gi")) ?? []).length
  }));
  const sorted = archetypeScores.sort((left, right) => right.score - left.score);
  const [primary, secondary] = sorted;
  const confidence = primary && primary.score >= 3 ? "high" : primary && primary.score >= 1 ? "medium" : "low";
  const toneTraits = dedupeSemanticList(summary.aggregate.toneHints.length ? summary.aggregate.toneHints : ["clear"], 6);
  const strengths = dedupeSemanticList(
    [
      summary.aggregate.strongestCTAs.length ? "Clear conversion intent across key pages" : "",
      summary.aggregate.trustSignalSummary.length ? "Uses trust signals to support claims" : "",
      summary.aggregate.primaryTopics.length >= 5 ? "Covers multiple commercial topics" : "",
      toneTraits.includes("authoritative") ? "Projects expertise and credibility" : "",
      toneTraits.includes("warm") ? "Feels approachable and partnership-oriented" : ""
    ].filter(Boolean),
    5
  );
  const weaknesses = dedupeSemanticList(
    [
      summary.aggregate.strongestCTAs.length === 0 ? "Weak or inconsistent CTA language" : "",
      summary.aggregate.trustSignalSummary.length === 0 ? "Limited visible proof points" : "",
      toneTraits.includes("technical") && !toneTraits.includes("clear") ? "May feel dense for non-technical buyers" : "",
      summary.pages.filter((page) => page.pageType === "pricing").length === 0 ? "Pricing intent is not obvious" : ""
    ].filter(Boolean),
    5
  );

  return {
    toneOfVoice: inferVoice(summary),
    toneTraits,
    communicationStyle: dedupeSemanticList(
      [
        summary.aggregate.strongestCTAs.some((cta) => /demo|contact/i.test(cta)) ? "Sales-led" : "Self-serve leaning",
        summary.aggregate.repeatedMessages.length > 0 ? "Message repetition across pages" : "Fragmented messaging",
        summary.aggregate.primaryTopics.length > 6 ? "Broad topic coverage" : "Focused topic coverage"
      ],
      4
    ),
    likelyBrandArchetype: {
      primary: primary?.name ?? "Everyman",
      secondary: secondary?.score ? secondary.name : null,
      confidence,
      rationale:
        primary?.score && primary.score > 0
          ? `Based on recurring language linked to ${primary.name.toLowerCase()} traits across headings, summaries, and repeated messages.`
          : "Based on limited textual signals, so archetype confidence is low."
    },
    brandPersonalityTraits: dedupeSemanticList(
      [...toneTraits, ...summary.aggregate.strongestCTAs.map((cta) => (/(demo|quote|sales)/i.test(cta) ? "commercial" : "educational"))],
      6
    ),
    strengths,
    weaknesses
  };
};

