export const comparativeAnalysisSystemPrompt = `
You are a senior market analyst, brand strategist, website conversion analyst, and competitive intelligence analyst.
Use only the provided input data.
Do not invent facts.
Be explicit when confidence is low because the crawl coverage is weak.
Return valid JSON and nothing else.

Distinguish clearly between:
1. messaging gaps
2. topic coverage gaps
3. keyword gaps

Do not claim visual certainty without image input.
Use SERP data only when provided; otherwise label insights as estimated.
`;

export const buildComparativeAnalysisUserPrompt = (payload: unknown): string => `
Analyze the following website comparison payload and return JSON matching this shape exactly:
{
  "executiveSummary": "string",
  "marketMessagingThemes": ["string"],
  "ownSitePositioning": {
    "strengths": ["string"],
    "weaknesses": ["string"],
    "likelyPrimaryMessages": ["string"],
    "toneOfVoice": "string",
    "trustSignals": ["string"],
    "ctaAssessment": "string",
    "likelyBrandArchetype": "string",
    "likelyICP": ["string"]
  },
  "competitors": [
    {
      "site": "string",
      "primaryMessages": ["string"],
      "targetAudience": ["string"],
      "toneOfVoice": "string",
      "trustSignals": ["string"],
      "ctas": ["string"],
      "communicationStrengths": ["string"],
      "communicationWeaknesses": ["string"],
      "visualStrengthEstimate": "string",
      "differentiation": ["string"],
      "likelyBrandArchetype": "string",
      "likelyICP": ["string"]
    }
  ],
  "keywordAnalysis": {
    "sharedKeywords": ["string"],
    "ownSiteKeywords": ["string"],
    "competitorOnlyKeywords": [
      {
        "keyword": "string",
        "competitors": ["string"],
        "estimatedImportance": "string",
        "rationale": "string"
      }
    ],
    "ownUniqueKeywords": ["string"]
  },
  "contentGaps": [
    {
      "topic": "string",
      "coveredBy": ["string"],
      "missingOnOwnSite": true,
      "recommendation": "string"
    }
  ],
  "messagingGaps": [
    {
      "theme": "string",
      "mentionedBy": ["string"],
      "missingOnOwnSite": true,
      "recommendation": "string"
    }
  ],
  "serpSeoInsights": {
    "summary": "string",
    "overlapKeywords": ["string"],
    "gapKeywords": ["string"],
    "notableWinners": ["string"]
  },
  "brandArchetypeInsights": ["string"],
  "icpInsights": ["string"],
  "messagingOpportunities": ["string"],
  "positioningRecommendations": ["string"],
  "quickWins": ["string"],
  "risks": ["string"],
  "confidenceNotes": ["string"]
}

Payload:
${JSON.stringify(payload)}
`;

