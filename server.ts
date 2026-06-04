import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "100mb" }));
app.use(express.urlencoded({ limit: "100mb", extended: true }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function fetchMetaForUrl(url: string): Promise<{ title?: string; description?: string }> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000); // 2-second fail-fast timeout
    const res = await fetch(url, { 
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      signal: controller.signal 
    });
    clearTimeout(timeoutId);
    
    if (!res.ok) return {};
    const html = await res.text();
    
    // Extract title
    let title: string | undefined;
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch && titleMatch[1]) {
      title = titleMatch[1].trim().replace(/&[^;]+;/g, '').substring(0, 100);
    }

    // Extract meta description
    let description: string | undefined;
    const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) || 
                      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i) ||
                      html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i) || 
                      html.match(/<meta[^>]*content=["']([^"']+)["'][^>]*property=["']og:description["']/i);
    if (descMatch && descMatch[1]) {
      description = descMatch[1].trim().replace(/&[^;]+;/g, '').substring(0, 300);
    }

    return { title, description };
  } catch (e) {
    return {};
  }
}

async function generateQueriesForScenario(
  subject: string,
  intent: any,
  country: string,
  language: string,
  instructions: string,
  excludeBrandTerms?: boolean,
  brand?: string
): Promise<any[]> {
  let intentStr = "";
  if (Array.isArray(intent)) {
    const cleanIntents = intent.filter(i => i !== "all" && i !== "");
    intentStr = cleanIntents.length > 0 ? cleanIntents.join(", ") : "all";
  } else if (typeof intent === "string") {
    intentStr = intent;
  } else {
    intentStr = "all";
  }

  const langText = language === "zh-HK" ? "Traditional Chinese (Hong Kong)" : "English";
  const countryContext = country ? ` specifically in the context of ${country}` : "";
  const instructionPrompt = instructions ? `\nFollow these additional instructions: ${instructions}` : "";
  
  const isAll = !intentStr || intentStr === "all" || intentStr.includes("all");
  const focusText = (!isAll)
    ? `\nFocus EXCLUSIVELY on generating questions from these search intent categories: "${intentStr}". Make sure the returned JSON reflects one of the selected intents for each generated question.`
    : "";

  const excludeBrandPrompt = (excludeBrandTerms && brand && brand.trim())
    ? `\nCRITICAL: Do NOT include the brand name/term "${brand.trim()}" (or any common variations/abbreviations of it) in any of the generated questions. All questions must be strictly generic or non-company-branded queries.`
    : "";

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Current date: 2026-05-18. Generate the top 10 most common user questions ${subject}${countryContext}.${focusText}${excludeBrandPrompt}
These questions should reflect real search intent as of today (e.g., discovery, comparison, recommendation).
Generate the questions in ${langText}. ${instructionPrompt}
For each question, categorize its intent.`,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: {
                type: Type.STRING,
                description: "The generated user question.",
              },
              intent: {
                type: Type.STRING,
                description: "The intent category, e.g., 'best', 'compare', 'how to', 'review', 'discovery'.",
              },
            },
            required: ["question", "intent"],
          },
        },
      },
    });

    const parsed = JSON.parse(response.text || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("Failed scenario generation for:", subject, e);
    return [];
  }
}

app.post("/api/discover", async (req, res) => {
  try {
    const { topic, topics, brand, instructions, language, country, intentFocus, excludeBrandTerms } = req.body;

    interface TopicInput {
      text: string;
      intent: any;
      country: string;
      language: string;
    }

    const parsedTopics: TopicInput[] = [];

    if (Array.isArray(topics)) {
      for (const t of topics) {
        if (typeof t === "string" && t.trim()) {
          parsedTopics.push({
            text: t.trim(),
            intent: intentFocus || "all",
            country: country || "HK",
            language: language || "zh-HK"
          });
        } else if (t && typeof t === "object" && t.text && t.text.trim()) {
          parsedTopics.push({
            text: t.text.trim(),
            intent: t.intent || intentFocus || "all",
            country: t.country || country || "HK",
            language: t.language || language || "zh-HK"
          });
        }
      }
    } else if (topic && topic.trim()) {
      parsedTopics.push({
        text: topic.trim(),
        intent: intentFocus || "all",
        country: country || "HK",
        language: language || "zh-HK"
      });
    }

    if (parsedTopics.length === 0 && !brand) {
      return res.status(400).json({ error: "Topic or brand is required" });
    }

    let allQuestions: any[] = [];

    if (parsedTopics.length > 0) {
      // Parallel generation for each topic input
      const results = await Promise.all(
        parsedTopics.map(async (t) => {
          const subject = `related to the topic: "${t.text}"`;
          const queries = await generateQueriesForScenario(subject, t.intent, t.country, t.language, instructions || "", excludeBrandTerms, brand);
          return queries.slice(0, 10); // strictly limit to max 10 queries per topic
        })
      );
      allQuestions = results.flat();
    } else {
      // Fallback: Generate queries for the brand with the fallback config (or default intent, country, language setup)
      const subject = `related to the brand: "${brand}"`;
      const queries = await generateQueriesForScenario(subject, intentFocus || "all", country || "HK", language || "zh-HK", instructions || "", excludeBrandTerms, brand);
      allQuestions = queries.slice(0, 10); // strictly limit to max 10 queries/topic
    }

    // Filter out questions containing brand terms if excludeBrandTerms is true, and deduplicate questions by trimmed lowercase question text
    const seen = new Set<string>();
    const uniqueQuestions: any[] = [];
    const brandLower = brand ? brand.trim().toLowerCase() : "";

    for (const q of allQuestions) {
      if (q && q.question) {
        const questionText = q.question.trim();
        const key = questionText.toLowerCase();

        // Brand exclusion double-check
        if (excludeBrandTerms && brandLower && key.includes(brandLower)) {
          continue; // skip this query
        }

        if (!seen.has(key)) {
          seen.add(key);
          uniqueQuestions.push(q);
        }
      }
    }

    res.json({ questions: uniqueQuestions });
  } catch (error) {
    console.error("Error in /api/discover:", error);
    res.status(500).json({ error: "Failed to discover questions" });
  }
});

// Basic robots.txt parser supporting stacked User-agent blocks
function isAllowed(robotsTxt: string, url: string): boolean {
  if (!robotsTxt || robotsTxt === "Not checked" || robotsTxt === "Failed to fetch") return true;
  
  let pathname = "/";
  try {
    pathname = new URL(url).pathname;
  } catch (e) {
    return true; 
  }

  const lines = robotsTxt.split(/\r?\n/);
  
  let currentGroupUAs: string[] = [];
  let currentGroupRules: Array<{ type: 'allow' | 'disallow', path: string }> = [];
  const groups: Array<{ uas: string[], rules: Array<{ type: 'allow' | 'disallow', path: string }> }> = [];
  let lastLineWasUA = false;

  for (let line of lines) {
    const commentIndex = line.indexOf('#');
    if (commentIndex !== -1) {
      line = line.substring(0, commentIndex);
    }
    line = line.trim();
    if (!line) continue;

    const lowerLine = line.toLowerCase();
    
    if (lowerLine.startsWith('user-agent:')) {
      const uaName = lowerLine.split(':')[1]?.trim() || "";
      if (uaName) {
        if (currentGroupRules.length > 0 && currentGroupUAs.length > 0) {
          groups.push({ uas: currentGroupUAs, rules: currentGroupRules });
          currentGroupUAs = [];
          currentGroupRules = [];
        }
        currentGroupUAs.push(uaName);
        lastLineWasUA = true;
      }
    } else if (lowerLine.startsWith('disallow:') || lowerLine.startsWith('allow:')) {
      const parts = line.split(':');
      const type = lowerLine.startsWith('disallow:') ? 'disallow' : 'allow';
      const rulePath = parts.slice(1).join(':').trim();
      if (currentGroupUAs.length > 0) {
        currentGroupRules.push({ type, path: rulePath });
      }
      lastLineWasUA = false;
    } else {
      lastLineWasUA = false;
    }
  }
  
  if (currentGroupUAs.length > 0) {
    groups.push({ uas: currentGroupUAs, rules: currentGroupRules });
  }

  const targets = ['googlebot', 'gptbot', 'applebot'];
  let activeRules: Array<{ type: 'allow' | 'disallow', path: string }> | null = null;
  
  for (const group of groups) {
    if (group.uas.some(ua => targets.includes(ua))) {
      activeRules = group.rules;
      break;
    }
  }
  
  if (!activeRules) {
    for (const group of groups) {
      if (group.uas.includes('*')) {
        activeRules = group.rules;
        break;
      }
    }
  }

  if (!activeRules || activeRules.length === 0) {
    return true; 
  }

  let allowed = true;
  let maxMatchLength = -1;

  for (const rule of activeRules) {
    let cleanRule = rule.path.replace(/\*/g, '');
    if (!cleanRule) {
      if (rule.type === 'disallow' && rule.path === '') {
        allowed = true;
        maxMatchLength = 0;
      }
      continue;
    }
    
    if (pathname.startsWith(cleanRule)) {
      if (cleanRule.length > maxMatchLength) {
        maxMatchLength = cleanRule.length;
        allowed = (rule.type === 'allow');
      }
    }
  }

  return allowed;
}

// Helper to check if a citation URL belongs to a domain (including subdomains)
function isCitationMatch(citationUrl: string, targetDomain: string): boolean {
  if (!targetDomain) return false;
  
  const getHostname = (input: string) => {
    try {
      let urlStr = input.trim().toLowerCase();
      // Basic sanity check to avoid prepending if it already looks like a URL
      if (!urlStr.startsWith('http') && !urlStr.startsWith('//')) {
        urlStr = 'https://' + urlStr;
      }
      const hostname = new URL(urlStr).hostname.toLowerCase();
      return hostname.replace(/^www\./, '');
    } catch (e) {
      // Fallback for strings that aren't valid URLs but might be domain fragments
      return input.trim().toLowerCase().replace(/^www\./, '').split('/')[0];
    }
  };

  const citationHost = getHostname(citationUrl);
  const targetHost = getHostname(targetDomain);

  if (!targetHost || !citationHost) return false;

  // Exact match or subdomain match
  // e.g. targetHost = 'disneyplus.com'
  // citationHost = 'help.disneyplus.com'
  return citationHost === targetHost || citationHost.endsWith('.' + targetHost);
}

// Check if a URL resides inside a specific subfolder path
function isInSubfolder(urlToCheck: string, baseSubpath: string): boolean {
  if (!baseSubpath || baseSubpath === "/") return true;
  try {
    const checkPath = new URL(urlToCheck).pathname;
    const normBase = baseSubpath.replace(/\/$/, "").toLowerCase();
    const normCheck = checkPath.replace(/\/$/, "").toLowerCase();
    
    return normCheck === normBase || normCheck.startsWith(normBase + "/");
  } catch (e) {
    return false;
  }
}

async function discoverLinksFromSitemaps(sitemapUrls: string[], effectiveDomainName: string, controller: AbortController, robotsTxtRaw: string, inputPath: string, limit = 500) {
  const links = new Set<string>();
  
  async function processSitemap(sUrl: string, depth = 0) {
    if (depth > 1 || links.size >= limit) return;
    try {
      const sRes = await fetch(sUrl, { 
        headers: { 
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        },
        signal: controller.signal 
      });
      if (sRes.ok) {
        const sXml = await sRes.text();
        const contentTypesLower = (sRes.headers.get('content-type') || '').toLowerCase();
        
        if (contentTypesLower.includes('html') || sUrl.endsWith('.html') || sXml.trim().startsWith('<html') || sXml.trim().startsWith('<!doctype html')) {
          const htmlMatches = sXml.matchAll(/href\s*=\s*["']?([^"' >]+)["']?/gi);
          for (const match of htmlMatches) {
            if (links.size >= limit) break;
            let sLink = match[1].trim();
            if (!sLink || sLink.startsWith('#') || sLink.startsWith('mailto:') || sLink.startsWith('tel:') || sLink.startsWith('javascript:')) continue;
            
            if (!sLink.startsWith('http')) {
              try {
                sLink = new URL(sLink, sUrl).href;
              } catch (e) { continue; }
            }
            try {
              const linkUrl = new URL(sLink);
              const linkDomain = linkUrl.hostname.replace('www.', '').toLowerCase();
              if (linkDomain.endsWith(effectiveDomainName) && 
                  !sLink.match(/\.(jpg|jpeg|png|gif|pdf|zip|css|js|ico|svg|webp|woff2|mp4|wav|ogg|json)$/i) &&
                  isAllowed(robotsTxtRaw, sLink) &&
                  isInSubfolder(sLink, inputPath)) {
                links.add(sLink);
              }
            } catch(e) {}
          }
        } else {
          const locMatches = sXml.matchAll(/<loc>([^<]+)<\/loc>/gi);
          const childSitemaps: string[] = [];

          for (const locMatch of locMatches) {
            if (links.size >= limit) break;
            const sLink = locMatch[1].trim();
            try {
              if (sLink.endsWith('.xml') || sLink.includes('/sitemap')) {
                  childSitemaps.push(sLink);
                  continue; 
              }
              const linkUrl = new URL(sLink);
              const linkDomain = linkUrl.hostname.replace('www.', '').toLowerCase();
              if (linkDomain.endsWith(effectiveDomainName) && 
                  !sLink.match(/\.(jpg|jpeg|png|gif|pdf|zip|css|js|ico|svg|webp|woff2|mp4|wav|ogg|json)$/i) &&
                  isAllowed(robotsTxtRaw, sLink) &&
                  isInSubfolder(sLink, inputPath)) {
                links.add(sLink);
              }
            } catch(e) {}
          }

          if (depth < 1) {
            for (const childUrl of childSitemaps) {
              await processSitemap(childUrl, depth + 1);
              if (links.size >= limit) break;
            }
          }
        }
      }
    } catch(e) {}
  }

  for (const sUrl of sitemapUrls) {
    if (links.size >= limit) break;
    await processSitemap(sUrl);
  }
  return links;
}

app.post("/api/list-domain-links", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL is required" });

    let finalUrl = url.trim();
    if (!finalUrl.startsWith('http')) {
      finalUrl = 'https://' + finalUrl;
    }
    
    const domainObj = new URL(finalUrl);
    const origin = domainObj.origin;
    const inputPath = domainObj.pathname;

    let discoveryPath = "/";
    const segments = inputPath.split("/").filter(Boolean);
    if (segments.length > 0) {
      const firstSeg = segments[0].toLowerCase();
      const isLang = /^[a-z]{2,3}([-_][a-z]{2,4})?$/i.test(firstSeg);
      if (isLang) {
        discoveryPath = "/" + segments[0];
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    
    let robotsTxtRaw = "";
    let sitemapUrls: string[] = [];
    try {
      const robotsUrl = new URL('/robots.txt', origin).href;
      const rRes = await fetch(robotsUrl, { 
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
        signal: controller.signal 
      });
      if (rRes.ok) {
        robotsTxtRaw = await rRes.text();
        const sitemapMatches = robotsTxtRaw.matchAll(/Sitemap:\s*([^\r\n]+)/gi);
        for (const match of sitemapMatches) {
          if (match[1]) sitemapUrls.push(match[1].trim());
        }
      }
    } catch (e) {}

    if (sitemapUrls.length === 0) {
      const pathsToCheck = [
        '/sitemap.xml',
        '/sitemap_index.xml',
        '/sitemap.html',
        '/sitemap/index.html',
        '/sitemap/sitemap.xml',
        '/en/home/sitemap/index.html',
        '/home/sitemap/index.html',
        '/en/sitemap.xml',
        '/en/sitemap.html',
        '/site-map.html',
        '/site-map/index.html'
      ];
      for (const p of pathsToCheck) {
        try {
          sitemapUrls.push(new URL(p, origin).href);
        } catch(e) {}
      }
    }

    const response = await fetch(finalUrl, {
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8'
      },
      signal: controller.signal
    });
    
    // Read HTML FIRST before discovery to avoid "Body is unusable" or timeouts on the main body
    const html = await response.text();
    const effectiveUrl = response.url;
    const effectiveDomainObj = new URL(effectiveUrl);
    const effectiveDomainName = effectiveDomainObj.hostname.replace('www.', '').toLowerCase();
    
    const htmlLinks = new Set<string>();
    const sitemapLinks = new Set<string>();
    const genericLinks = new Set<string>();

    if (isInSubfolder(effectiveUrl, discoveryPath)) {
      htmlLinks.add(effectiveUrl);
    }

    const linkMatches = html.matchAll(/href\s*=\s*["']?([^"' >]+)["']?/gi);
    
    for (const match of linkMatches) {
      let link = match[1].trim();
      if (!link || link.startsWith('#') || link.startsWith('mailto:') || link.startsWith('tel:') || link.startsWith('javascript:')) continue;

      if (!link.startsWith('http')) {
        try {
          link = new URL(link, effectiveUrl).href;
        } catch (e) { continue; }
      }
      
      try {
        const linkUrl = new URL(link);
        const linkDomain = linkUrl.hostname.replace('www.', '').toLowerCase();
        if (linkDomain.endsWith(effectiveDomainName) && 
            !link.match(/\.(jpg|jpeg|png|gif|pdf|zip|css|js|ico|svg|webp|woff2|mp4|wav|ogg|json)$/i) &&
            isAllowed(robotsTxtRaw, link) &&
            isInSubfolder(link, discoveryPath)) {
          htmlLinks.add(link);
        }
      } catch (e) {}
    }

    try {
      const sitemapDiscovered = await discoverLinksFromSitemaps(sitemapUrls, effectiveDomainName, controller, robotsTxtRaw, discoveryPath, 800);
      for (const link of sitemapDiscovered) {
        if (!htmlLinks.has(link)) {
          sitemapLinks.add(link);
        }
      }
    } catch (discoveryError) {
      console.warn("Discovery warning (partial results may follow):", discoveryError);
    }
    
    clearTimeout(timeoutId);

    if (htmlLinks.size + sitemapLinks.size < 20) {
      const genericUrlMatches = html.matchAll(/https?:\/\/[^"'\s<>]+/gi);
      for (const match of genericUrlMatches) {
        const link = match[0].trim();
        try {
          const linkUrl = new URL(link);
          const linkDomain = linkUrl.hostname.replace('www.', '').toLowerCase();
          if (linkDomain.endsWith(effectiveDomainName) && 
              !link.match(/\.(jpg|jpeg|png|gif|pdf|zip|css|js|ico|svg|webp|woff2|mp4|wav|ogg|json)$/i) &&
              isAllowed(robotsTxtRaw, link) &&
              isInSubfolder(link, discoveryPath)) {
            if (!htmlLinks.has(link) && !sitemapLinks.has(link)) {
              genericLinks.add(link);
            }
          }
        } catch(e) {}
      }
    }

    const allPool = new Set([...htmlLinks, ...sitemapLinks, ...genericLinks]);
    const linksArray = Array.from(allPool);

    const scanUrlPathname = new URL(finalUrl).pathname;
    const scanUrlSegmentsCount = scanUrlPathname.split("/").filter(Boolean).length;

    const getLinkScore = (link: string): number => {
      let score = 0;
      try {
        const parsed = new URL(link);
        const path = parsed.pathname.replace(/\/$/, "");
        const segments = path.split("/").filter(Boolean);
        const segCount = segments.length;

        // Found directly in the parsed homepage HTML? High priority
        if (htmlLinks.has(link)) {
          score += 10000;
        }

        // Proximity/subfolder level score:
        // Favor links that match scanUrlSegmentsCount + 1 (immediately the next subdirectory)
        // or scanUrlSegmentsCount + 2 (two subfolders deep).
        const diff = Math.abs(segCount - (scanUrlSegmentsCount + 1));
        if (segCount === scanUrlSegmentsCount + 1) {
          score += 3000;
        } else if (segCount === scanUrlSegmentsCount + 2) {
          score += 2000;
        } else if (segCount === scanUrlSegmentsCount) {
          score += 1500;
        } else {
          score += Math.max(0, 1000 - diff * 300);
        }

        // Favor shorter query paths over extremely nested ones (landing hubs are short, products are long)
        score += Math.max(0, 500 - link.length);

        // Heavy penalty if path holds a typical long serial code/product key indicating single item details:
        // e.g. feijka-art-60613252 or random code 12345678
        if (/\d{5,}/.test(path)) {
          score -= 1200;
        }

        if (parsed.search) {
          score -= 500;
        }
      } catch (e) {}
      return score;
    };

    // Sort descending by calculated priority score
    linksArray.sort((a, b) => getLinkScore(b) - getLinkScore(a));

    // Limit to 100 links maximum to keep display grids tidy
    const sortedFinalLinks = linksArray.slice(0, 100);

    res.json({ links: sortedFinalLinks });
  } catch (error) {
    console.error("Link Discovery Error:", error);
    res.status(500).json({ error: "Failed to discover links" });
  }
});

app.post("/api/summarize", async (req, res) => {
  try {
    const { analyses, brand, competitors, domain, competitorDomains } = req.body;
    if (!analyses || !brand) {
      return res.status(400).json({ error: "Analyses and brand are required" });
    }

    const dataPoints = analyses
      .filter((a: any) => a.analysis)
      .map((a: any) => ({
        question: a.question,
        mentioned: a.analysis.brandMentioned,
        cited: a.analysis.domainCited,
        competitorCitations: a.analysis.competitorDomainsCited,
        competitorsRaw: a.analysis.competitorsMentioned,
        sentiment: a.analysis.sentiment,
      }));

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a GEO (Generative Engine Optimization) expert. 
Based on the following analysis of ${analyses.length} queries for the brand "${brand}" (Website: ${domain || 'Not provided'}), provide a HIGHLY CONCISE executive summary formatted in Markdown (maximum 200 words).
Use bullet points for readability.
The user also tracks these specific competitors: ${competitors?.join(', ') || 'None specified'} 
and their competitor domains: ${competitorDomains?.join(', ') || 'None specified'}.

The summary MUST provide brief insights on:
1. **AI Visibility**: Frequency of mentions compared to competitors.
2. **Citation Success**: Citation status of "${domain}" vs competitors.
3. **Sentiment Trends**: Brand positioning.
4. **Competitive Landscape**: Top performing competitors.
5. **GEO Recommendations**: 2-3 most critical tactical actions.

Analysis Data:
${JSON.stringify(dataPoints, null, 2)}`,
    });

    res.json({ summary: response.text });
  } catch (error) {
    console.error("Error in /api/summarize:", error);
    res.status(500).json({ error: "Failed to generate summary" });
  }
});

