export const ctaPatterns = [
  /book demo/i,
  /get started/i,
  /contact sales/i,
  /talk to us/i,
  /request demo/i,
  /start free trial/i,
  /learn more/i,
  /see pricing/i,
  /schedule (a )?demo/i,
  /speak to (an )?expert/i,
  /contact us/i,
  /try for free/i,
  /watch demo/i,
  /get a quote/i
];

export const trustPatterns = [
  /testimonial/i,
  /case stud(y|ies)/i,
  /customer stor(y|ies)/i,
  /trusted by/i,
  /used by/i,
  /certified/i,
  /certification/i,
  /award/i,
  /rating/i,
  /reviews?/i,
  /g2/i,
  /capterra/i,
  /iso\s?\d+/i,
  /soc ?2/i,
  /customers?/i,
  /experts?/i,
  /\b\d+%/i,
  /\b\d+x\b/i
];

export const pageTypeRules: Array<{ type: string; patterns: RegExp[] }> = [
  { type: "pricing", patterns: [/pricing/i, /plans?/i, /subscription/i] },
  { type: "services", patterns: [/services?/i, /consulting/i, /agency/i] },
  { type: "products", patterns: [/products?/i, /platform/i, /software/i] },
  { type: "solutions", patterns: [/solutions?/i] },
  { type: "industries", patterns: [/industr(y|ies)/i, /sectors?/i] },
  { type: "features", patterns: [/features?/i, /capabilities/i] },
  { type: "use-cases", patterns: [/use-cases?/i, /use cases?/i] },
  { type: "cases", patterns: [/cases?/i, /customers?/i, /success stor(y|ies)/i] },
  { type: "resources", patterns: [/resources?/i, /guides?/i, /ebooks?/i, /webinars?/i] },
  { type: "blog", patterns: [/blog/i, /articles?/i, /insights/i] },
  { type: "about", patterns: [/about/i, /company/i, /mission/i] },
  { type: "contact", patterns: [/contact/i, /book/i] }
];

export const excludedPathPatterns = [
  /\/privacy/i,
  /\/terms/i,
  /\/cookie/i,
  /\/login/i,
  /\/signin/i,
  /\/signup/i,
  /\/careers?/i,
  /\/jobs?/i,
  /\/cart/i,
  /\/checkout/i,
  /\/search/i,
  /\/tag\//i,
  /\/category\//i,
  /\/archive/i,
  /\/wp-admin/i,
  /\/feed/i
];

export const firstLevelSignalPatterns = [
  "about",
  "services",
  "products",
  "solutions",
  "industries",
  "pricing",
  "features",
  "contact",
  "customers",
  "cases",
  "resources",
  "blog",
  "use-cases"
];

export const secondLevelSignalPrefixes = [
  "/services/",
  "/products/",
  "/solutions/",
  "/industries/",
  "/features/",
  "/use-cases/",
  "/cases/",
  "/customers/",
  "/resources/",
  "/blog/"
];

export const rolePatterns = [
  /marketing/i,
  /sales/i,
  /revenue/i,
  /operations/i,
  /finance/i,
  /founders?/i,
  /ceo/i,
  /cto/i,
  /cmo/i,
  /product teams?/i,
  /developers?/i,
  /it teams?/i,
  /procurement/i,
  /hr/i
];

export const companySizePatterns = [
  /small business/i,
  /smb/i,
  /mid-market/i,
  /enterprise/i,
  /scale-up/i,
  /startup/i,
  /global teams?/i
];

export const industryPatterns = [
  /saas/i,
  /e-?commerce/i,
  /healthcare/i,
  /fintech/i,
  /manufacturing/i,
  /education/i,
  /retail/i,
  /legal/i,
  /real estate/i,
  /b2b/i,
  /b2c/i
];

export const painPatterns = [
  /manual work/i,
  /inefficient/i,
  /slow/i,
  /complex/i,
  /compliance/i,
  /security/i,
  /fragmented/i,
  /visibility/i,
  /automation/i,
  /scale/i,
  /growth/i,
  /conversion/i,
  /pipeline/i,
  /retention/i
];

