export interface QuestionItem {
  question: string;
  intent: string;
}

export interface AnalysisResult {
  brandMentioned: boolean;
  competitorsMentioned: string[];
  sentiment: "positive" | "neutral" | "negative";
  domainCited?: boolean;
  competitorDomainsCited?: string[];
  aiOverviewTriggered?: boolean;
  aiOverviewReason?: string;
}

export interface QuestionAnalysis {
  question: string;
  intent: string;
  answer?: string;
  sources?: { title: string; url: string; displayUrl?: string; description?: string; position?: number }[];
  searchQueries?: string[];
  analysis?: AnalysisResult;
  status: "pending" | "analyzing" | "done" | "error" | "quota_exceeded";
  selected: boolean;
}

export interface SeoAuditIssue {
  url: string;
  type: "warning" | "success" | "critical";
  category: "Title" | "Meta Description" | "Content" | "Links" | "Headers";
  title: string;
  message: string;
  recommendation: string;
}

export interface OnPageSeoResult {
  url: string;
  title: string;
  titleLength: number;
  titleStatus: "good" | "too_long" | "too_short" | "missing";
  description: string;
  descriptionLength: number;
  descriptionStatus: "good" | "too_long" | "too_short" | "missing";
  wordCount: number;
  h1Count: number;
  h2Count: number;
  linksCount: number;
  schemaReady?: boolean;
  canonicalFound?: boolean;
}

export interface GeoScanResult {
  overallScore: number;
  metrics: { name: string; score: number; comment: string }[];
  recommendations: string[];
  technicalChecks?: {
    robotsTxt: boolean;
    robotsDetails?: string;
    sitemap: boolean;
    sitemapDetails?: string;
    schema: boolean;
    schemaDetails?: string;
    canonical: boolean;
    cleanHtml: boolean;
    robotsUrl?: string;
    sitemapUrl?: string;
  };
  scannedUrls?: string[];
  seoAudit?: {
    score: number;
    passedChecks: number;
    failedChecks: number;
    issues: SeoAuditIssue[];
    onPageResults?: OnPageSeoResult[];
  };
}