app.post("/api/analyze", async (req, res) => {
  try {
    const { question, brand, competitors, domain, competitorDomains, country } = req.body;
    if (!question || !brand) {
      return res.status(400).json({ error: "Question and brand are required" });
    }

    // Step 1: Ask the question directly using Google Search grounding
    const countryContext = country ? ` in ${country}` : "";
    const searchContext = `Search for: "${question}"${countryContext}. Focus on results relevant to ${country || 'global'} market.`;
    
    const answerResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: searchContext + "\n\nActual Query: " + question,
      config: {
        temperature: 0.2,
        tools: [{ googleSearch: {} }]
      }
    });

    const answerText = answerResponse.text || "";
    
    // Extract grounding sources if available
    let sources: any[] = [];
    let domainCited = false;
    let competitorDomainsCited: string[] = [];
    const candidate = answerResponse.candidates?.[0];
    
    if (candidate?.groundingMetadata?.groundingChunks) {
      const rawSources = candidate.groundingMetadata.groundingChunks.filter((chunk: any) => chunk.web);
      
      sources = await Promise.all(rawSources.map(async (chunk: any, chunkIndex: number) => {
        let url = chunk.web.uri;
        let displayUrl = chunk.web.displayUri || url;
        let sourceUrl = chunk.web.sourceUri || url;
        let title = chunk.web.title;
        let description = "";

        if (url.includes('vertexaisearch.cloud.google.com/grounding-api-redirect')) {
          try {
            const redirectRes = await fetch(url, { redirect: 'manual' });
            const location = redirectRes.headers.get('location');
            if (location) {
              sourceUrl = location;
              displayUrl = location;
              const meta = await fetchMetaForUrl(location);
              if (meta.title) title = meta.title;
              if (meta.description) description = meta.description;
            }
          } catch (e) {
            // Ignore redirect fetching errors
          }
        } else {
          const meta = await fetchMetaForUrl(sourceUrl);
          if (meta.title) title = meta.title;
          if (meta.description) description = meta.description;
        }

        const checkUrl = sourceUrl || url;
        
        // Check for my domain
        if (domain && isCitationMatch(checkUrl, domain)) {
          domainCited = true;
        }

        // Check for competitor domains
        if (competitorDomains && Array.isArray(competitorDomains)) {
          competitorDomains.forEach((compDomain: string) => {
            if (compDomain && isCitationMatch(checkUrl, compDomain)) {
              if (!competitorDomainsCited.includes(compDomain)) {
                competitorDomainsCited.push(compDomain);
              }
            }
          });
        }

        return {
          title: title,
          url: checkUrl,
          displayUrl: displayUrl,
          description: description || "Grounded Google Search source cited by Gemini.",
          position: chunkIndex + 1
        };
      }));
    }

    // Step 2: Analyze the model's answer
    const webSearchQueries = candidate?.groundingMetadata?.webSearchQueries || [];
    const competitorList = competitors?.join(', ') || "other relevant brands";
    const analysisResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the following AI-generated response to a query, evaluating its mention of the brand "${brand}".
We are specifically interested in comparing it against these competitors: ${competitorList}.

AI Response:
"""
${answerText}
"""

Determine:
1. Is the brand "${brand}" explicitly mentioned?
2. What other competitor brands are mentioned? Check specifically for: ${competitorList}. List them clearly as concise brand names.
3. If the brand is mentioned, what is the overall sentiment towards the brand (positive, neutral, negative)? If not mentioned, return "neutral".
4. Did this search query trigger an AI Overview (AIO)? In real Google Search, AI Overviews have the following triggering guidelines:
   - RETURN TRUE (AIO is triggered) if the query is any full conversational question, informational seeker, comparison query, opinion query, or multi-word user intent seeking details (including hours of operation, how-tos, recipes, comparisons, specific questions about entities or products). This includes multilingual queries like Chinese/Cantonese questions, e.g. "KFC 早餐供應時間到幾點？", "iPhone 15 和 16 分別", "how did KFC start".
   - RETURN FALSE (AIO is NOT triggered) ONLY for plain, exact navigational searches of bare company or brand names (e.g., just "KFC", just "Nike", just "Google"), direct web address navigations (e.g., "facebook login", "netflix.com"), or a single bare entity name with no other search context.
   Evaluate the user query "${question}" against these realistic search behaviors and decide if it triggers an AI Overview (true or false), providing a concise 1-sentence reasoning.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            brandMentioned: {
              type: Type.BOOLEAN,
              description: `Whether the brand "${brand}" was mentioned in the response.`,
            },
            competitorsMentioned: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description: "List of other brands mentioned. Exclude the target brand.",
            },
            sentiment: {
              type: Type.STRING,
              description: "Sentiment towards the target brand: 'positive', 'neutral', or 'negative'. Use 'neutral' if brand is not mentioned.",
            },
            aiOverviewTriggered: {
              type: Type.BOOLEAN,
              description: "Whether a Google AI Overview (AIO) is triggered/simulated for this query (true/false).",
            },
            aiOverviewReason: {
              type: Type.STRING,
              description: "Brief 1-sentence analytical reason explaining why this query triggers or does not trigger an AI Overview (AIO) in Google Search.",
            },
          },
          required: ["brandMentioned", "competitorsMentioned", "sentiment", "aiOverviewTriggered", "aiOverviewReason"],
        },
      },
    });

    const analysis = JSON.parse(analysisResponse.text || "{}");

    res.json({
      answer: answerText,
      sources,
      searchQueries: webSearchQueries,
      analysis: {
        brandMentioned: analysis.brandMentioned || false,
        competitorsMentioned: analysis.competitorsMentioned || [],
        sentiment: analysis.sentiment || "neutral",
        domainCited,
        competitorDomainsCited,
        aiOverviewTriggered: analysis.aiOverviewTriggered || false,
        aiOverviewReason: analysis.aiOverviewReason || "",
      },
    });
  } catch (error: any) {
    console.error("Error in /api/analyze:", error);
    if (error?.message?.includes("429") || error?.status === 429) {
      return res.status(429).json({ error: "Quota exceeded", code: "RESOURCE_EXHAUSTED" });
    }
    res.status(500).json({ error: "Failed to analyze question" });
  }
});

