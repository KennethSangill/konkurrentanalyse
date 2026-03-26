import { dedupeSemanticList } from "@/lib/analysis/comparison";
import { IcpProfile, WebsiteSummary } from "@/types/analysis";

const detectByPattern = (values: string[], pattern: RegExp, label: string) =>
  values.some((value) => pattern.test(value)) ? label : null;

export const inferIcpProfile = (summary: WebsiteSummary): IcpProfile => {
  const evidence = dedupeSemanticList(
    [
      ...summary.aggregate.likelyAudience,
      ...summary.pages.flatMap((page) => page.targetAudienceHints),
      ...summary.pages.flatMap((page) => (page.metadata.painSignals as string[] | undefined) ?? [])
    ],
    16
  );

  const joined = evidence.join(" ");
  const targetCompanySizes = dedupeSemanticList(
    [
      detectByPattern(evidence, /enterprise|global|compliance|governance/i, "enterprise"),
      detectByPattern(evidence, /mid-market|growing teams|scale/i, "mid-market"),
      detectByPattern(evidence, /small business|smb|startup/i, "SMB/startup")
    ].filter(Boolean) as string[],
    4
  );
  const targetIndustries = dedupeSemanticList(
    evidence.filter((item) => /(saas|healthcare|retail|fintech|education|manufacturing|e-commerce|b2b|b2c)/i.test(item)),
    8
  );
  const targetRoles = dedupeSemanticList(
    evidence.filter((item) => /(marketing|sales|operations|finance|ceo|cto|cmo|developer|it|product|hr)/i.test(item)),
    8
  );
  const targetMaturity = dedupeSemanticList(
    [
      /enterprise|global|governance|compliance/i.test(joined) ? "Operationally mature" : "",
      /startup|scale-up|grow fast/i.test(joined) ? "Growth-stage" : "",
      /manual|simplify|easy/i.test(joined) ? "Process-light or resource-constrained" : ""
    ].filter(Boolean),
    4
  );
  const painPointsAddressed = dedupeSemanticList(
    [
      ...summary.pages.flatMap((page) => (page.metadata.painSignals as string[] | undefined) ?? []),
      ...summary.pages.flatMap((page) => page.bodySummary.split(/(?<=[.!?])\s+/).filter((sentence) => /(reduce|improve|automate|scale|compliance|visibility)/i.test(sentence)))
    ],
    10
  );
  const jobsToBeDone = dedupeSemanticList(
    [
      /automation/i.test(joined) ? "Automate manual workflows" : "",
      /visibility|insight|analytics/i.test(joined) ? "Gain clearer performance visibility" : "",
      /compliance|security/i.test(joined) ? "Meet compliance and risk requirements" : "",
      /growth|conversion|pipeline/i.test(joined) ? "Improve commercial performance" : ""
    ].filter(Boolean),
    6
  );
  const primaryRole = targetRoles[0] ?? "Commercial or operational teams";
  const primarySize = targetCompanySizes[0] ?? "mid-market";
  const primaryIndustry = targetIndustries[0] ?? "B2B service or software businesses";

  return {
    targetCompanySizes,
    targetIndustries,
    targetRoles,
    targetMaturity,
    likelyPrimaryICP: `${primarySize} ${primaryIndustry} focused on ${primaryRole.toLowerCase()}`.trim(),
    likelySecondaryICPs: dedupeSemanticList(
      [
        targetRoles[1] ? `${primarySize} teams led by ${targetRoles[1].toLowerCase()}` : "",
        targetIndustries[1] ? `${targetIndustries[1]} operators with similar pains` : ""
      ].filter(Boolean),
      4
    ),
    painPointsAddressed,
    jobsToBeDone,
    evidence
  };
};