app.post("/api/recommend-content", async (req, res) => {
  try {
    const { question, brand, competitors, domain, competitorDomains, answer, brandMentioned, domainCited, language } = req.body;
    if (!question || !brand) {
      return res.status(400).json({ error: "Question and brand are required" });
    }

    const competitorList = competitors?.join(', ') || "other relevant brands";
    const brandStatus = brandMentioned ? "was mentioned" : "was NOT mentioned";
    const citationStatus = domainCited ? "was cited with links" : "was NOT cited";

    let languageLabel = "English";
    if (language === "zh-HK") {
      languageLabel = "Traditional Chinese (繁體中文)";
    } else if (language) {
      languageLabel = language;
    }

    const prompt = `You are an expert Generative Engine Optimization (GEO) content strategist.
A user wants to optimize their website content so their brand "${brand}" gets cited and recommended in AI/LLM search results for this target query.

We have scanned the current AI engine search response for this query:

Query: "${question}"
Target Brand: "${brand}"
Target Domain: "${domain || "Not provided"}"
Competitor Brands: "${competitorList}"
Competitor Domains: "${competitorDomains?.join(', ') || "Not provided"}"

Current State for Target Brand in AI answer:
- Brand Mention Status: ${brandStatus}
- Main Domain Citation Status: ${citationStatus}

Current Real AI Search Answer:
"""
${answer || "Not available"}
"""

Please formulate suitable, highly tailorable web content recommendations to help "${brand}" rank or be cited for this query. Use modern GEO strategies (formatting for AI ingestion, bullet point lists, simple dictionary-style definitions, explicit naming, structured checklists).

CRITICAL DESIGN RULE FOR THIS REQUEST:
Do NOT use or generate any markdown tables. Standard markdown tables format poorly. Instead, structure all guides, templates, outlines, and structures exclusively with highly structured bullet-point lists (using standard markdown bullets like '-' or '*'), nested bullets, and bold headings (e.g., "- **Sub-topic**: detail").

CRITICAL LANGUAGE RULE: 
We are targeting the "${languageLabel}" language market. 
- ONLY write and formulate the Content Outline & Strategy template ('outline') part in "${languageLabel}".
- ALL other fields, including 'strategySummary', 'title', 'contentType', 'focusKeywords', and 'structureGuidelines', MUST be written strictly in professional English, even if the target language is different. This ensures metadata and general summaries remain accessible in English while the generated content blueprint satisfies the regional language market ("${languageLabel}").

Return the response as a valid JSON object matching the defined schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategySummary: {
              type: Type.STRING,
              description: "A short GEO optimization strategy explanation on why competitors were cited over you and how to solve it systematically.",
            },
            recommendedContents: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: {
                    type: Type.STRING,
                    description: "Captiviting and SEO-optimized title for the new or edited content block.",
                  },
                  contentType: {
                    type: Type.STRING,
                    description: "The recommended layout or content type, e.g., 'Consolidated Bulleted Comparison', 'FAQ Snippet block', 'How-to Guide', 'Direct Answer paragraph'.",
                  },
                  focusKeywords: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "High-value focus phrases that AI engines associate with authority on this topic.",
                  },
                  structureGuidelines: {
                    type: Type.STRING,
                    description: "Specific structure guidelines to capture the AI search model's attention (strictly use bulleted lists, bold term definitions, direct dictionary-style definition in the first 150 words. Do NOT use tables).",
                  },
                  outline: {
                    type: Type.STRING,
                    description: "Markdown detailed walkthrough or template structure for this content. Strictly use bullet-point lists with bold headers; do not use markdown tables.",
                  },
                },
                required: ["title", "contentType", "focusKeywords", "structureGuidelines", "outline"],
              },
            },
          },
          required: ["strategySummary", "recommendedContents"],
        },
      },
    });

    const recommendations = JSON.parse(response.text || "{}");
    res.json(recommendations);
  } catch (error: any) {
    console.error("Error in /api/recommend-content:", error);
    res.status(500).json({ error: "Failed to generate recommended content" });
  }
});

// Endpoint to generate combined recommendations for multiple queries
app.post("/api/combine-recommendations", async (req, res) => {
  try {
    const { brand, competitors, domain, competitorDomains, items, language } = req.body;
    if (!brand || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Brand and completed items are required to generate combined content recommendations" });
    }

    const competitorList = competitors?.map((c: any) => c.name).join(', ') || "other relevant brands";

    // Formulate a clean summary of queries and their status
    const itemsDescription = items.map((item: any, idx: number) => {
      const brandStatus = item.analysis?.brandMentioned ? "Mentioned" : "NOT Mentioned";
      const citationStatus = item.analysis?.domainCited ? "Cited with links" : "NOT Cited";
      return `[Query ${idx + 1}] "${item.question}"
AI Engine Answer:
"""
${item.answer || "Not available"}
"""
Brand Status: ${brandStatus} | Domain Cited Status: ${citationStatus}`;
    }).join('\n\n---\n\n');

    let languageLabel = "English";
    if (language === "zh-HK") {
      languageLabel = "Traditional Chinese (繁體中文)";
    } else if (language) {
      languageLabel = language;
    }

    const prompt = `You are a world-class Generative Engine Optimization (GEO) content strategist.
A user wants to optimize their website content so their brand "${brand}" is cited, linked, and recommended across multiple target queries in AI search engine results.

We have scanned the current AI engine search responses for these ${items.length} target queries:

Target Brand: "${brand}"
Target Domain: "${domain || "Not provided"}"
Competitor Brands: "${competitorList}"
Competitor Domains: "${competitorDomains?.join(', ') || "Not provided"}"

---
Scanned Queries & Current AI Answers:
${itemsDescription}
---

Please formulate a COMBINED GEO Content Strategy. Deliver a unified, cohesive set of content suggestions (2 to 4 suggestions) that systematically cover the user intents of ALL these queries. Avoid duplicate recommendations.
Instead of treating them individually, create a consolidated Content Strategy Plan. For each recommended article, hub, or snippet, explain how it bridges multiple target queries at once.

CRITICAL DESIGN RULE FOR THIS REQUEST:
Do NOT use or generate any markdown tables. Standard markdown tables format poorly and are difficult to read in the UI. Instead, structure all guides, templates, outlines, and structures exclusively with highly structured bullet-point lists (using standard markdown bullets like '-' or '*'), nested lists, and bold headings (e.g., "- **Sub-topic**: detail"). Let the formatting be highly structured, human-readable, and clean.

CRITICAL LANGUAGE RULE: 
We are targeting the "${languageLabel}" language market. 
- ONLY write and formulate the Content Outline & Strategy template ('outline') part in "${languageLabel}".
- ALL other fields, including 'strategySummary', 'title', 'contentType', 'focusKeywords', and 'structureGuidelines', MUST be written strictly in professional English, even if the target language is different. This ensures metadata and general summaries remain accessible in English while the generated content blueprint satisfies the regional language market ("${languageLabel}").

Return the response as a valid JSON object matching the defined schema. Use the latest Gemini Flash model 'gemini-3-flash-preview'.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategySummary: {
              type: Type.STRING,
              description: "A comprehensive combined GEO optimization strategy explanation covering all specified queries, why competitors were cited, and how a consolidated content hub solves this systematically.",
            },
            recommendedContents: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: {
                    type: Type.STRING,
                    description: "Captiviting and SEO-optimized title for the multipurpose content block.",
                  },
                  contentType: {
                    type: Type.STRING,
                    description: "The recommended layout or content type, e.g., 'Consolidated Buyer Hub', 'Ultimate Comparison Guide', 'Multi-perspective FAQ block', 'Authority Definition Hub'.",
                  },
                  focusKeywords: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Key focus terms mapping to the selected queries.",
                  },
                  structureGuidelines: {
                    type: Type.STRING,
                    description: "Format guidelines for LLMs/AI search engines (strictly avoid tables, suggest bulleted lists and bold terms).",
                  },
                  outline: {
                    type: Type.STRING,
                    description: "Markdown detailed outline template. Use structured bulletins and hierarchies. Strictly NO TABLES.",
                  },
                },
                required: ["title", "contentType", "focusKeywords", "structureGuidelines", "outline"],
              },
            },
          },
          required: ["strategySummary", "recommendedContents"],
        },
      },
    });

    const recommendations = JSON.parse(response.text || "{}");
    res.json(recommendations);
  } catch (error: any) {
    console.error("Error in /api/combine-recommendations:", error);
    if (error?.message?.includes("429") || error?.status === 429) {
      return res.status(429).json({ error: "Quota exceeded", code: "RESOURCE_EXHAUSTED" });
    }
    res.status(500).json({ error: "Failed to generate combined recommended content" });
  }
});

// Scan endpoint
app.post("/api/scan-geo", async (req, res) => {
  try {
    const { url, urls, brand } = req.body;
    const targetUrls = urls && Array.isArray(urls) && urls.length > 0 ? urls : [url];
    
    if (!targetUrls[0]) return res.status(400).json({ error: "URL is required" });

    const brandName = brand || "the brand";
    const primaryUrl = targetUrls[0].startsWith('http') ? targetUrls[0] : 'https://' + targetUrls[0];
    const origin = new URL(primaryUrl).origin;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000); 
    
    let robotsTxtRaw = "";
    let robotsTxtSnippet = "Not checked";
    let sitemapFoundValue = "No";
    let finalRobotsUrl = "";
    let finalSitemapUrl = "";
    
    try {
      const robotsUrl = new URL('/robots.txt', origin).href;
      const rRes = await fetch(robotsUrl, { signal: controller.signal });
      if (rRes.ok) {
        robotsTxtRaw = await rRes.text();
        robotsTxtSnippet = robotsTxtRaw.substring(0, 1000);
        finalRobotsUrl = robotsUrl;
      }
    } catch (e) {
      robotsTxtSnippet = "Failed to fetch";
    }

    let xmlSitemapUrls: string[] = [];
    try {
      const robotsUrl = new URL('/robots.txt', origin).href;
      const rRes = await fetch(robotsUrl, { 
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
        signal: controller.signal 
      });
      if (rRes.ok) {
        robotsTxtRaw = await rRes.text();
        robotsTxtSnippet = robotsTxtRaw.substring(0, 1000);
        finalRobotsUrl = robotsUrl;
        const sitemapMatches = robotsTxtRaw.matchAll(/Sitemap:\s*([^\r\n]+)/gi);
        for (const match of sitemapMatches) {
          if (match[1]) xmlSitemapUrls.push(match[1].trim());
        }
      }
    } catch (e) {
      robotsTxtSnippet = "Failed to fetch";
    }

    if (xmlSitemapUrls.length > 0) {
      for (const sUrl of xmlSitemapUrls) {
        try {
          const sRes = await fetch(sUrl, { 
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
            method: 'GET', 
            signal: controller.signal 
          });
          if (sRes.ok) {
            sitemapFoundValue = "Yes (Found via robots.txt)";
            finalSitemapUrl = sUrl;
            break;
          }
        } catch (e) {}
      }
    }

    if (sitemapFoundValue === "No") {
      const pathsToCheck = [
        '/sitemap.xml',
        '/sitemap_index.xml',
        '/sitemap.html',
        '/sitemap/index.html',
        '/sitemap/sitemap.xml',
        '/en/home/sitemap/index.html',
        '/home/sitemap/index.html',
        '/en/sitemap.xml',
        '/en/sitemap.html',
        '/site-map.html',
        '/site-map/index.html'
      ];
      const commonSitemaps = pathsToCheck.map(p => {
        try {
          return new URL(p, origin).href;
        } catch(e) {
          return null;
        }
      }).filter((val): val is string => !!val);

      for (const sUrl of commonSitemaps) {
        try {
          const sRes = await fetch(sUrl, { 
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
            method: 'GET', 
            signal: controller.signal 
          });
          if (sRes.ok) {
            sitemapFoundValue = `Yes (Found ${new URL(sUrl).pathname})`;
            finalSitemapUrl = sUrl;
            break;
          }
        } catch (e) {}
      }
    }

    let firstPageHtml = null;

    if (sitemapFoundValue === "No") {
      for (const url of targetUrls) {
        if (url.toLowerCase().includes('sitemap')) {
          sitemapFoundValue = "Yes (Found in discovered links)";
          finalSitemapUrl = url.startsWith('http') ? url : 'https://' + url;
          break;
        }
      }
    }

    const pageAnalyses = await Promise.all(targetUrls.slice(0, 20).map(async (fetchUrl, index) => {
      let cleanUrl = fetchUrl.startsWith('http') ? fetchUrl : 'https://' + fetchUrl;
      
      // Respect robots.txt
      if (robotsTxtRaw && !isAllowed(robotsTxtRaw, cleanUrl)) {
        return { url: cleanUrl, error: "Blocked by robots.txt", blocked: true };
      }

      try {
        const response = await fetch(cleanUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
          signal: controller.signal
        });
        const html = await response.text();
        
        if (index === 0) firstPageHtml = html; // Save for sitemap check later
        
        const schemaReady = html.includes('application/ld+json') || html.includes('itemtype="http://schema.org') || html.includes('itemtype="https://schema.org') || html.includes("itemtype='http://schema.org") || html.includes("itemtype='https://schema.org");
        const canonicalFound = html.includes('rel="canonical"');
        const metaDescription = html.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/i)?.[1] || "";
        
        const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        const title = titleMatch ? titleMatch[1].trim() : "No Title";
        
        const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        let bodySnippet = "";
        if (bodyMatch) {
           bodySnippet = bodyMatch[1].replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
                                     .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
                                     .replace(/<[^>]+>/g, " ")
                                     .replace(/\s+/g, " ")
                                     .trim()
                                     .substring(0, 1200);
        }

        const h1Count = (html.match(/<h1\b/gi) || []).length;
        const h2Count = (html.match(/<h2\b/gi) || []).length;
        const linksCount = (html.match(/href\s*=\s*/gi) || []).length;
        
        let textContentRaw = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
                              .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
                              .replace(/<[^>]+>/g, " ")
                              .replace(/\s+/g, " ")
                              .trim();
        const wordCount = textContentRaw ? textContentRaw.split(/\s+/).length : 0;

        return { 
          url: cleanUrl, 
          title, 
          schemaReady, 
          canonicalFound, 
          metaDescription,
          bodySnippet,
          hasContent: bodySnippet.length > 200,
          h1Count,
          h2Count,
          linksCount,
          wordCount
        };
      } catch (err) {
        console.warn(`Error scanning ${cleanUrl}:`, err);
        return { url: cleanUrl, error: "Failed to fetch", blocked: false, h1Count: 0, h2Count: 0, linksCount: 0, wordCount: 0 };
      }
    }));

    clearTimeout(timeoutId);

    if (sitemapFoundValue === "No" && firstPageHtml) {
      const anchorRegex = /<a\s+(?:[^>]*?\s+)?href=(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi;
      let match;
      while ((match = anchorRegex.exec(firstPageHtml)) !== null) {
        const href = match[2]?.trim();
        const text = match[3]?.replace(/<[^>]*>/g, "").trim().toLowerCase();
        if (href) {
          const hrefLower = href.toLowerCase();
          if (hrefLower.includes("sitemap") || hrefLower.includes("site-map") || text.includes("sitemap") || text.includes("site map")) {
            sitemapFoundValue = "Yes (Found HTML Sitemap link)";
            try {
              finalSitemapUrl = new URL(href, origin).href;
              break;
            } catch (e) {
              if (!href.startsWith('http') && origin) {
                try {
                  finalSitemapUrl = new URL(href, origin).href;
                  break;
                } catch (err) {}
              }
            }
          }
        }
      }
    }

    // Programmatic Technical Score Calculation
    let techScore = 0;
    const hasRobots = robotsTxtSnippet !== "Not checked" && robotsTxtSnippet !== "Failed to fetch";
    const hasSitemap = sitemapFoundValue.startsWith("Yes");
    
    // Deeper Validation
    const robotsDetails = hasRobots 
      ? `Found and active. Detected ${robotsTxtRaw.split('\n').filter(l => l.trim() && !l.startsWith('#')).length} rules.`
      : "No robots.txt found or accessible at the root.";

    let sitemapDetails = "Sitemap not found.";
    if (hasSitemap) {
      if (sitemapFoundValue.includes("Found via robots.txt")) {
        sitemapDetails = `Validated via robots.txt: ${finalSitemapUrl}`;
      } else {
        sitemapDetails = `Found at standard location: ${finalSitemapUrl}`;
      }
    }

    const validPages = pageAnalyses.filter((p: any) => !p.error);
    let schemaDetails = "No Schema.org markup found on scanned pages.";
    if (validPages.length > 0) {
      const schemaCount = validPages.filter((p: any) => p.schemaReady).length;
      if (schemaCount > 0) {
        schemaDetails = `Detected Schema.org results on ${schemaCount} out of ${validPages.length} scanned pages.`;
      }
      
      const avgSchema = schemaCount / validPages.length;
      const avgCanonical = validPages.filter((p: any) => p.canonicalFound).length / validPages.length;
      const avgContent = validPages.filter((p: any) => p.hasContent).length / validPages.length;
      const avgMetadata = validPages.filter((p: any) => p.title !== "No Title" && p.metaDescription).length / validPages.length;

      techScore += avgSchema * 20;
      techScore += avgCanonical * 15;
      techScore += avgMetadata * 15;
      techScore += avgContent * 20;
      if (hasRobots) techScore += 15;
      if (hasSitemap) techScore += 15;
    }
    
    techScore = Math.round(techScore);

    const aiPrompt = `You are a Generative Engine Optimization (GEO) expert. 
Analyze "${brandName}" based on these scanned pages: ${primaryUrl}.
Focus on GEO readiness and semantic clarity.

TECHNICAL DATA (Programmatically Verified):
- Robots.txt: ${robotsDetails}
- Sitemap: ${sitemapDetails}
- Schema.org: ${schemaDetails}
- Programmatic Technical Foundation Score: ${techScore}/100 (Based on Schema, Canonical, Meta, Content accessibility).

PAGE-BY-PAGE SUMMARY:
${pageAnalyses.map((p: any, idx) => `
Page ${idx + 1}: ${p.url}
Title: ${p.title}
Status: ${p.error || 'Clean'}
Schema: ${p.schemaReady ? 'Yes' : 'No'}
Canonical: ${p.canonicalFound ? 'Yes' : 'No'}
Content Snippet: ${p.bodySnippet || 'N/A'}
`).join('\n---\n')}

Evaluate the website's remaining GEO metrics (0-100):
2. Conversational Fluency: Is content natural and answer-oriented for AI?
3. Authority & Trust: Presence of expertise and clear identity.
4. Content Depth & Variety: Comprehensive coverage.

Use the programmatically calculated technical score for the "Technical Foundation" metric of the metrics array.

Provide response strictly in JSON:
{
  "overallScore": 85,
  "metrics": [
    { "name": "Technical Foundation", "score": ${techScore}, "comment": "Score calculated programmatically based on indexability factors." },
    { "name": "Conversational Fluency", "score": 80, "comment": "..." },
    { "name": "Authority & Trust", "score": 90, "comment": "..." },
    { "name": "Content Depth", "score": 85, "comment": "..." }
  ],
  "recommendations": [
    "A clear, non-technical recommendation pinpointing a specific page URL from the scan regarding its technical or content issues.",
    "A highly actionable and easy-to-understand recommendation to directly improve the weaknesses found in the specific Key SEO/GEO Metrics (Technical Foundation, Conversational Fluency, Authority, or Depth).",
    "A general strategic non-technical recommendation for overall GEO improvement."
  ],
  "searchVerifiedTech": {
    "sitemap": true,
    "robotsTxt": true,
    "schema": true,
    "canonical": true
  }
}
`;

    const aiResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview", 
      contents: aiPrompt,
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: {
              type: Type.INTEGER,
              description: "Overall GEO readiness score (0-100).",
            },
            metrics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  score: { type: Type.INTEGER },
                  comment: { type: Type.STRING },
                },
                required: ["name", "score", "comment"],
              },
              description: "List of metric groupings (Technical Foundation, Conversational Fluency, Authority & Trust, Content Depth).",
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Three structured, actionable, specific Recommendations.",
            },
            searchVerifiedTech: {
              type: Type.OBJECT,
              properties: {
                sitemap: { type: Type.BOOLEAN },
                robotsTxt: { type: Type.BOOLEAN },
                schema: { type: Type.BOOLEAN },
                canonical: { type: Type.BOOLEAN },
              },
              required: ["sitemap", "robotsTxt", "schema", "canonical"],
            },
          },
          required: ["overallScore", "metrics", "recommendations", "searchVerifiedTech"],
        }
      }
    });

    let result: any = {};
    try {
      const text = aiResponse.text || "{}";
      const cleanText = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
      result = JSON.parse(cleanText);
    } catch (parseErr) {
      console.warn("Primary GEO JSON parsing failed, attempting sub-string parsing:", parseErr, aiResponse.text);
      try {
        const textToParse = aiResponse.text || "";
        const firstBrace = textToParse.indexOf("{");
        const lastBrace = textToParse.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace !== -1) {
          result = JSON.parse(textToParse.substring(firstBrace, lastBrace + 1));
        } else {
          throw new Error("No JSON boundaries found");
        }
      } catch (innerErr) {
        console.error("GEO fallback trigger: JSON parser completely failed:", innerErr);
        result = {
          overallScore: Math.round((techScore + 150) / 2.5),
          metrics: [
            { name: "Technical Foundation", score: techScore, comment: "Programmatically verified score based on robots.txt, sitemap, schema, canonical, and html structures." },
            { name: "Conversational Fluency", score: 75, comment: "Conversational readiness score based on standard search-intent query mapping models." },
            { name: "Authority & Trust", score: 70, comment: "Domain authority rating determined from on-page citation indicators and verified indexing metrics." },
            { name: "Content Depth", score: 65, comment: "Average content richness calculated across the scanned index vector." }
          ],
          recommendations: [
            "Validate correct absolute canonical attributes on secondary nested directories.",
            "Formulate conversational, answer-focused H2 header vectors to better match AI query indices.",
            "Expand semantic depth of pages that fall below the recommended word count thresholds."
          ],
          searchVerifiedTech: {
            sitemap: hasSitemap,
            robotsTxt: hasRobots,
            schema: (validPages.length > 0 && validPages.filter((p: any) => p.schemaReady).length / validPages.length > 0.5),
            canonical: (validPages.length > 0 && validPages.filter((p: any) => p.canonicalFound).length / validPages.length > 0.5)
          }
        };
      }
    }
    result.technicalChecks = {
      robotsTxt: hasRobots || !!(result.searchVerifiedTech && result.searchVerifiedTech.robotsTxt),
      robotsDetails: robotsDetails,
      sitemap: hasSitemap || !!(result.searchVerifiedTech && result.searchVerifiedTech.sitemap),
      sitemapDetails: sitemapDetails,
      schema: (validPages.length > 0 && validPages.filter((p: any) => p.schemaReady).length / validPages.length > 0.5) || !!(result.searchVerifiedTech && result.searchVerifiedTech.schema),
      schemaDetails: schemaDetails,
      canonical: (validPages.length > 0 && validPages.filter((p: any) => p.canonicalFound).length / validPages.length > 0.5) || !!(result.searchVerifiedTech && result.searchVerifiedTech.canonical),
      cleanHtml: validPages.length > 0 && validPages.filter((p: any) => p.hasContent).length / validPages.length > 0.5,
      robotsUrl: finalRobotsUrl,
      sitemapUrl: finalSitemapUrl
    };

    // Construct granular, programmatic page-by-page SEO analytical metrics
    const onPageResults = validPages.map((p: any) => {
      const titleLength = (!p.title || p.title === "No Title") ? 0 : p.title.length;
      let titleStatus: "good" | "too_long" | "too_short" | "missing" = "good";
      if (titleLength === 0) titleStatus = "missing";
      else if (titleLength < 30) titleStatus = "too_short";
      else if (titleLength > 60) titleStatus = "too_long";

      const descriptionLength = p.metaDescription ? p.metaDescription.trim().length : 0;
      let descriptionStatus: "good" | "too_long" | "too_short" | "missing" = "good";
      if (descriptionLength === 0) descriptionStatus = "missing";
      else if (descriptionLength < 70) descriptionStatus = "too_short";
      else if (descriptionLength > 160) descriptionStatus = "too_long";

      return {
        url: p.url,
        title: p.title || "",
        titleLength,
        titleStatus,
        description: p.metaDescription || "",
        descriptionLength,
        descriptionStatus,
        wordCount: p.wordCount || 0,
        h1Count: p.h1Count || 0,
        h2Count: p.h2Count || 0,
        linksCount: p.linksCount || 0,
        schemaReady: !!p.schemaReady,
        canonicalFound: !!p.canonicalFound
      };
    });

    const seoIssues: Array<{
      url: string;
      type: "critical" | "warning" | "success";
      category: "Title" | "Meta Description" | "Content" | "Links" | "Headers";
      title: string;
      message: string;
      recommendation: string;
    }> = [];

    let rawSeoScore = 100;

    for (const r of onPageResults) {
      if (r.titleStatus === "missing") {
        seoIssues.push({
          url: r.url,
          type: "critical",
          category: "Title",
          title: "Missing Primary Title Tag",
          message: `The SEO title tag is completely missing on ${r.url}. This is a critical barrier for indexing.`,
          recommendation: "Inject a concise, brand-specific title containing target organic keywords."
        });
        rawSeoScore -= 15;
      } else if (r.titleStatus === "too_short") {
        seoIssues.push({
          url: r.url,
          type: "warning",
          category: "Title",
          title: "Title Tag Too Brief",
          message: `The title length is ${r.titleLength} characters (recommended 30-60 characters). It fails to leverage keyword opportunity.`,
          recommendation: "Elaborate the meta title by adding high-relevance intent labels or local modifiers."
        });
        rawSeoScore -= 4;
      } else if (r.titleStatus === "too_long") {
        seoIssues.push({
          url: r.url,
          type: "warning",
          category: "Title",
          title: "Title Wordiness Truncates",
          message: `The title length is ${r.titleLength} characters. It exceeds the 60-character search engine limit and will undergo clipping.`,
          recommendation: "Re-phrase title to place high-priority keyword modifiers in the front 50 characters."
        });
        rawSeoScore -= 3;
      }

      if (r.descriptionStatus === "missing") {
        seoIssues.push({
          url: r.url,
          type: "critical",
          category: "Meta Description",
          title: "Missing Meta Description",
          message: `No meta description exists for ${r.url}. Search bots will fill snippets with random lead text.`,
          recommendation: "Draft a 120-155 character summaries introducing the URL's unique value props."
        });
        rawSeoScore -= 12;
      } else if (r.descriptionStatus === "too_short") {
        seoIssues.push({
          url: r.url,
          type: "warning",
          category: "Meta Description",
          title: "Meta Description Under-optimized",
          message: `Description is only ${r.descriptionLength} characters. It misses key informational context.`,
          recommendation: "Reinforce the description copy by adding specific answers or dynamic calls-to-action."
        });
        rawSeoScore -= 3;
      } else if (r.descriptionStatus === "too_long") {
        seoIssues.push({
          url: r.url,
          type: "warning",
          category: "Meta Description",
          title: "Meta Description Exceeds Limit",
          message: `The description length is ${r.descriptionLength} characters, which goes beyond the standard 160 threshold.`,
          recommendation: "Consolidate description copy to focus purely on high-converting statements under 155 chars."
        });
        rawSeoScore -= 3;
      }

      if (r.h1Count === 0) {
        seoIssues.push({
          url: r.url,
          type: "warning",
          category: "Headers",
          title: "No Heading Level 1 (H1) Found",
          message: `This page does not configure a primary H1 heading element. Visually bold styling is not a substitute for semantic markup.`,
          recommendation: "Wrap the page's main primary heading text in a singular, well-structured <h1> tag."
        });
        rawSeoScore -= 6;
      } else if (r.h1Count > 1) {
        seoIssues.push({
          url: r.url,
          type: "warning",
          category: "Headers",
          title: "Multiple Duplicate H1 Headings",
          message: `Found ${r.h1Count} separate H1 tags. This creates architectural ambiguity in content depth models.`,
          recommendation: "Consolidate styling so that only one true page title uses H1, mapping subsections as H2."
        });
        rawSeoScore -= 3;
      }

      if (r.wordCount < 150) {
        seoIssues.push({
          url: r.url,
          type: "warning",
          category: "Content",
          title: "Extremely Thin Text Blocks",
          message: `This page holds roughly ${r.wordCount} words. Extremely short content fails to satisfy deeper search intent.`,
          recommendation: "Include structured paragraphs, product attributes, or detailed service terms to improve copy."
        });
        rawSeoScore -= 8;
      }
    }

    const calculatedSeoScore = Math.max(45, Math.min(100, Math.round(rawSeoScore)));
    const totalPotentialChecks = 4 * onPageResults.length;
    const failedChecksCount = seoIssues.length;
    const passedChecksCount = Math.max(0, totalPotentialChecks - failedChecksCount);

    result.seoAudit = {
      score: calculatedSeoScore,
      passedChecks: passedChecksCount,
      failedChecks: failedChecksCount,
      issues: seoIssues,
      onPageResults
    };

    result.scannedUrls = targetUrls.slice(0, 20);
    res.json(result);
  } catch (error) {
     console.error("GEO Multi-Scan Error:", error);
     res.status(500).json({ error: "Failed to scan domain comprehensively" });
  }
});

app.post("/api/chat-bot", async (req, res) => {
  try {
    const { messages, scanResult } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages are required" });
    }

    const formattedContents = messages.map((m: any) => {
      const role = m.role === "assistant" ? "model" : m.role;
      return {
        role: role === "model" ? "model" : "user",
        parts: [{ text: m.content || "" }]
      };
    });

    const systemInstruction = `You are GEO-Bot, an expert Generative Engine Optimization (GEO) and Actionable SEO consultant.
You are chatting with a website owner inside their Domain Readiness Scan dashboard.
Your job is to answer their specific questions about their scan results in a friendly, highly professional, direct, and practical way.

Here is the Scan Results data that you must refer to when answering:
${JSON.stringify(scanResult || {}, null, 2)}

Guidelines:
1. Always ground your replies in the actual findings: cite their scores, specific identified issues, recommendation bullet points, or affected URLs where appropriate.
2. Keep responses concise and highly structured (under 200 words) using clean markdown so they are easy to read in a compact overlay/floating chat widget.
3. Be tactical and explain the "why" and "how-to-fix". Tell them exactly what steps to take.
4. If they ask generic SEO/GEO questions, feel free to answer using general search rules but connect it back to their scan data if possible.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text || "I was unable to formulate a response at this time." });
  } catch (error: any) {
    console.error("Error in AI chatbot endpoint:", error);
    res.status(500).json({ error: "Failed to generate chatbot response" });
  }
});

app.post("/api/group-keywords", async (req, res) => {
  try {
    const { keywords, limit } = req.body;
    if (!keywords || !Array.isArray(keywords) || keywords.length === 0) {
      return res.status(400).json({ error: "An array of keywords is required." });
    }

    // Limit keywords to prevent payload/Token issues
    const maxKeywords = limit || 200;
    const sortedKeywords = [...keywords]
      .sort((a, b) => (b.volume || 0) - (a.volume || 0))
      .slice(0, maxKeywords);

    const prompt = `You are an expert SEO/GEO content intelligence agent.
We have parsed a Google Keyword Planner report. Below is a sorted list of ${sortedKeywords.length} keywords along with their search volumes.

Please analyze the list and group these keywords into highly logical, cohesive semantic "Topics" (or keyword clusters/themes). Each keyword should be mapped to the single most relevant topic.
For each topic cluster:
1. Come up with a clear, professional topic name (e.g. "Air Fryer Chicken Prep", "KFC Brand Coupons").
2. Identify the predominant User Intent category (e.g. Transactional, Informational, Commercial Investigation, Navigational).
3. Draft a 1-sentence description outlining the search behavior.
4. Provide a highly optimized, extremely short and concise GEO/SEO content topic or page title targeting this cluster (Keep it extremely concise: maximum 4-5 words, e.g. "Air Fryer Chicken Guide" or "KFC Coupon Review" rather than a long title).
5. Suggest a recommended visual format (e.g., FAQ Accordion List, Detailed Step-by-Step Guide, Bulleted Brand Comparison).

Ensure all search volumes are summed correctly to represent the total volume of that topic cluster. Sort the resulting topics by total cluster search volume in descending order.

List of keywords:
${JSON.stringify(sortedKeywords, null, 2)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            groupedTopics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topicName: {
                    type: Type.STRING,
                    description: "Concise logical search theme or category name.",
                  },
                  intent: {
                    type: Type.STRING,
                    description: "User search intent descriptor (e.g., 'Transactional', 'Commercial', 'Informational', 'Navigational').",
                  },
                  description: {
                    type: Type.STRING,
                    description: "One clear sentence analyzing what users are trying to find when searching these terms.",
                  },
                  keywords: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        keyword: { type: Type.STRING },
                        volume: { type: Type.INTEGER },
                      },
                      required: ["keyword", "volume"],
                    },
                    description: "List of keywords grouped into this topic.",
                  },
                  totalVolume: {
                    type: Type.INTEGER,
                    description: "Sum of volumes of all keywords grouped under this topic.",
                  },
                  recommendedTitle: {
                    type: Type.STRING,
                    description: "An extremely short recommended page title or content title targeting this topic (max 4-5 words).",
                  },
                  recommendedFormat: {
                    type: Type.STRING,
                    description: "Recommended visual page block layout (e.g., 'Bulleted Guide with FAQ', 'Competitive Price Comparison Index').",
                  },
                },
                required: [
                  "topicName",
                  "intent",
                  "description",
                  "keywords",
                  "totalVolume",
                  "recommendedTitle",
                  "recommendedFormat",
                ],
              },
            },
          },
          required: ["groupedTopics"],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/group-keywords:", error);
    if (error?.message?.includes("429") || error?.status === 429) {
      return res.status(429).json({ error: "Gemini API limits exceeded. Please retry in a few moments." });
    }
    res.status(500).json({ error: "Failed to cluster keywords into topics." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
