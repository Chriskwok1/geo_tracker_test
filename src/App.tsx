/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useRef, useEffect } from "react";
import { Search, Loader2, BarChart2, CheckCircle2, XCircle, AlertCircle, TrendingUp, Plus, Eye, Globe, Sparkles, BookOpen, Layers, Settings2, ExternalLink, Link2, ChevronRight, ChevronDown, ChevronUp, MessageSquare, Send, Bot, X, Trash2, Table, Download, Printer, FileText, Sun, Moon } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { QuestionAnalysis, QuestionItem, GeoScanResult } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState<"input" | "results" | "domain-scan" | "guide" | "topic-planner">("input");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  
  // Topic Planner states
  const [uploadedKeywords, setUploadedKeywords] = useState<{ keyword: string; volume: number; competition: string }[]>([]);
  const [topicGroups, setTopicGroups] = useState<any[]>([]);
  const [isGroupingKeywords, setIsGroupingKeywords] = useState(false);
  const [groupingError, setGroupingError] = useState("");
  const [selectedTopicGroup, setSelectedTopicGroup] = useState<any | null>(null);
  const [selectedTopicNamesForQueue, setSelectedTopicNamesForQueue] = useState<string[]>([]);
  const [plannerSearchQuery, setPlannerSearchQuery] = useState("");
  const [plannerFilterIntent, setPlannerFilterIntent] = useState("all");
  const [plannerInputMode, setPlannerInputMode] = useState<"upload" | "paste">("upload");
  const [pastedKeywordsText, setPastedKeywordsText] = useState("");

  const [topics, setTopics] = useState<{ text: string; intent: string[]; country: string; language: string; }[]>([
    { text: "", intent: ["all"], country: "HK", language: "zh-HK" }
  ]);
  const [setupIntentFocus, setSetupIntentFocus] = useState<string[]>(["all"]);
  const [excludeBrandTerms, setExcludeBrandTerms] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [pendingIntentFilter, setPendingIntentFilter] = useState<string>("all");
  const [country, setCountry] = useState("HK");
  const [brandEntries, setBrandEntries] = useState<{ name: string; domain: string; id: string }[]>([
    { name: "", domain: "", id: "target" }
  ]);
  const [instructions, setInstructions] = useState("");
  const [isTopicsExpanded, setIsTopicsExpanded] = useState(false);
  const [isInstructionsExpanded, setIsInstructionsExpanded] = useState(false);
  const [isCustomQueryExpanded, setIsCustomQueryExpanded] = useState(false);
  const [isDefaultParamsExpanded, setIsDefaultParamsExpanded] = useState(false);
  const [language, setLanguage] = useState("zh-HK");
  const [customQuery, setCustomQuery] = useState("");
  const [quickTopicText, setQuickTopicText] = useState("");
  const [sourcesPage, setSourcesPage] = useState(1);
  const [sourcesQueryFilter, setSourcesQueryFilter] = useState("all");
  const [showDomainsAsTable, setShowDomainsAsTable] = useState(false);
  const [competitorsPage, setCompetitorsPage] = useState(1);
  const [intentFilter, setIntentFilter] = useState<string>("all");
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const isStoppingRef = useRef(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summary, setSummary] = useState("");
  const [discoverError, setDiscoverError] = useState("");
  const [analyses, setAnalyses] = useState<QuestionAnalysis[]>([]);
  const [selectedResponse, setSelectedResponse] = useState<{ 
    question: string; 
    answer: string; 
    sources?: { title: string; url: string; displayUrl?: string; description?: string; position?: number }[];
    searchQueries?: string[];
    aiOverviewTriggered?: boolean;
    aiOverviewReason?: string;
  } | null>(null);

  const [selectedRecommendation, setSelectedRecommendation] = useState<{
    question: string;
    strategySummary: string;
    recommendedContents: {
      title: string;
      contentType: string;
      focusKeywords: string[];
      structureGuidelines: string;
      outline: string;
    }[];
  } | null>(null);
  const [isGeneratingRecommendation, setIsGeneratingRecommendation] = useState<string | null>(null);
  
  const [geoScanResult, setGeoScanResult] = useState<GeoScanResult | null>(null);
  const [isScanningGeo, setIsScanningGeo] = useState(false);
  const [geoScanError, setGeoScanError] = useState("");
  const [scanUrl, setScanUrl] = useState("");
  const [scanBrand, setScanBrand] = useState("");
  const [discoveredLinks, setDiscoveredLinks] = useState<string[]>([]);
  const [selectedLinks, setSelectedLinks] = useState<string[]>([]);
  const [isDiscoveringLinks, setIsDiscoveringLinks] = useState(false);
  const [showGeoRefs, setShowGeoRefs] = useState(false);
  const [manualLinkInput, setManualLinkInput] = useState("");
  const [showManualLinks, setShowManualLinks] = useState(false);
  const [scanMethod, setScanMethod] = useState<"crawl" | "manual">("crawl");
  const [manuallyAddedUrls, setManuallyAddedUrls] = useState<string[]>([]);
  const [expandedSeoUrls, setExpandedSeoUrls] = useState<string[]>([]);
  const [showCombineManual, setShowCombineManual] = useState(false);
  const [showAllSeoPages, setShowAllSeoPages] = useState(false);
  const [seoHealthFilter, setSeoHealthFilter] = useState<"all" | "critical" | "warning" | "good">("all");

  const filteredOnPageResults = useMemo(() => {
    if (!geoScanResult || !geoScanResult.seoAudit || !geoScanResult.seoAudit.onPageResults) return [];
    const results = geoScanResult.seoAudit.onPageResults;
    const issues = geoScanResult.seoAudit.issues || [];
    
    return results.filter(r => {
      const urlIssues = issues.filter(iss => iss.url === r.url);
      const hasCritical = urlIssues.some(iss => iss.type === "critical");
      const hasWarning = urlIssues.some(iss => iss.type === "warning");
      
      if (seoHealthFilter === "critical") {
        return hasCritical;
      }
      if (seoHealthFilter === "warning") {
        return hasWarning;
      }
      if (seoHealthFilter === "good") {
        return urlIssues.length === 0;
      }
      return true;
    });
  }, [geoScanResult, seoHealthFilter]);

  const seoHealthDistribution = useMemo(() => {
    if (!geoScanResult || !geoScanResult.seoAudit || !geoScanResult.seoAudit.onPageResults) {
      return { critical: 0, warning: 0, good: 0, total: 0, goodRatio: 0, topCategory: "None", data: [] };
    }
    const results = geoScanResult.seoAudit.onPageResults;
    const issues = geoScanResult.seoAudit.issues || [];

    let critical = 0;
    let warning = 0;
    let good = 0;

    results.forEach(r => {
      const urlIssues = issues.filter(iss => iss.url === r.url);
      const hasCritical = urlIssues.some(iss => iss.type === "critical");
      const hasWarning = urlIssues.some(iss => iss.type === "warning");

      if (hasCritical) {
        critical++;
      } else if (hasWarning) {
        warning++;
      } else {
        good++;
      }
    });

    const total = results.length;
    const goodRatio = total > 0 ? Math.round((good / total) * 100) : 0;

    // Find the most frequent issue category
    const categoryCounts: Record<string, number> = {};
    issues.forEach(iss => {
      if (iss.type === "critical" || iss.type === "warning") {
        categoryCounts[iss.category] = (categoryCounts[iss.category] || 0) + 1;
      }
    });

    let topCategory = "None";
    let maxCount = 0;
    Object.entries(categoryCounts).forEach(([cat, count]) => {
      if (count > maxCount) {
        maxCount = count;
        topCategory = cat;
      }
    });

    const data = [
      { name: "Good Health", value: good, color: "#10b981", type: "good" },
      { name: "Warning", value: warning, color: "#f59e0b", type: "warning" },
      { name: "Critical", value: critical, color: "#ef4444", type: "critical" },
    ];

    return { 
      critical, 
      warning, 
      good, 
      total, 
      goodRatio, 
      topCategory, 
      data 
    };
  }, [geoScanResult]);

  const [activeGuideSec, setActiveGuideSec] = useState("getting-started");

  // Chatbot states
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([
    {
      role: "assistant",
      content: "Hello! I am GEO-Bot, your virtual SEO & GEO visibility optimization specialist. I am armed with your Domain Scan results in real-time. Ask me anything, like:\n\n- *\"How do I fix our H1 headers?\"*\n- *\"Can you summarize my key metrics?\"*\n- *\"Why is our sitemap validation important?\"*"
    }
  ]);

  // Automated progress bar simulation
  const [discoverProgress, setDiscoverProgress] = useState(0);
  const [linksProgress, setLinksProgress] = useState(0);
  const [geoScanProgress, setGeoScanProgress] = useState(0);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isDiscovering) {
      setDiscoverProgress(10);
      interval = setInterval(() => {
        setDiscoverProgress(prev => {
          if (prev >= 95) return 95;
          const jump = Math.floor(Math.random() * 8) + 3; // jump 3-10%
          return Math.min(prev + jump, 95);
        });
      }, 350);
    } else {
      setDiscoverProgress(0);
    }
    return () => clearInterval(interval);
  }, [isDiscovering]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isDiscoveringLinks) {
      setLinksProgress(15);
      interval = setInterval(() => {
        setLinksProgress(prev => {
          if (prev >= 98) return 98;
          const jump = Math.floor(Math.random() * 12) + 4; // jump 4-15%
          return Math.min(prev + jump, 98);
        });
      }, 250);
    } else {
      setLinksProgress(0);
    }
    return () => clearInterval(interval);
  }, [isDiscoveringLinks]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isScanningGeo) {
      setGeoScanProgress(5);
      interval = setInterval(() => {
        setGeoScanProgress(prev => {
          if (prev >= 98) return 98;
          const jump = Math.floor(Math.random() * 2) + 1; // jump 1-2% for slower progression
          return Math.min(prev + jump, 98);
        });
      }, 750); // Tick every 750ms instead of 450ms for slower visual flow
    } else {
      setGeoScanProgress(0);
    }
    return () => clearInterval(interval);
  }, [isScanningGeo]);

  const handleSendChatMessage = async (customMessage?: string) => {
    const textToSend = customMessage || chatInput;
    if (!textToSend.trim() || isSendingChat) return;

    const newUserMessage = { role: "user" as const, content: textToSend };
    const updatedMessages = [...chatMessages, newUserMessage];
    
    setChatMessages(updatedMessages);
    if (!customMessage) {
      setChatInput("");
    }
    setIsSendingChat(true);

    try {
      const response = await fetch("/api/chat-bot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: updatedMessages,
          scanResult: geoScanResult,
        }),
      });

      if (!response.ok) {
        throw new Error("Chat bot request failed");
      }

      const data = await response.json();
      setChatMessages(prev => [
        ...prev,
        { role: "assistant", content: data.text }
      ]);
    } catch (error) {
      console.error("Chat error:", error);
      setChatMessages(prev => [
        ...prev,
        { role: "assistant", content: "⚠️ I ran into an issue finding an answer. Please make sure the backend is active and try again." }
      ]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleMergeManualLinks = () => {
    if (manualUrlsNormalized.length === 0) return;
    if (manualUrlsNormalized.length > 50) {
      setGeoScanError("You can enter any list of manual URLs, up to a maximum of 50 links.");
      return;
    }
    
    // De-duplicate manual links against what's already in discoveredLinks
    const newDiscovered = [...discoveredLinks];
    const newSelected = [...selectedLinks];
    const newManualAdded = [...manuallyAddedUrls];
    
    manualUrlsNormalized.forEach(url => {
      if (!newDiscovered.includes(url)) {
        newDiscovered.push(url);
      }
      if (!newSelected.includes(url)) {
        // Enforce max 20 selected links rule or just auto-select up to 20
        if (newSelected.length < 20) {
          newSelected.push(url);
        }
      }
      if (!newManualAdded.includes(url)) {
        newManualAdded.push(url);
      }
    });
    
    setDiscoveredLinks(newDiscovered);
    setSelectedLinks(newSelected);
    setManuallyAddedUrls(newManualAdded);
    setManualLinkInput(""); // Clear manual input area
    setGeoScanError(""); // Clear any previous error
  };

  const targetBrand = brandEntries.find(b => b.id === "target")?.name || "";
  const targetDomain = brandEntries.find(b => b.id === "target")?.domain || "";
  const competitorNames = brandEntries.filter(b => b.id !== "target").map(b => b.name).filter(n => n);
  const competitorDomainsList = brandEntries.filter(b => b.id !== "target").map(b => b.domain).filter(d => d);

  const addCompetitorRow = () => {
    setBrandEntries(prev => [...prev, { name: "", domain: "", id: Math.random().toString(36).substr(2, 9) }]);
  };

  const removeCompetitorRow = (id: string) => {
    setBrandEntries(prev => prev.filter(b => b.id !== id));
  };

  const updateBrandEntry = (id: string, field: "name" | "domain", value: string) => {
    setBrandEntries(prev => prev.map(b => b.id === id ? { ...b, [field]: value } : b));
  };

  const handleDiscover = async () => {
    if (!targetBrand) return;
    
    setIsDiscovering(true);
    setDiscoverError("");
    setSummary("");

    try {
      const activeTopics = topics.filter(t => t.text.trim() !== "");
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          topics: activeTopics, 
          topic: activeTopics[0]?.text || "", 
          brand: targetBrand, 
          instructions, 
          language, 
          country,
          intentFocus: setupIntentFocus,
          excludeBrandTerms
        }),
      });
      
      if (!res.ok) throw new Error("Failed to generate questions");
      
      const data = await res.json();
      const questionsArray = Array.isArray(data.questions) ? data.questions : 
                             (Array.isArray(data.questions?.questions) ? data.questions.questions : 
                             (Array.isArray(data) ? data : []));
                             
      const initialAnalyses: QuestionAnalysis[] = questionsArray.map((q: QuestionItem, index: number) => ({
        question: q.question,
        intent: q.intent,
        status: "pending",
        selected: index < 5,
      }));
      
      setAnalyses(prev => {
        const existingTexts = new Set(prev.map(p => p.question.trim().toLowerCase()));
        const newUnique = initialAnalyses.filter(item => !existingTexts.has(item.question.trim().toLowerCase()));
        return [...prev, ...newUnique];
      });
    } catch (err) {
      setDiscoverError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsDiscovering(false);
    }
  };

  const handleSummarize = async () => {
    if (analyses.length === 0 || !targetBrand) return;
    setIsSummarizing(true);
    try {
      // Map down the analyses to only the necessary fields to reduce payload size drastically
      const optimizedAnalyses = analyses.map(a => ({
        question: a.question,
        analysis: a.analysis ? {
          brandMentioned: a.analysis.brandMentioned,
          domainCited: a.analysis.domainCited,
          competitorDomainsCited: a.analysis.competitorDomainsCited,
          competitorsMentioned: a.analysis.competitorsMentioned,
          sentiment: a.analysis.sentiment,
        } : null,
      }));

      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          analyses: optimizedAnalyses, 
          brand: targetBrand, 
          competitors: competitorNames,
          domain: targetDomain,
          competitorDomains: competitorDomainsList
        }),
      });
      if (!res.ok) throw new Error("Summary failed");
      const data = await res.json();
      setSummary(data.summary);
    } catch (error) {
      console.error(error);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleAddCustomQuery = () => {
    const rawVal = customQuery.trim();
    if (!rawVal) return;
    
    // Split by newlines, commas, or semicolons
    const queries = rawVal
      .split(/[\n,;]+/)
      .map(q => q.trim())
      .filter(q => q.length > 0);

    if (queries.length === 0) return;

    const newQueries: QuestionAnalysis[] = queries.map(q => ({
      question: q,
      intent: "custom",
      status: "pending",
      selected: true,
    }));

    setAnalyses(prev => [...newQueries, ...prev]);
    setCustomQuery("");
  };

  const handleExportCSV = () => {
    const completedAnalyses = analyses.filter(a => a.status === "done");
    if (completedAnalyses.length === 0) {
      alert("No completed analyses to export.");
      return;
    }

    const headers = [
      "Question",
      "Intent",
      "Status",
      "Brand Mentioned?",
      "Brand Sentiment",
      "Brand Domain Cited?",
      "Competitors Mentioned",
      "Competitor Domains Cited",
      "AI Overview Triggered?",
      "AI Overview Reason",
      "Grounded Sources Count",
      "Search Queries"
    ];

    const rows = completedAnalyses.map(a => {
      const res = a.analysis;
      const sourcesCount = a.sources ? a.sources.length : 0;
      const queriesStr = a.searchQueries ? a.searchQueries.join(" | ") : "";
      
      return [
        a.question,
        a.intent,
        a.status,
        res ? (res.brandMentioned ? "YES" : "NO") : "",
        res ? res.sentiment.toUpperCase() : "",
        res ? (res.domainCited ? "YES" : "NO") : "",
        res && res.competitorsMentioned ? res.competitorsMentioned.join(", ") : "",
        res && res.competitorDomainsCited ? res.competitorDomainsCited.join(" | ") : "",
        res ? (res.aiOverviewTriggered ? "YES" : "NO") : "",
        res ? res.aiOverviewReason || "" : "",
        sourcesCount,
        queriesStr
      ].map(value => {
        const strVal = String(value ?? "");
        const escapedVal = strVal.replace(/"/g, '""');
        return `"${escapedVal}"`;
      });
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const brandFile = targetBrand ? targetBrand.toLowerCase().replace(/[^a-z0-9]+/g, "_") : "brand";
    
    link.href = url;
    link.setAttribute("download", `geo_seo_matrix_${brandFile}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportWebReport = () => {
    const completedAnalyses = analyses.filter(a => a.status === "done");
    const brandName = targetBrand || "Target Brand";
    const brandUrl = targetDomain || "N/A";
    const dateStr = new Date().toLocaleString();

    // 1. Calculate Sentiment Performance Metrics
    const totalSentiment = completedAnalyses.filter(a => a.analysis).length;
    let sentimentSvg = "";
    let sentimentLegendHtml = "";
    if (totalSentiment > 0) {
      const pos = completedAnalyses.filter(a => a.analysis?.sentiment === "positive").length;
      const neu = completedAnalyses.filter(a => a.analysis?.sentiment === "neutral").length;
      const neg = completedAnalyses.filter(a => a.analysis?.sentiment === "negative").length;
      
      const sentimentItems = [
        { name: "Positive", count: pos, color: "#10b981" },
        { name: "Neutral", count: neu, color: "#94a3b8" },
        { name: "Negative", count: neg, color: "#ef4444" }
      ].filter(item => item.count > 0);

      const totalValue = sentimentItems.reduce((acc, curr) => acc + curr.count, 0);
      let currentOffset = 0;
      sentimentItems.forEach(item => {
        const percent = item.count / totalValue;
        const dashArrayValue = percent * 314.159;
        const strokeDashArray = `${dashArrayValue} 314.159`;
        const strokeDashOffset = -currentOffset;
        currentOffset += dashArrayValue;
        sentimentSvg += `<circle cx="60" cy="60" r="50" fill="transparent" stroke="${item.color}" stroke-width="12" stroke-dasharray="${strokeDashArray}" stroke-dashoffset="${strokeDashOffset}" transform="rotate(-90 60 60)"></circle>`;
      });

      sentimentLegendHtml = sentimentItems.map(item => {
        const p = Math.round((item.count / totalValue) * 100);
        return `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 6px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 10px; height: 10px; border-radius: 50%; background-color: ${item.color};"></div>
              <span style="font-size: 12px; font-weight: 500; color: #334155; font-family: 'Inter', sans-serif;">${item.name}</span>
            </div>
            <span style="font-size: 12px; font-weight: 700; color: #1e293b; font-family: 'Inter', sans-serif;">${item.count} (${p}%)</span>
          </div>
        `;
      }).join("");
    }

    // 2. Calculate Competitor Share of Voice Metrics
    const competitorCounter: Record<string, number> = {};
    completedAnalyses.forEach(a => {
      a.analysis?.competitorsMentioned?.forEach(comp => {
        if (!comp) return;
        competitorCounter[comp] = (competitorCounter[comp] || 0) + 1;
      });
    });
    const sortedCompetitors = Object.entries(competitorCounter)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const totalCompetitorsValue = sortedCompetitors.reduce((acc, curr) => acc + curr[1], 0);
    let competitorSvg = "";
    let competitorLegendHtml = "";
    if (totalCompetitorsValue > 0) {
      const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#64748b'];
      const competitorItems = sortedCompetitors.map(([name, value], idx) => ({
        name,
        count: value,
        color: colors[idx % colors.length]
      }));

      let currentOffset = 0;
      competitorItems.forEach(item => {
        const percent = item.count / totalCompetitorsValue;
        const dashArrayValue = percent * 314.159;
        const strokeDashArray = `${dashArrayValue} 314.159`;
        const strokeDashOffset = -currentOffset;
        currentOffset += dashArrayValue;
        competitorSvg += `<circle cx="60" cy="60" r="50" fill="transparent" stroke="${item.color}" stroke-width="12" stroke-dasharray="${strokeDashArray}" stroke-dashoffset="${strokeDashOffset}" transform="rotate(-90 60 60)"></circle>`;
      });

      competitorLegendHtml = competitorItems.map(item => {
        const p = Math.round((item.count / totalCompetitorsValue) * 100);
        return `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 4px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 10px; height: 10px; border-radius: 50%; background-color: ${item.color};"></div>
              <span style="font-size: 11px; font-weight: 500; color: #334155; font-family: 'Inter', sans-serif; max-width: 120px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${item.name}">${item.name}</span>
            </div>
            <span style="font-size: 11px; font-weight: 700; color: #1e293b; font-family: 'Inter', sans-serif;">${item.count} (${p}%)</span>
          </div>
        `;
      }).join("");
    }

    // 3. Calculate Top Cited Domains
    const citationCounter: Record<string, { url: string; count: number }> = {};
    completedAnalyses.forEach(a => {
      a.sources?.forEach(s => {
        let _domain = s.url;
        try {
          _domain = new URL(s.url).hostname.replace(/^www\./, '');
        } catch(e) {}
        if (!_domain) return;
        if (!citationCounter[_domain]) {
          citationCounter[_domain] = { url: s.url, count: 0 };
        }
        citationCounter[_domain].count += 1;
      });
    });
    const sortedCitations = Object.entries(citationCounter)
      .map(([title, data]) => ({ title, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const maxCitationCount = sortedCitations.length > 0 ? Math.max(...sortedCitations.map(s => s.count)) : 1;
    let citationsHtml = "";
    if (sortedCitations.length > 0) {
      citationsHtml = sortedCitations.map(item => {
        const percent = Math.round((item.count / maxCitationCount) * 100);
        return `
          <div style="margin-bottom: 12px; font-family: 'Inter', sans-serif;">
            <div style="display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">
              <span style="color: #0f172a;">${item.title}</span>
              <span style="font-family: 'JetBrains Mono', monospace; font-weight: 700; color: #4f46e5;">${item.count} citations</span>
            </div>
            <div style="width: 100%; height: 8px; background-color: #f1f5f9; border-radius: 9999px; overflow: hidden;">
              <div style="width: ${percent}%; height: 100%; background: linear-gradient(90deg, #4f46e5, #6366f1); border-radius: 9999px;"></div>
            </div>
          </div>
        `;
      }).join("");
    }

    let formattedSummary = summary;
    if (formattedSummary) {
      formattedSummary = formattedSummary
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\*([^*]+)\*/g, "<em>$1</em>")
        .replace(/`([^`]+)`/g, "<code style='font-family: monospace; background: #f1f5f9; padding: 2px 4px; border-radius: 4px;'>$1</code>")
        .replace(/^-\s+(.+)$/gm, "<li>$1</li>")
        .replace(/^\s*\d+\.\s+(.+)$/gm, "<li>$1</li>")
        .replace(/\n\n/g, "</p><p>")
        .replace(/\n/g, "<br>");
    } else {
      formattedSummary = "No Executive Summary generated yet. Run the GEO Synthesis engine inside the application dashboard.";
    }

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>GEO Optimization Report - ${brandName}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');
    body {
      font-family: 'Inter', system-ui, sans-serif;
      background-color: #f8fafc;
      color: #0f172a;
      margin: 0;
      padding: 40px 20px;
      line-height: 1.5;
    }
    .container {
      max-width: 1000px;
      margin: 0 auto;
      background: white;
      padding: 40px;
      border-radius: 24px;
      box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.05);
      border: 1px solid #e2e8f0;
    }
    .header {
      border-bottom: 2px solid #f1f5f9;
      padding-bottom: 24px;
      margin-bottom: 30px;
    }
    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .badge {
      font-size: 10px;
      font-weight: 850;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      background: #e0e7ff;
      color: #4f46e5;
      padding: 6px 12px;
      border-radius: 100px;
    }
    h1 {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: -0.025em;
      color: #1e1b4b;
      margin: 12px 0 6px 0;
    }
    .subtitle {
      color: #64748b;
      font-size: 14px;
      font-weight: 500;
      margin: 0;
    }
    .meta-grid {
      display: grid;
      grid-template-cols: repeat(auto-fit, minmax(200px, 1fr));
      gap: 20px;
      margin-top: 24px;
      padding: 20px;
      background-color: #f8fafc;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
    }
    .meta-item {
      display: flex;
      flex-direction: column;
    }
    .meta-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #94a3b8;
      margin-bottom: 4px;
    }
    .meta-value {
      font-size: 13.5px;
      font-weight: 600;
      color: #1e293b;
    }
    .section-title {
      font-size: 18px;
      font-weight: 700;
      color: #1e1b4b;
      margin: 35px 0 16px 0;
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 8px;
    }
    .desc-box {
      background: #f8fafc;
      border-left: 4px solid #6366f1;
      padding: 24px;
      border-radius: 0 16px 16px 0;
      margin-bottom: 30px;
      font-size: 14.5px;
      color: #334155;
      line-height: 1.6;
    }
    .desc-box p {
      margin-top: 0;
      margin-bottom: 12px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 15px 0;
      text-align: left;
    }
    th {
      background-color: #f1f5f9;
      color: #475569;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 12px 16px;
      border-bottom: 2px solid #e2e8f0;
    }
    td {
      padding: 14px 16px;
      border-bottom: 1px solid #f1f5f9;
      font-size: 13px;
      color: #334155;
    }
    tr:hover {
      background-color: #f8fafc;
    }
    .query-text {
      font-weight: 600;
      color: #0f172a;
    }
    .badge-status {
      display: inline-block;
      padding: 4px 8px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      border-radius: 6px;
    }
    .status-done { background-color: #dcfce7; color: #15803d; }
    .status-pending { background-color: #fef9c3; color: #854d0e; }
    .status-error { background-color: #fee2e2; color: #b91c1c; }
    
    .badge-mention {
      background-color: #e0e7ff;
      color: #4338ca;
    }
    .badge-no-mention {
      background-color: #f1f5f9;
      color: #64748b;
    }
    .print-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #e2e8f0;
      font-size: 11px;
      color: #94a3b8;
    }
    .print-btn-fixed {
      position: fixed;
      bottom: 25px;
      right: 25px;
      background: #4f46e5;
      color: white;
      border: none;
      padding: 12px 24px;
      font-weight: 700;
      border-radius: 12px;
      box-shadow: 0 10px 15px -3px rgba(79, 70, 229, 0.3);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      transition: all 0.2s;
    }
    .print-btn-fixed:hover {
      background: #4338ca;
      transform: translateY(-2px);
    }
    @media print {
      body {
        background: white;
        padding: 0;
      }
      .container {
        box-shadow: none;
        border: none;
        padding: 0;
      }
      .print-btn-fixed {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="header-top">
        <span class="badge" style="background-color: #fffbeb; color: #d97706; border: 1px solid #fde68a;">⚠️ Initial Scan Only</span>
        <button class="print-btn-fixed" onclick="window.print()">
          Print / Save as PDF
        </button>
      </div>
      <h1>GEO Optimization Report (Initial Scan)</h1>
      <p class="subtitle">Competitive Visibility, Share of Voice, and Actionable AI Overview Analytics</p>

      <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 16px; margin-top: 20px; font-size: 13px; color: #b45309; line-height: 1.5; font-family: 'Inter', sans-serif;">
        ⚠️ <strong>Notice:</strong> This report represents an <strong>initial scan</strong> of the target brand's search and AI visibility profile. Continued grounding assessments and deeper matrix analyses are recommended to build highly definitive search engine metrics.
      </div>
      
      <div class="meta-grid">
        <div class="meta-item">
          <span class="meta-label">Target Brand</span>
          <span class="meta-value">${brandName}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Domain Verified</span>
          <span class="meta-value">${brandUrl}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Report Compiled</span>
          <span class="meta-value">${dateStr}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Queries Audited</span>
          <span class="meta-value">${completedAnalyses.length} / ${analyses.length} Total</span>
        </div>
      </div>
    </div>
    
    <div class="section-title">
      Executive Summarized Insights
    </div>
    <div class="desc-box">
      <p>${formattedSummary}</p>
    </div>
    
    <div class="section-title">
      Visual Performance Metrics & Share of Voice
    </div>
    <div style="display: grid; grid-template-cols: repeat(auto-fit, minmax(320px, 1fr)); gap: 20px; margin-bottom: 24px;">
      <!-- Sentiment Performance Chart -->
      <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-sizing: border-box;">
        <div style="font-size: 13.5px; font-weight: 700; color: #1e1b4b; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.03em;">
          Sentiment Prevalence Breakdown
        </div>
        ${totalSentiment > 0 ? `
          <div style="display: flex; align-items: center; justify-content: space-around; gap: 16px; min-height: 120px;">
            <div style="position: relative; width: 100px; height: 100px; flex-shrink: 0;">
              <svg viewBox="0 0 120 120" style="width: 100%; height: 100%;">
                <circle cx="60" cy="60" r="50" fill="transparent" stroke="#f1f5f9" stroke-width="12"></circle>
                ${sentimentSvg}
              </svg>
              <div style="position: absolute; top:0; left:0; right:0; bottom:0; display:flex; flex-direction:column; align-items:center; justify-content:center; pointer-events:none;">
                <span style="font-size:8px; text-transform:uppercase; font-weight:700; color:#94a3b8; font-family:'Inter',sans-serif;">Audited</span>
                <span style="font-size:15px; font-weight:800; color:#0f172a; font-family:'Inter',sans-serif;">${totalSentiment}</span>
              </div>
            </div>
            <div style="flex: 1; display:flex; flex-direction:column; gap:4px; min-width: 130px;">
              ${sentimentLegendHtml}
            </div>
          </div>
        ` : `
          <div style="font-size:12px; color:#64748b; text-align:center; padding: 30px 0; font-family:'Inter',sans-serif;">No sentiment records found in this dataset.</div>
        `}
      </div>

      <!-- Competitor Share of Voice Chart -->
      <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-sizing: border-box;">
        <div style="font-size: 13.5px; font-weight: 700; color: #1e1b4b; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.03em;">
          Top Competitors Share of Voice
        </div>
        ${totalCompetitorsValue > 0 ? `
          <div style="display: flex; align-items: center; justify-content: space-around; gap: 16px; min-height: 120px;">
            <div style="position: relative; width: 100px; height: 100px; flex-shrink: 0;">
              <svg viewBox="0 0 120 120" style="width: 100%; height: 100%;">
                <circle cx="60" cy="60" r="50" fill="transparent" stroke="#f1f5f9" stroke-width="12"></circle>
                ${competitorSvg}
              </svg>
              <div style="position: absolute; top:0; left:0; right:0; bottom:0; display:flex; flex-direction:column; align-items:center; justify-content:center; pointer-events:none;">
                <span style="font-size:8px; text-transform:uppercase; font-weight:700; color:#94a3b8; font-family:'Inter',sans-serif;">Mentions</span>
                <span style="font-size:15px; font-weight:800; color:#0f172a; font-family:'Inter',sans-serif;">${totalCompetitorsValue}</span>
              </div>
            </div>
            <div style="flex: 1; display:flex; flex-direction:column; gap:4px; min-width: 130px;">
              ${competitorLegendHtml}
            </div>
          </div>
        ` : `
          <div style="font-size:12px; color:#64748b; text-align:center; padding: 30px 0; font-family:'Inter',sans-serif;">No competitors detected in search results.</div>
        `}
      </div>
    </div>

    <!-- Domain Citations Block -->
    <div style="background: white; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; margin-bottom: 30px;">
      <div style="font-size: 13.5px; font-weight: 700; color: #1e1b4b; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 16px; text-transform: uppercase; letter-spacing: 0.03em;">
        Top Grounded Domain Sources (Citation Counts)
      </div>
      ${sortedCitations.length > 0 ? `
        <div style="display: flex; flex-direction: column; gap: 4px;">
          ${citationsHtml}
        </div>
      ` : `
        <div style="font-size:12px; color:#64748b; text-align:center; padding: 20px 0; font-family:'Inter',sans-serif;">No domain sources citations available.</div>
      `}
    </div>

    <div class="section-title">
      Detailed Brand Visibility Matrix (${completedAnalyses.length} queries)
    </div>
    <table>
      <thead>
        <tr>
          <th>Search Query</th>
          <th>Intent Group</th>
          <th>Brand Mentioned?</th>
          <th>Sentiment</th>
          <th>Domain Cited?</th>
          <th>Top Competitors Cited</th>
        </tr>
      </thead>
      <tbody>
        ${completedAnalyses.map(a => {
          const res = a.analysis;
          const mentionText = res ? (res.brandMentioned ? "Yes" : "No") : "N/A";
          const mentionBadge = res ? (res.brandMentioned ? 'badge-mention' : 'badge-no-mention') : '';
          const sentimentText = res ? res.sentiment : "N/A";
          const citationsText = res ? (res.domainCited ? "Yes" : "No") : "N/A";
          const competitorList = res && res.competitorsMentioned && res.competitorsMentioned.length > 0
            ? res.competitorsMentioned.join(", ") 
            : "None detected";
          
          return `
            <tr>
              <td><span class="query-text">${a.question}</span></td>
              <td><span style="font-weight: 500; font-size:11px; text-transform:uppercase; color:#64748b;">${a.intent}</span></td>
              <td><span class="badge-status ${mentionBadge}">${mentionText}</span></td>
              <td><span style="text-transform: capitalize; font-weight:600; color: ${sentimentText === 'positive' ? '#16a34a' : sentimentText === 'negative' ? '#dc2626' : '#475569'};">${sentimentText}</span></td>
              <td><span class="badge-status ${res && res.domainCited ? 'badge-mention' : 'badge-no-mention'}">${citationsText}</span></td>
              <td><span style="font-size:12px; color: #475569;">${competitorList}</span></td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
    
    <div class="print-footer">
      <span>AI-Guided GEO Audit Stack Report</span>
      <span>${brandName} - Private & Confidential</span>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const brandFile = brandName.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    
    link.href = url;
    link.setAttribute("download", `geo_stakeholder_report_${brandFile}.html`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const startAnalysis = async (targetBrand: string) => {
    const itemsToProcess = analyses.filter(a => a.selected && a.status === "pending");
    if (itemsToProcess.length === 0) return;

    setActiveTab("results");
    isStoppingRef.current = false;
    setIsStopping(false);

    let currentAnalyses = [...analyses];

    for (let i = 0; i < currentAnalyses.length; i += 1) {
      if (isStoppingRef.current) {
        break;
      }
      const item = currentAnalyses[i];
      if (!item.selected || item.status !== "pending") continue;

      // Mark as analyzing
      item.status = "analyzing";
      setAnalyses([...currentAnalyses]);

      try {
        // Add a small delay between requests to avoid burst rate limits with abort option
        await new Promise((resolve, reject) => {
          const timeoutId = setTimeout(resolve, 800);
          const intervalId = setInterval(() => {
            if (isStoppingRef.current) {
              clearTimeout(timeoutId);
              clearInterval(intervalId);
              reject(new Error("aborted"));
            }
          }, 50);
        });

        if (isStoppingRef.current) {
          throw new Error("aborted");
        }

        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            question: item.question, 
            brand: targetBrand,
            competitors: competitorNames,
            domain: targetDomain,
            competitorDomains: competitorDomainsList,
            country
          }),
        });
        
        if (isStoppingRef.current) {
          throw new Error("aborted");
        }

        if (res.status === 429) {
          item.status = "quota_exceeded";
          setAnalyses([...currentAnalyses]);
          break;
        }

        if (!res.ok) throw new Error("Analysis failed");
        
        const result = await res.json();
        
        if (isStoppingRef.current) {
          throw new Error("aborted");
        }

        item.answer = result.answer;
        item.sources = result.sources;
        item.searchQueries = result.searchQueries;
        item.analysis = result.analysis;
        item.status = "done";
      } catch (error: any) {
        if (error?.message === "aborted" || isStoppingRef.current) {
          item.status = "pending";
        } else {
          item.status = "error";
        }
      }
      
      setAnalyses([...currentAnalyses]);
    }

    // Cleanup: revert any in-progress items to pending
    const baseCleaned: QuestionAnalysis[] = currentAnalyses.map(a => {
      if (a.status === "analyzing") {
        return { ...a, status: "pending" as const };
      }
      return a;
    });
    setAnalyses(baseCleaned);
    setIsStopping(false);
    isStoppingRef.current = false;
  };

  const toggleSelect = (index: number) => {
    const newAnalyses = [...analyses];
    newAnalyses[index].selected = !newAnalyses[index].selected;
    setAnalyses(newAnalyses);
  };

  const handleDeleteQuery = (index: number) => {
    setAnalyses(prev => prev.filter((_, idx) => idx !== index));
  };

  const [recommendationError, setRecommendationError] = useState("");
  const [isGeneratingCombinedRec, setIsGeneratingCombinedRec] = useState(false);
  const [combinedRecError, setCombinedRecError] = useState("");

  const handleGenerateRecommendation = async (item: QuestionAnalysis) => {
    if (!item.answer) return;
    setIsGeneratingRecommendation(item.question);
    setRecommendationError("");
    try {
      const res = await fetch("/api/recommend-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: item.question,
          answer: item.answer,
          brand: targetBrand,
          competitors: competitorNames,
          domain: targetDomain,
          competitorDomains: competitorDomainsList,
          brandMentioned: item.analysis?.brandMentioned,
          domainCited: item.analysis?.domainCited,
          language: language
        }),
      });

      if (!res.ok) throw new Error("Failed to load content recommendations");
      const recommendations = await res.json();
      
      setSelectedRecommendation({
        question: item.question,
        strategySummary: recommendations.strategySummary || "Configure high authority references to rank on LLM queries.",
        recommendedContents: recommendations.recommendedContents || []
      });
    } catch (err: any) {
      console.error(err);
      setRecommendationError("Failed to fetch suitable content recommendations. Please check your network and try again.");
    } finally {
      setIsGeneratingRecommendation(null);
    }
  };

  const handleGenerateCombinedRecommendation = async () => {
    const completedSelectedItems = analyses.filter(a => a.selected && a.status === "done");
    if (completedSelectedItems.length === 0) {
      setCombinedRecError("Please check the checkboxes for completed query rows first.");
      return;
    }

    setIsGeneratingCombinedRec(true);
    setCombinedRecError("");
    try {
      const res = await fetch("/api/combine-recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand: targetBrand,
          competitors: competitorNames,
          domain: targetDomain,
          competitorDomains: competitorDomainsList,
          items: completedSelectedItems.map(item => ({
            question: item.question,
            answer: item.answer,
            analysis: item.analysis
          })),
          language: language
        })
      });

      if (!res.ok) {
        if (res.status === 429) {
          throw new Error("Quota exceeded. Please wait a moment or verify your API configuration.");
        }
        throw new Error("Failed to load combined GEO recommendations.");
      }

      const recommendations = await res.json();
      setSelectedRecommendation({
        question: `Combined GEO Content Strategy (${completedSelectedItems.length} Queries Selected)`,
        strategySummary: recommendations.strategySummary || "Consolidated authority and brand reinforcement strategy for your selected queries.",
        recommendedContents: recommendations.recommendedContents || []
      });
    } catch (err: any) {
      console.error(err);
      setCombinedRecError(err.message || "Failed to fetch combined recommendations. Please try again.");
    } finally {
      setIsGeneratingCombinedRec(false);
    }
  };

  const toggleSelectAll = (selected: boolean) => {
    setAnalyses(prev => prev.map(a => ({ ...a, selected })));
  };

  const handleFindLinks = async () => {
    const urlToScan = scanUrl;
    if (!urlToScan) return;
    
    setIsDiscoveringLinks(true);
    setGeoScanError("");
    setDiscoveredLinks([]);
    setSelectedLinks([]);
    
    try {
      const res = await fetch("/api/list-domain-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlToScan }),
      });
      if (!res.ok) throw new Error("Failed to discover links");
      const data = await res.json();
      const discovered = Array.isArray(data.links) ? data.links : [];
      setDiscoveredLinks(discovered);

      // Normalize match comparisons
      const normalizedInput = urlToScan.trim().toLowerCase().replace(/\/$/, "");
      const matches = discovered.filter(link => {
        const normalizedLink = link.trim().toLowerCase().replace(/\/$/, "");
        return normalizedLink === normalizedInput || 
               normalizedLink.replace(/^https?:\/\/(www\.)?/, "") === normalizedInput.replace(/^https?:\/\/(www\.)?/, "");
      });

      if (matches.length > 0) {
        setSelectedLinks(matches);
      } else {
        setSelectedLinks([urlToScan]);
      }
    } catch (err) {
      setGeoScanError(err instanceof Error ? err.message : "Error discovering links");
    } finally {
      setIsDiscoveringLinks(false);
    }
  };

  const handleDomainScan = async (customUrls?: string[]) => {
    const urlToScan = scanUrl;
    const brandToScan = scanBrand;
    if (!urlToScan && (!customUrls || customUrls.length === 0)) {
      setGeoScanError("Please enter a domain to scan or import manual links");
      return;
    }
    setIsScanningGeo(true);
    setGeoScanError("");
    try {
      const urlsToProcess = customUrls && customUrls.length > 0 
        ? customUrls 
        : (selectedLinks.length > 0 ? selectedLinks : [urlToScan]);

      const res = await fetch("/api/scan-geo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          url: urlToScan || (customUrls && customUrls[0]), 
          urls: urlsToProcess,
          brand: brandToScan || 'the brand' 
        }),
      });
      if (!res.ok) throw new Error("Failed to scan domain");
      const data = await res.json();
      setGeoScanResult(data);
    } catch (err) {
      setGeoScanError(err instanceof Error ? err.message : "Error scanning domain");
    } finally {
      setIsScanningGeo(false);
    }
  };

  const handleExportDomainScanPdf = () => {
    if (!geoScanResult) return;
    
    const domain = scanUrl || "Unknown Domain";
    const brand = scanBrand || "Your Brand";
    const dateStr = new Date().toLocaleDateString(undefined, {
      year: "numeric", month: "long", day: "numeric",
      hour: "2-digit", minute: "2-digit"
    });

    // Helper to safely transition HTML special chars so that e.g. <h1> tag representations in comments aren't evaluated as block HTML elements.
    const escapeHtml = (unsafe: string) => {
      if (!unsafe) return "";
      const escaped = String(unsafe)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
      
      // Convert markdown **text** to safe bold tags and `code` to safe custom code tags
      return escaped
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/`([^`]+)`/g, "<code style='font-family: monospace; background-color: #f1f5f9; padding: 2px 4px; border-radius: 4px; font-size: 90%; color: #e11d48;'>$1</code>");
    };
    
    // Technical checks details
    const techResult = geoScanResult.technicalChecks || {
      robotsTxt: false, sitemap: false, schema: false, canonical: false, cleanHtml: false
    };

    // On-page results details
    const onpageRows = geoScanResult.seoAudit?.onPageResults?.map(r => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 10px; font-size: 11px; font-family: monospace; color: #4a5568; max-width: 250px; overflow-wrap: break-word;">${escapeHtml(r.url)}</td>
        <td style="padding: 10px; font-size: 11px; font-weight: bold; color: #1a202c;">${escapeHtml(r.title || "(Missing)")}</td>
        <td style="padding: 10px; font-size: 11px; text-align: center;">${r.wordCount}</td>
        <td style="padding: 10px; font-size: 11px; text-align: center;">H1: ${r.h1Count} / H2: ${r.h2Count}</td>
        <td style="padding: 10px; font-size: 11px; text-align: center;">
          <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 10px; background-color: ${r.schemaReady ? "#e6fffa; color: #319795;" : "#fed7d7; color: #9b2c2c;"}">${r.schemaReady ? "YES" : "NO"}</span>
        </td>
      </tr>
    `).join("") || "";

    // Issues list
    const issuesList = geoScanResult.seoAudit?.issues?.map(issue => `
      <div style="padding: 12px; border: 1px solid ${issue.type === 'critical' ? '#fecaca' : issue.type === 'warning' ? '#fef3c7' : '#e2e8f0'}; background-color: ${issue.type === 'critical' ? '#fdf2f2' : issue.type === 'warning' ? '#fffbeb' : '#f8fafc'}; border-radius: 8px; margin-bottom: 10px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
          <span style="font-size: 11px; font-weight: bold; color: ${issue.type === 'critical' ? '#b91c1c' : issue.type === 'warning' ? '#b45309' : '#1e3a8a'}; text-transform: uppercase;">[${escapeHtml(issue.category)}] ${escapeHtml(issue.title)}</span>
          <span style="font-size: 9px; font-weight: bold; padding: 2px 6px; border-radius: 4px; background-color: ${issue.type === 'critical' ? '#fee2e2' : issue.type === 'warning' ? '#fef3c7' : '#dbeafe'}; color: ${issue.type === 'critical' ? '#991b1b' : issue.type === 'warning' ? '#92400e' : '#1e40af'}; text-transform: uppercase;">${issue.type}</span>
        </div>
        <div style="font-size: 11px; color: #4a5568; margin-bottom: 4px;"><strong>Target page:</strong> <code style="font-family: monospace;">${escapeHtml(issue.url)}</code></div>
        <div style="font-size: 11px; color: #2d3748; margin-bottom: 4px;"><strong>Findings:</strong> ${escapeHtml(issue.message)}</div>
        <div style="font-size: 11px; color: #1a202c; font-weight: bold;"><strong>Required Action:</strong> ${escapeHtml(issue.recommendation)}</div>
      </div>
    `).join("") || "";

    // Metrics rows
    const metricCards = geoScanResult.metrics?.map(m => `
      <div style="border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; background-color: #ffffff; margin-bottom: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="font-size: 13px; font-weight: bold; color: #2d3748;">${escapeHtml(m.name)}</span>
          <span style="font-size: 14px; font-weight: 800; color: ${m.score >= 80 ? '#10b981' : m.score >= 60 ? '#f59e0b' : '#ef4444'};">${m.score}/100</span>
        </div>
        <p style="font-size: 11px; color: #4a5568; margin: 0; line-height: 1.4;">${escapeHtml(m.comment)}</p>
      </div>
    `).join("") || "";

    // Recommendations list
    const recList = geoScanResult.recommendations?.map((r, i) => `
      <li style="font-size: 12px; color: #2d3748; margin-bottom: 8px; line-height: 1.5;">
        ${escapeHtml(r)}
      </li>
    `).join("") || "";

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>GEO & SEO Readiness Stakeholder Report - ${domain}</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
        body {
            font-family: 'Inter', sans-serif;
            line-height: 1.6;
            color: #2d3748;
            background-color: #f7fafc;
            margin: 0;
            padding: 40px 20px;
        }
        .container {
            max-width: 850px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 16px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.05);
            padding: 40px;
            border: 1px solid #e2e8f0;
        }
        .header {
            border-bottom: 2px solid #edf2f7;
            padding-bottom: 24px;
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .brand-logo {
            font-size: 18px;
            font-weight: 800;
            color: #4f46e5;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .report-badge {
            background-color: #e0e7ff;
            color: #4338ca;
            padding: 4px 12px;
            border-radius: 9999px;
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .title-section h1 {
            font-size: 26px;
            font-weight: 800;
            color: #1a202c;
            margin: 0 0 8px 0;
            letter-spacing: -0.5px;
        }
        .title-section p {
            font-size: 13px;
            color: #718096;
            margin: 0;
        }
        .grid-meta {
            display: grid;
            grid-template-columns: 2fr 1fr;
            gap: 24px;
            margin-top: 24px;
            border-top: 1px solid #edf2f7;
            padding-top: 24px;
        }
        .score-circle-container {
            background-color: #f8fafc;
            border-radius: 12px;
            border: 1px solid #edf2f7;
            padding: 20px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
        }
        .score-num {
            font-size: 48px;
            font-weight: 800;
            color: ${geoScanResult.overallScore >= 80 ? '#10b981' : geoScanResult.overallScore >= 60 ? '#f59e0b' : '#ef4444'};
            line-height: 1;
            margin-bottom: 4px;
        }
        .score-label {
            font-size: 10px;
            text-transform: uppercase;
            font-weight: 800;
            color: #718096;
            letter-spacing: 1px;
        }
        .meta-values {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
        }
        .meta-item {
            display: flex;
            flex-direction: column;
        }
        .meta-label {
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
            color: #a0aec0;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
        }
        .meta-value {
            font-size: 13px;
            font-weight: 600;
            color: #2d3748;
        }
        .section-title {
            font-size: 16px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #1a202c;
            margin-top: 40px;
            margin-bottom: 16px;
            padding-bottom: 8px;
            border-bottom: 1px solid #edf2f7;
        }
        .tech-grids {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
        }
        .tech-card {
            background-color: #f8fafc;
            border: 1px solid #edf2f7;
            border-radius: 8px;
            padding: 12px;
            text-align: center;
        }
        .tech-card-title {
            font-size: 10px;
            font-weight: bold;
            color: #718096;
            text-transform: uppercase;
            margin-bottom: 6px;
        }
        .tech-card-status {
            font-size: 11px;
            font-weight: 800;
        }
        .print-btn {
            background-color: #4f46e5;
            color: #ffffff;
            border: none;
            padding: 12px 24px;
            font-size: 13px;
            font-weight: bold;
            border-radius: 8px;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(79, 70, 229, 0.2);
            display: block;
            margin: 30px auto 0 auto;
            transition: opacity 0.2s;
        }
        .print-btn:hover {
            opacity: 0.9;
        }
        @media print {
            body {
                background-color: #ffffff;
                padding: 0;
            }
            .container {
                box-shadow: none;
                border: none;
                padding: 0;
            }
            .print-btn {
                display: none;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <span class="brand-logo">SEO & GEO Auditor Pro</span>
            <span class="report-badge" style="background-color: #fffbeb; color: #d97706; border: 1px solid #fde68a; font-weight: bold; padding: 4px 10px; border-radius: 9999px;">⚠️ Initial Scan Only</span>
        </div>
        
        <div class="title-section">
            <h1>SEO & GEO Readiness Audit Report (Initial Scan)</h1>
            <p>A comprehensive diagnostic evaluation of meta elements, semantic headers, and AI retrieval indicators.</p>
        </div>

        <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px; margin-top: 24px; font-size: 12px; color: #b45309; font-weight: 500; font-family: 'Inter', sans-serif;">
            ⚠️ <strong>Notice:</strong> This document represents an <strong>initial scan</strong> of the target brand's online footprint. Further full-corpus audits and model groundings are recommended to establish a definitive GEO compliance index.
        </div>
        
        <div class="grid-meta">
            <div class="meta-values">
                <div class="meta-item">
                    <span class="meta-label">Target Website</span>
                    <span class="meta-value">${escapeHtml(domain)}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-label">Brand Name</span>
                    <span class="meta-value">${escapeHtml(brand)}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-label">Audit Timestamp</span>
                    <span class="meta-value">${dateStr}</span>
                </div>
                <div class="meta-item">
                    <span class="meta-label">Pages Inspected</span>
                    <span class="meta-value">${geoScanResult.scannedUrls?.length || 0} Pages</span>
                </div>
            </div>
            
            <div class="score-circle-container">
                <div class="score-num">${geoScanResult.overallScore}</div>
                <div class="score-label">Readiness Index</div>
            </div>
        </div>
        
        <div class="section-title">Technical Index Validation</div>
        <div class="tech-grids">
            <div class="tech-card">
                <div class="tech-card-title">robots.txt</div>
                <div class="tech-card-status" style="color: ${techResult.robotsTxt ? '#10b981' : '#f59e0b'};">${techResult.robotsTxt ? '✔ DEPLOYED' : '✘ MISSING'}</div>
            </div>
            <div class="tech-card">
                <div class="tech-card-title">Sitemap XML</div>
                <div class="tech-card-status" style="color: ${techResult.sitemap ? '#10b981' : '#ef4444'};">${techResult.sitemap ? '✔ DEPLOYED' : '✘ MISSING'}</div>
            </div>
            <div class="tech-card">
                <div class="tech-card-title">Structured Schema</div>
                <div class="tech-card-status" style="color: ${techResult.schema ? '#10b981' : '#ef4444'};">${techResult.schema ? '✔ INSTALLED' : '✘ ABSENT'}</div>
            </div>
            <div class="tech-card">
                <div class="tech-card-title">Canonical Tags</div>
                <div class="tech-card-status" style="color: ${techResult.canonical ? '#10b981' : '#ef4444'};">${techResult.canonical ? '✔ ROBUST' : '✘ WARNING'}</div>
            </div>
            <div class="tech-card">
                <div class="tech-card-title">HTML Optimization</div>
                <div class="tech-card-status" style="color: ${techResult.cleanHtml ? '#10b981' : '#ef4444'};">${techResult.cleanHtml ? '✔ OPTIMIZED' : '✘ BULKY'}</div>
            </div>
            <div class="tech-card">
                <div class="tech-card-title">Scanned URLs</div>
                <div class="tech-card-status" style="color: #4f46e5;">${geoScanResult.scannedUrls?.length || 0} STREAMS</div>
            </div>
        </div>

        <div class="section-title">Performance Metrics Breakdown</div>
        <div style="display: grid; grid-template-columns: 1fr; gap: 16px;">
            ${metricCards}
        </div>

        ${onpageRows.length > 0 ? `
        <div class="section-title">Individual Checked Page Matrices</div>
        <table style="width: 100%; border-collapse: collapse; text-align: left; margin-bottom: 30px;">
          <thead>
            <tr style="background-color: #f8fafc; border-bottom: 2px solid #edf2f7; color: #718096; text-transform: uppercase; font-size: 10px; font-weight: bold;">
              <th style="padding: 10px;">Page Address</th>
              <th style="padding: 10px;">Title tag</th>
              <th style="padding: 10px; text-align: center;">Words</th>
              <th style="padding: 10px; text-align: center;">semantic headers</th>
              <th style="padding: 10px; text-align: center;">JSON-LD Schema</th>
            </tr>
          </thead>
          <tbody>
            ${onpageRows}
          </tbody>
        </table>
        ` : ''}

        ${issuesList.length > 0 ? `
        <div class="section-title">Identified Critical/Warning SEO Red Flags</div>
        <div>
            ${issuesList}
        </div>
        ` : ''}

        ${recList.length > 0 ? `
        <div class="section-title">Key Actionable Recommendations (GEO & SEO Boosts)</div>
        <ol style="padding-left: 20px; margin: 0;">
            ${recList}
        </ol>
        ` : ''}
        
        <button class="print-btn" onclick="window.print()">Print or Save as PDF</button>
    </div>
    
    <script>
        // Trigger print popup immediately when downloaded/opened
        setTimeout(function() {
            window.print();
        }, 500);
    </script>
</body>
</html>
    `;

    // Download flow
    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${domain.replace(/[^a-zA-Z0-9]/g, "_")}_GEO_Readiness_Report.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const manualUrlsNormalized = useMemo(() => {
    return manualLinkInput
      .split("\n")
      .map(u => u.trim())
      .filter(u => u.length > 0)
      .map(u => {
        let trimmed = u;
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
          trimmed = "https://" + trimmed;
        }
        try {
          new URL(trimmed);
          return trimmed;
        } catch (e) {
          return "";
        }
      })
      .filter(u => u !== "");
  }, [manualLinkInput]);

  const uniqueIntents = useMemo(() => {
    const intents = new Set<string>();
    analyses.forEach(a => {
      if (a.intent) intents.add(a.intent);
    });
    return Array.from(intents).sort();
  }, [analyses]);

  const filteredAnalyses = useMemo(() => {
    const chosen = analyses.filter(a => a.selected);
    if (intentFilter === "all") return chosen;
    return chosen.filter(a => a.intent === intentFilter);
  }, [analyses, intentFilter]);

  const pendingUniqueIntents = useMemo(() => {
    const intents = new Set<string>();
    analyses.forEach(a => {
      if (a.intent) intents.add(a.intent);
    });
    return Array.from(intents).sort();
  }, [analyses]);

  const filteredPendingAnalyses = useMemo(() => {
    if (pendingIntentFilter === "all") return analyses;
    return analyses.filter(a => a.intent === pendingIntentFilter);
  }, [analyses, pendingIntentFilter]);

  // Metrics calculation
  const completed = analyses.filter(a => a.status === "done" && a.analysis);
  const totalCompleted = completed.length;
  const completedSelectedCount = useMemo(() => {
    return analyses.filter(a => a.selected && a.status === "done").length;
  }, [analyses]);
  
  const brandMentions = completed.filter(a => a.analysis?.brandMentioned).length;
  const mentionRate = totalCompleted ? Math.round((brandMentions / totalCompleted) * 100) : 0;
  
  const domainCitations = completed.filter(a => a.analysis?.domainCited).length;
  const citationRate = totalCompleted ? Math.round((domainCitations / totalCompleted) * 100) : 0;
  
  const sentiments = {
    positive: completed.filter(a => a.analysis?.sentiment === "positive").length,
    neutral: completed.filter(a => a.analysis?.sentiment === "neutral").length,
    negative: completed.filter(a => a.analysis?.sentiment === "negative").length,
  };

  const competitorCounts = completed.reduce((acc, curr) => {
    curr.analysis?.competitorsMentioned.forEach(c => {
      acc[c] = (acc[c] || 0) + 1;
    });
    return acc;
  }, {} as Record<string, number>);
  
  const competitorDomainsCitations = completed.reduce((acc, curr) => {
    curr.analysis?.competitorDomainsCited?.forEach(d => {
      acc[d] = (acc[d] || 0) + 1;
    });
    return acc;
  }, {} as Record<string, number>);

  const hasCompetitorCitations = Object.keys(competitorDomainsCitations).length > 0;

  const topCompetitors = Object.entries(competitorCounts)
    .sort((a, b) => b[1] - a[1]);

  const competitorPieData = useMemo(() => {
    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#64748b'];
    return topCompetitors.slice(0, 8).map(([name, value], index) => ({
      name,
      value,
      color: colors[index % colors.length]
    }));
  }, [topCompetitors]);

  const sentimentData = [
    { name: 'Positive', value: sentiments.positive, color: '#10B981' },
    { name: 'Neutral', value: sentiments.neutral, color: '#9CA3AF' },
    { name: 'Negative', value: sentiments.negative, color: '#EF4444' },
  ].filter(d => d.value > 0);

  const sourcesSummary = useMemo(() => {
    const summary: Record<string, { url: string; count: number }> = {};
    completed.forEach(a => {
      a.sources?.forEach(s => {
        let _domain = s.url;
        try {
          _domain = new URL(s.url).hostname.replace(/^www\./, '');
        } catch(e) {}
        const key = _domain;
        if (!summary[key]) {
          summary[key] = { url: s.url, count: 0 };
        }
        summary[key].count += 1;
      });
    });
    return Object.entries(summary)
      .map(([title, data]) => ({ title, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [completed]);

  const allDetailedSources = useMemo(() => {
    const list: { title: string; url: string; domain: string; description?: string; position?: number; query?: string }[] = [];
    completed.forEach(a => {
      a.sources?.forEach(s => {
        let _domain = "unknown";
        try { _domain = new URL(s.url).hostname.replace(/^www\./, ''); } catch(e) {}
        list.push({ 
          title: s.title || "Untitled", 
          url: s.url, 
          domain: _domain, 
          description: s.description, 
          position: s.position,
          query: a.question
        });
      });
    });
    return list;
  }, [completed]);

  const uniqueSourceQueries = useMemo(() => {
    const set = new Set<string>();
    allDetailedSources.forEach(s => {
      if (s.query) set.add(s.query);
    });
    return Array.from(set);
  }, [allDetailedSources]);

  const filteredDetailedSources = useMemo(() => {
    if (sourcesQueryFilter === "all") {
      return allDetailedSources;
    }
    return allDetailedSources.filter(s => s.query === sourcesQueryFilter);
  }, [allDetailedSources, sourcesQueryFilter]);

  const totalSourcesPages = Math.ceil(filteredDetailedSources.length / 6);
  const paginatedSources = filteredDetailedSources.slice((sourcesPage - 1) * 6, sourcesPage * 6);
  const totalCompetitorPages = Math.ceil(topCompetitors.length / 10);
  const paginatedCompetitors = topCompetitors.slice((competitorsPage - 1) * 10, competitorsPage * 10);

  return (
    <div className={`min-h-screen p-4 md:p-6 flex flex-col font-sans transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100 dark' : 'bg-slate-50 text-slate-900 light'}`}>
      <div className="w-full max-w-7xl mx-auto flex-1 flex flex-col gap-6">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <BarChart2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className={`${theme === 'dark' ? 'text-white' : 'text-slate-900'} font-bold text-xl tracking-tight transition-colors`}>
                GEO.pulse <span className={`${theme === 'dark' ? 'text-slate-500' : 'text-slate-400'} font-normal`}>| Gemini Analytics</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end md:self-auto">
            <button
              onClick={() => setTheme(prev => prev === "dark" ? "light" : "dark")}
              type="button"
              className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center shadow-sm ${
                theme === "dark" 
                  ? "bg-slate-900 border-slate-800 text-amber-400 hover:text-amber-300 hover:bg-slate-800" 
                  : "bg-white border-slate-200 text-amber-600 hover:bg-slate-100/80"
              }`}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Default Dark Mode"}
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 fill-amber-400/20" />
              ) : (
                <Moon className="w-4 h-4 fill-indigo-600/10 text-indigo-600" />
              )}
            </button>

            <nav className={`flex p-1 rounded-xl border ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/50 border-slate-300'}`}>
              <button
                 onClick={() => setActiveTab("topic-planner")}
                 className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                   activeTab === 'topic-planner' 
                     ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                     : theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                 }`}
              >
                <Layers className="w-3.5 h-3.5" /> Topic Planner <span className="text-[10px] font-medium opacity-80">(Optional)</span>
              </button>
              <button
                 onClick={() => setActiveTab("input")}
                 className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                   activeTab === 'input' 
                     ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                     : theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                 }`}
              >
                <Settings2 className="w-3.5 h-3.5" /> Query Finder
              </button>
              <button
                 onClick={() => setActiveTab("results")}
                 className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                   activeTab === 'results' 
                     ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                     : theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                 }`}
                 disabled={analyses.length === 0}
              >
                <BarChart2 className="w-3.5 h-3.5" /> Results {analyses.length > 0 && <span className={`ml-1 px-1.5 py-0.5 rounded text-[10px] ${theme === 'dark' ? 'bg-slate-950/50' : 'bg-slate-300/50'}`}>{analyses.length}</span>}
              </button>
              <button
                 onClick={() => setActiveTab("domain-scan")}
                 className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                   activeTab === 'domain-scan' 
                     ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                     : theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                 }`}
              >
                <Globe className="w-3.5 h-3.5" /> Domain Scan
              </button>
              <button
                 onClick={() => setActiveTab("guide")}
                 className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                   activeTab === 'guide' 
                     ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/15' 
                     : theme === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                 }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Guide & Instructions
              </button>
            </nav>
          </div>
        </header>

        {activeTab === "input" ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
             {/* Initial GEO Health Scan Disclaimer */}
            <div className={`p-4 rounded-3xl border flex items-start gap-3.5 ${
              theme === 'dark' 
                ? 'bg-slate-900/40 border-indigo-900/35 text-slate-300' 
                : 'bg-indigo-50/40 border-indigo-200/60 text-slate-700'
            }`}>
              <AlertCircle className={`w-5 h-5 shrink-0 mt-0.5 ${theme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'}`} />
              <div className="space-y-0.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-indigo-400">Initial GEO Health Scan Diagnostics</h4>
                <p className="text-xs leading-relaxed text-slate-400">
                  This tool operates as an <strong>initial GEO health scan</strong>. Input your target Brand Name and Domain, discover common user search query vectors, and select your top questions to run diagnostic audits on brand citation visibility.
                </p>
              </div>
            </div>

            {/* Input Section */}
            <div className="space-y-4">
              <div className="bg-slate-900 p-5 rounded-3xl border border-slate-800 space-y-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <Globe className="w-4 h-4" /> Brand & Domain Tracking
                  </h3>
                  <button
                    onClick={addCompetitorRow}
                    className="text-[10px] font-bold text-indigo-400 uppercase flex items-center gap-1 hover:text-indigo-300 transition-colors"
                    disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                  >
                    <Plus className="w-3 h-3" /> Add Competitor
                  </button>
                </div>

                <div className="space-y-3">
                  {brandEntries.map((entry, index) => (
                    <div key={entry.id} className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end bg-slate-950/30 p-3 rounded-2xl border border-slate-800/50">
                      <div className="lg:col-span-1 flex items-center h-[38px]">
                        <span className={`text-[9px] font-bold uppercase tracking-tighter px-2 py-1 rounded ${entry.id === 'target' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-slate-800 text-slate-500'}`}>
                          {entry.id === 'target' ? 'Target' : `Comp ${index}`}
                        </span>
                      </div>
                      <div className="lg:col-span-4 space-y-1">
                        <label className="text-[9px] font-bold text-slate-600 uppercase">Brand Name</label>
                        <input 
                          type="text" 
                          value={entry.name}
                          onChange={(e) => updateBrandEntry(entry.id, "name", e.target.value)}
                          placeholder={entry.id === 'target' ? "e.g. Lumina" : "Competitor Name"}
                          className="w-full px-4 py-2 bg-slate-950/50 text-white border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-700 text-sm"
                          disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                        />
                      </div>
                      <div className="lg:col-span-5 space-y-1">
                        <label className="text-[9px] font-bold text-slate-600 uppercase">Domain</label>
                        <input 
                          type="text" 
                          value={entry.domain}
                          onChange={(e) => updateBrandEntry(entry.id, "domain", e.target.value)}
                          placeholder={entry.id === 'target' ? "e.g. lumina.com" : "domain.com"}
                          className="w-full px-4 py-2 bg-slate-950/50 text-white border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-700 text-sm"
                          disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                        />
                      </div>
                      <div className="lg:col-span-2 flex gap-2">
                        {entry.id !== 'target' ? (
                          <button
                            onClick={() => removeCompetitorRow(entry.id)}
                            className="flex-1 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-bold uppercase rounded-xl border border-red-500/20 transition-all h-[38px] flex items-center justify-center"
                            disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                          >
                            Remove
                          </button>
                        ) : (
                          <button
                            onClick={handleDiscover}
                            disabled={!targetBrand || isDiscovering || analyses.some(a => a.status === "analyzing")}
                            className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase rounded-xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors h-[38px]"
                          >
                            {isDiscovering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                            {isDiscovering ? "Wait..." : "Step 1: Generate Queries"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Non-Brand Query Filter Checkbox */}
                <div className="flex items-center gap-2.5 px-1 pt-3 border-t border-slate-800/40">
                  <input
                    type="checkbox"
                    id="exclude-brand-terms"
                    checked={excludeBrandTerms}
                    onChange={(e) => setExcludeBrandTerms(e.target.checked)}
                    disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                    className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                  />
                  <label 
                    htmlFor="exclude-brand-terms"
                    className="text-[11px] font-bold text-slate-400 hover:text-slate-300 transition-all cursor-pointer uppercase tracking-wider select-none leading-none"
                  >
                    🛡️ Exclude brand's owned brand terms (non-brand queries only)
                  </label>
                </div>
              </div>

              {/* Row 1: Default Brand Parameters (Collapsible) */}
              <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden transition-all duration-300">
                <button
                  type="button"
                  onClick={() => setIsDefaultParamsExpanded(!isDefaultParamsExpanded)}
                  className="w-full px-6 py-5 flex justify-between items-center bg-slate-800/10 hover:bg-slate-800/20 transition-all text-left focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
                      <Settings2 className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Default Brand Parameters</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Define fallback query intents, target countries, and default languages.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {isDefaultParamsExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  </div>
                </button>

                {isDefaultParamsExpanded && (
                  <div className="p-6 border-t border-slate-800/80 bg-slate-950/20 space-y-4 animate-in fade-in duration-200">
                    <p className="text-[10px] text-slate-350 font-medium leading-relaxed pb-3 border-b border-slate-800/40">
                      💡 These search parameters are used when <strong>no active custom topics</strong> are defined below (generates brand-focused search queries).
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 pb-0.5">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Query Intent (Multi-Select)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { id: "all", label: "All" },
                            { id: "discovery", label: "Discovery" },
                            { id: "best", label: "Best" },
                            { id: "compare", label: "Compare" },
                            { id: "how to", label: "How To" },
                            { id: "review", label: "Review" },
                          ].map((item) => {
                            const isSelected = setupIntentFocus.includes(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                                onClick={() => {
                                  if (item.id === "all") {
                                    setSetupIntentFocus(["all"]);
                                  } else {
                                    let updated = setupIntentFocus.filter(id => id !== "all");
                                    if (updated.includes(item.id)) {
                                      updated = updated.filter(id => id !== item.id);
                                    } else {
                                      updated.push(item.id);
                                    }
                                    if (updated.length === 0) {
                                      updated = ["all"];
                                    }
                                    setSetupIntentFocus(updated);
                                  }
                                }}
                                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase border transition-all cursor-pointer ${
                                  isSelected
                                    ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10"
                                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-705"
                                }`}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-emerald-400" /> Target Country
                        </label>
                        <select
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          className="w-full px-4 py-2 bg-slate-950 text-white border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer text-xs"
                          disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                        >
                          <option value="HK">Hong Kong</option>
                          <option value="US">United States</option>
                          <option value="UK">United Kingdom</option>
                          <option value="SG">Singapore</option>
                          <option value="AU">Australia</option>
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-amber-400" /> Language
                        </label>
                        <select
                          value={language}
                          onChange={(e) => setLanguage(e.target.value)}
                          className="w-full px-4 py-2 bg-slate-950 text-white border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all appearance-none cursor-pointer text-xs"
                          disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                        >
                          <option value="en">English</option>
                          <option value="zh-HK">繁體中文 (香港)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Row 2: Target Topics or Niches (Collapsible) */}
              <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden transition-all duration-350">
                <button
                  type="button"
                  onClick={() => setIsTopicsExpanded(!isTopicsExpanded)}
                  className="w-full px-6 py-5 flex justify-between items-center bg-slate-800/10 hover:bg-slate-800/25 transition-colors text-left focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
                      <Layers className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Target Topics or Niches (Optional)</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Define distinct keyword themes with individual geolocations, languages, and intent filters.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] bg-indigo-500/10 text-indigo-300 px-2.5 py-1 rounded-xl font-bold uppercase tracking-wider border border-indigo-500/20">
                      {topics.filter(t => t.text.trim() !== "").length} Active Topics
                    </span>
                    {isTopicsExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  </div>
                </button>

                {isTopicsExpanded && (
                  <div className="p-6 border-t border-slate-800/80 bg-slate-950/20 space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-800/60">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Configure Topic Rows</span>
                      <button
                        type="button"
                        onClick={() => setTopics(prev => [...prev, { text: "", intent: ["all"], country: "HK", language: "zh-HK" }])}
                        className="text-[10px] font-bold text-indigo-400 uppercase flex items-center gap-1 hover:text-indigo-300 transition-colors bg-indigo-500/10 px-3 py-1.5 rounded-xl border border-indigo-500/20"
                        disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                      >
                        <Plus className="w-3.5 h-3.5" /> Add New Topic
                      </button>
                    </div>

                    <div className="space-y-4 max-h-[350px] overflow-y-auto pr-1">
                      {topics.map((t, idx) => (
                        <div key={idx} className="p-4 bg-slate-950/60 rounded-2xl border border-slate-800/85 space-y-3">
                          <div className="flex gap-3 items-center">
                            <span className="text-[10px] font-bold text-slate-300 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg select-none">
                              #{idx + 1}
                            </span>
                            <div className="flex-1">
                              <input 
                                type="text" 
                                value={t.text}
                                onChange={(e) => {
                                  const newTopics = [...topics];
                                  newTopics[idx] = { ...newTopics[idx], text: e.target.value };
                                  setTopics(newTopics);
                                }}
                                placeholder={idx === 0 ? "e.g. best running shoes 2026" : "Add another topic..."}
                                className="w-full px-4 py-2 bg-slate-950 text-white border border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-slate-700 text-xs font-semibold"
                                disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                              />
                            </div>
                            {topics.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setTopics(prev => prev.filter((_, i) => i !== idx))}
                                className="p-2 bg-red-500/10 hover:bg-red-500/25 text-red-400 rounded-xl border border-red-500/20 transition-all"
                                disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          <div className="space-y-3">
                            <div className="space-y-1.5">
                              <label className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1 leading-none">
                                <Sparkles className="w-2.5 h-2.5 text-indigo-400" /> Query Intent Focus (Multi-Select)
                              </label>
                              <div className="flex flex-wrap gap-1">
                                {[
                                  { id: "all", label: "All" },
                                  { id: "discovery", label: "Discovery" },
                                  { id: "best", label: "Best" },
                                  { id: "compare", label: "Compare" },
                                  { id: "how to", label: "How To" },
                                  { id: "review", label: "Review" },
                                ].map((item) => {
                                  const isSelected = t.intent.includes(item.id);
                                  return (
                                    <button
                                      key={item.id}
                                      type="button"
                                      disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                                      onClick={() => {
                                        const newTopics = [...topics];
                                        let current = [...t.intent];
                                        if (item.id === "all") {
                                          current = ["all"];
                                        } else {
                                          current = current.filter(id => id !== "all");
                                          if (current.includes(item.id)) {
                                            current = current.filter(id => id !== item.id);
                                          } else {
                                            current.push(item.id);
                                          }
                                          if (current.length === 0) {
                                            current = ["all"];
                                          }
                                        }
                                        newTopics[idx] = { ...newTopics[idx], intent: current };
                                        setTopics(newTopics);
                                      }}
                                      className={`px-2.5 py-1 rounded-lg text-[9px] font-bold uppercase border transition-all cursor-pointer ${
                                        isSelected
                                          ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10"
                                          : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-705"
                                      }`}
                                    >
                                      {item.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">

                            <div className="space-y-1.5">
                              <label className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1 leading-none">
                                <Globe className="w-2.5 h-2.5 text-emerald-400" /> Target Location
                              </label>
                              <select
                                value={t.country}
                                onChange={(e) => {
                                  const newTopics = [...topics];
                                  newTopics[idx] = { ...newTopics[idx], country: e.target.value };
                                  setTopics(newTopics);
                                }}
                                className="w-full px-3 py-1.5 bg-slate-900 text-white border border-slate-800 rounded-lg text-[10px] focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                                disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                              >
                                <option value="HK">Hong Kong</option>
                                <option value="US">United States</option>
                                <option value="UK">United Kingdom</option>
                                <option value="SG">Singapore</option>
                                <option value="AU">Australia</option>
                              </select>
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1 leading-none">
                                <BookOpen className="w-2.5 h-2.5 text-amber-400" /> Language
                              </label>
                              <select
                                value={t.language}
                                onChange={(e) => {
                                  const newTopics = [...topics];
                                  newTopics[idx] = { ...newTopics[idx], language: e.target.value };
                                  setTopics(newTopics);
                                }}
                                className="w-full px-3 py-1.5 bg-slate-900 text-white border border-slate-800 rounded-lg text-[10px] focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                                disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                              >
                                <option value="en">English</option>
                                <option value="zh-HK">繁體中文</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>
                      ))}
                    </div>

                    {/* Quick Add Topic Input */}
                    <div className="p-4 bg-slate-950/40 rounded-2xl border border-slate-800/60 space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                          <Plus className="w-3.5 h-3.5 text-indigo-400" /> Quick Add Topic to Queue
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={quickTopicText}
                          onChange={(e) => setQuickTopicText(e.target.value)}
                          placeholder="Enter a new topic and click Add (e.g., kfc coupons, running shoes)..."
                          className="flex-1 px-4 py-2 bg-slate-950 text-white border border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-700 text-xs font-semibold placeholder:font-normal"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (quickTopicText.trim()) {
                                setTopics(prev => {
                                  if (prev.length === 1 && !prev[0].text) {
                                    return [{ text: quickTopicText.trim(), intent: ["all"], country: country || "HK", language: language || "zh-HK" }];
                                  }
                                  return [...prev, { text: quickTopicText.trim(), intent: ["all"], country: country || "HK", language: language || "zh-HK" }];
                                });
                                setQuickTopicText("");
                              }
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (quickTopicText.trim()) {
                              setTopics(prev => {
                                if (prev.length === 1 && !prev[0].text) {
                                  return [{ text: quickTopicText.trim(), intent: ["all"], country: country || "HK", language: language || "zh-HK" }];
                                }
                                return [...prev, { text: quickTopicText.trim(), intent: ["all"], country: country || "HK", language: language || "zh-HK" }];
                              });
                              setQuickTopicText("");
                            }
                          }}
                          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase rounded-xl transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                      <button
                        type="button"
                        onClick={handleDiscover}
                        disabled={!targetBrand || isDiscovering || analyses.some(a => a.status === "analyzing")}
                        className="flex-1 px-5 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase rounded-2xl shadow-lg shadow-indigo-500/10 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        {isDiscovering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                        {isDiscovering ? "Running Discovery..." : "Generate Queries (Run Active Topics)"}
                      </button>
                    </div>

                    <div className="text-[10px] text-slate-300 leading-relaxed font-medium bg-indigo-500/5 p-3 rounded-xl border border-indigo-500/10">
                      💡 <strong>Remark:</strong> Customize the search configurations (intent, country, language) individually for each topic row above. Leave topics empty to focus results purely on target brand.
                    </div>
                  </div>
                )}
              </div>

              {/* Row 3: Custom Instructions (Collapsible) */}
              <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden transition-all duration-350">
                <button
                  type="button"
                  onClick={() => setIsInstructionsExpanded(!isInstructionsExpanded)}
                  className="w-full px-6 py-5 flex justify-between items-center bg-slate-800/10 hover:bg-slate-800/25 transition-colors text-left focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
                      <Settings2 className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Custom Instructions (Optional)</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Focus the model on specific target audiences, luxury status, or custom criteria rules.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {instructions.trim() && (
                      <span className="text-[10px] bg-emerald-500/15 text-emerald-300 px-2.5 py-1 rounded-xl font-bold uppercase tracking-wider border border-emerald-500/20">
                        Active
                      </span>
                    )}
                    {isInstructionsExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  </div>
                </button>

                {isInstructionsExpanded && (
                  <div className="p-6 border-t border-slate-800/80 bg-slate-950/20 space-y-3">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Provide Instructions</label>
                    <textarea 
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="e.g. Focus on luxury search queries only, or prioritize eco-friendly and sustainability questions..."
                      rows={3}
                      className="w-full px-4 py-3 bg-slate-950 text-white border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600 resize-none text-xs"
                      disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                    />
                    <div className="text-[10px] text-slate-300 leading-normal font-medium bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/10">
                      💡 <strong>Remark:</strong> Kept as global rules. Custom guidelines are applied when drafting and selecting questions across all target matrices.
                    </div>
                  </div>
                )}
              </div>

              {/* Row 4: Custom Query (Collapsible) */}
              <div className="bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden transition-all duration-350">
                <button
                  type="button"
                  onClick={() => setIsCustomQueryExpanded(!isCustomQueryExpanded)}
                  className="w-full px-6 py-5 flex justify-between items-center bg-slate-800/10 hover:bg-slate-800/25 transition-colors text-left focus:outline-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
                      <Plus className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Add Custom Query Manually</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Bypass the AI discovery pipeline and append custom or specific questions to test directly.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {customQuery.trim() && (
                      <span className="text-[10px] bg-indigo-500/15 text-indigo-300 px-2.5 py-1 rounded-xl font-bold uppercase tracking-wider border border-indigo-500/20 animate-pulse">
                        Pending Import
                      </span>
                    )}
                    {isCustomQueryExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  </div>
                </button>

                {isCustomQueryExpanded && (
                  <div className="p-6 border-t border-slate-800/80 bg-slate-950/20 space-y-3.5">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <textarea 
                        rows={3}
                        value={customQuery}
                        onChange={(e) => setCustomQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault();
                            handleAddCustomQuery();
                          }
                        }}
                        placeholder="Type or paste questions here (separated by newlines, commas, or semicolons)...&#15;&#10;Ctrl + Enter to Add"
                        className="flex-1 px-4 py-3 bg-slate-950 text-white border border-slate-800 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-slate-600 text-xs font-semibold resize-y min-h-[75px]"
                        disabled={isDiscovering || analyses.some(a => a.status === "analyzing")}
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomQuery}
                        disabled={!customQuery.trim() || isDiscovering || analyses.some(a => a.status === "analyzing")}
                        className="px-5 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white text-xs font-bold uppercase rounded-xl border border-indigo-500/30 transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 self-end sm:self-stretch shrink-0"
                        title="Add Queries"
                      >
                        <Plus className="w-4 h-4" />
                        Add Queries
                      </button>
                    </div>
                    <div className="text-[10px] text-slate-300 font-medium bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                      🔍 <strong>Remark:</strong> Custom questions will bypass the AI discovery pipeline and add directly to the top of the pending query pool.
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Premium Loader for Query Discovery or Page/URL Scan */}
            {(isDiscovering || isDiscoveringLinks) && (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                {isDiscovering && (
                  <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-violet-500/5 to-indigo-500/5" />
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-indigo-500 to-transparent animate-[pulse_1.5s_infinite] shadow-[0_0_10px_#6366f1]" />
                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-6 justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                          <Loader2 className="w-6 h-6 animate-spin" />
                        </div>
                        <div className="text-left">
                          <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-indigo-400 animate-bounce" /> 
                            GEO Intent & Seed Query Expansion Engine Active
                          </h4>
                          <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
                            Creating targeted, generative-ready search prompts by cross-referencing brand parameters, competitors, and intent focus themes. This ensures maximum visibility inside Gemini-style AI search answer models.
                          </p>
                          <div className="flex flex-wrap gap-2 mt-3 select-none">
                            <span className="text-[9px] font-bold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20 uppercase tracking-wider animate-pulse">
                              Evaluating competitive landscape
                            </span>
                            <span className="text-[9px] font-bold text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20 uppercase tracking-wider">
                              Translating keyword intents
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 w-full md:w-56 shrink-0 bg-slate-950/40 p-3 rounded-2xl border border-slate-800/60">
                        <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                          <span>Progress Status</span>
                          <span className="text-indigo-400 font-bold font-mono">Running ({discoverProgress}%)</span>
                        </div>
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800 mt-1.5 relative">
                          <div 
                            style={{ width: `${discoverProgress}%` }}
                            className="bg-gradient-to-r from-indigo-500 via-violet-400 to-indigo-500 h-full rounded-full transition-all duration-300 ease-out animate-shimmer" 
                          />
                        </div>
                        <span className="text-[8px] text-slate-400 font-mono mt-2 self-end">Estimated wait: ~5-15s</span>
                      </div>
                    </div>
                  </div>
                )}

                {isDiscoveringLinks && (
                  <div className="bg-amber-950/20 border border-amber-500/20 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-500/5 via-orange-500/5 to-amber-500/5" />
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500 to-transparent animate-[pulse_2s_infinite] shadow-[0_0_10px_#f59e0b]" />
                    <div className="relative z-10 flex flex-col md:flex-row items-center gap-6 justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                          <Loader2 className="w-6 h-6 animate-spin" />
                        </div>
                        <div className="text-left">
                          <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                            <Globe className="w-4 h-4 text-amber-500 animate-spin" /> 
                            GEO Autonomous Sitemap & URL Scraper Active
                          </h4>
                          <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
                            Harvesting index pathways and metadata structures from <span className="text-amber-400 font-semibold">{scanUrl || "Target Domain"}</span> to populate sitemaps and support multi-page GEO validation.
                          </p>
                          <div className="flex flex-wrap gap-2 mt-3 select-none">
                            <span className="text-[9px] font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20 uppercase tracking-wider animate-pulse">
                              Scraping root anchor tags
                            </span>
                            <span className="text-[9px] font-bold text-yellow-300 bg-yellow-500/10 px-2 py-0.5 rounded-full border border-yellow-500/20 uppercase tracking-wider">
                              Mapping sitemap indexes
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 w-full md:w-56 shrink-0 bg-slate-950/40 p-3 rounded-2xl border border-slate-800/60">
                        <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                          <span>Parsing Site Map</span>
                          <span className="text-amber-400 font-bold font-mono">Scanning ({linksProgress}%)</span>
                        </div>
                        <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800 mt-1.5 relative">
                          <div 
                            style={{ width: `${linksProgress}%` }}
                            className="bg-gradient-to-r from-amber-500 via-orange-400 to-amber-500 h-full rounded-full transition-all duration-300 ease-out animate-shimmer" 
                          />
                        </div>
                        <span className="text-[8px] text-slate-400 font-mono mt-2 self-end">Processing landing pages</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {analyses.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col gap-4">
                {!targetBrand && (
                  <div className="flex items-center gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-300 text-xs font-semibold leading-relaxed">
                    <span className="text-sm">⚠️</span>
                    <p className="flex-1">
                      <strong>Target Brand Required:</strong> Please enter a brand name in the <strong>Brand Parameters</strong> section (at the top of the page) to enable the analysis runner for your queries.
                    </p>
                  </div>
                )}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Layers className="w-4 h-4 text-indigo-400" /> Pending Queries List
                    </h3>
                    
                    <div className="flex items-center gap-1.5 border border-slate-800/70 px-3 py-1 bg-slate-950/40 rounded-xl">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Filter Intent:</label>
                      <select 
                        value={pendingIntentFilter}
                        onChange={(e) => setPendingIntentFilter(e.target.value)}
                        className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider bg-transparent cursor-pointer focus:outline-none"
                      >
                        <option value="all" className="bg-slate-900 text-slate-300">All ({analyses.length})</option>
                        {pendingUniqueIntents.map(intent => {
                          const count = analyses.filter(a => a.intent === intent).length;
                          return (
                            <option key={intent} value={intent} className="bg-slate-900 text-slate-300">
                              {intent} ({count})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (isConfirmingClear) {
                          setAnalyses([]);
                          setIsConfirmingClear(false);
                        } else {
                          setIsConfirmingClear(true);
                          setTimeout(() => {
                            setIsConfirmingClear(false);
                          }, 4000);
                        }
                      }}
                      className={`px-3 py-1.5 transition-all duration-300 border text-[10px] font-bold uppercase tracking-wider rounded-xl cursor-pointer flex items-center gap-1.5 shrink-0 ${
                        isConfirmingClear 
                          ? 'bg-red-600 border-red-500 text-white animate-pulse shadow-lg shadow-red-600/20' 
                          : 'bg-red-500/10 hover:bg-red-500/20 border-red-500/20 text-red-400'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {isConfirmingClear ? "Click to Confirm Clear" : "Clear All"}
                    </button>
                  </div>

                  <button
                    onClick={() => startAnalysis(targetBrand)}
                    disabled={!targetBrand || analyses.filter(a => a.selected && a.status === "pending").length === 0 || isDiscovering || analyses.some(a => a.status === "analyzing")}
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase rounded-xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-colors flex items-center gap-2 h-[40px] w-full md:w-auto justify-center"
                  >
                    {analyses.some(a => a.status === "analyzing") ? <Loader2 className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
                    Analyze {analyses.filter(a => a.selected && (a.status === "pending" || a.status === "error")).length} Selected & Switch to Results
                  </button>
                </div>

                <div className="max-h-[1000px] overflow-y-auto border border-slate-800 rounded-2xl bg-slate-950/30">
                   <table className="w-full text-left">
                     <thead>
                       <tr className="text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-800">
                         <th className="px-4 py-3 w-10">
                           <input 
                             type="checkbox"
                             checked={filteredPendingAnalyses.length > 0 && filteredPendingAnalyses.every(a => a.selected)}
                             onChange={(e) => {
                               const checked = e.target.checked;
                               setAnalyses(prev => prev.map(a => {
                                 const matchesFilter = pendingIntentFilter === "all" || a.intent === pendingIntentFilter;
                                 return matchesFilter ? { ...a, selected: checked } : a;
                               }));
                             }}
                             className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-indigo-600"
                           />
                         </th>
                         <th className="px-6 py-3 font-semibold">Discovery Query</th>
                          <th className="px-6 py-3 font-semibold w-24 text-center">Actions</th>
                          <th className="px-6 py-3 font-semibold w-32">Intent</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-800/50">
                       {filteredPendingAnalyses.map((item) => {
                         const originalIndex = analyses.indexOf(item);
                         return (
                           <tr key={originalIndex} className={`hover:bg-slate-800/30 transition-colors ${item.selected ? 'bg-indigo-500/5' : ''}`}>
                             <td className="px-4 py-3">
                               <input 
                                 type="checkbox"
                                 checked={item.selected}
                                 onChange={() => toggleSelect(originalIndex)}
                                 className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-indigo-600"
                               />
                             </td>
                             <td className="px-6 py-3 text-xs text-white">{item.question}</td>
                              <td className="px-6 py-3 text-center">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteQuery(originalIndex);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors inline-flex items-center justify-center cursor-pointer"
                                  title="Delete query from setup list"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                             <td className="px-6 py-3">
                                <span className={`text-[9px] px-1.5 py-0.5 border rounded uppercase font-semibold text-slate-500 border-slate-700`}>
                                  {item.intent}
                                </span>
                             </td>
                           </tr>
                         );
                       })}
                     </tbody>
                   </table>
                </div>
              </div>
            )}
          </div>
        ) : activeTab === "domain-scan" ? (
          <div className="flex-1 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {isScanningGeo ? (
              <div id="domain-scan-enhanced-loader" className="bg-slate-900 border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-2xl flex flex-col items-center justify-center min-h-[420px] animate-in fade-in zoom-in-95 duration-300">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-purple-500/5 to-pink-500/5 animate-pulse" />
                <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full">
                  {/* Glowing Radar Animation */}
                  <div className="relative mb-6">
                    <div className="absolute inset-0 rounded-full bg-indigo-500/15 filter blur-xl animate-pulse" />
                    <div className="w-24 h-24 rounded-full border-2 border-indigo-500/30 flex items-center justify-center relative animate-radar">
                      <div className="w-16 h-16 rounded-full border border-indigo-500/50 flex items-center justify-center">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 animate-[spin_3s_linear_infinite]" />
                      </div>
                      <Globe className="w-8 h-8 text-indigo-400 absolute animate-[bounce_2s_infinite]" />
                    </div>
                  </div>

                  <h3 className="text-sm font-black text-white uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" /> Deep SEO & GEO Readiness Crawl Active
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md leading-relaxed mb-6">
                    Analyzing pages on <span className="text-indigo-400 font-bold">{scanUrl || "Target Domain"}</span>. Extracting header depth, content semantic richness, mobile visibility index, and entity relevance structure.
                  </p>

                  <div className="w-full bg-slate-950/80 p-5 rounded-2xl border border-slate-800/80 mb-6">
                    <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">
                      <span>Analyzing Corpus Pages</span>
                      <span className="text-indigo-400">Processing ({geoScanProgress}%)</span>
                    </div>
                    <div className="w-full bg-slate-1000 h-2.5 rounded-full overflow-hidden border border-slate-800 relative bg-slate-950">
                      <div 
                        style={{ width: `${geoScanProgress}%` }}
                        className="bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500 h-full rounded-full transition-all duration-300 ease-out animate-shimmer" 
                      />
                    </div>
                    
                    {/* Progress indicators step status text */}
                    <div className="grid grid-cols-2 gap-3 mt-4 text-[9px] font-extrabold uppercase tracking-widest text-left font-mono">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${geoScanProgress >= 15 ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]' : 'bg-slate-705 animate-ping'}`} />
                        <span className={geoScanProgress >= 15 ? 'text-slate-300' : 'text-slate-500'}>Initialize Crawl</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${geoScanProgress >= 40 ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]' : geoScanProgress >= 15 ? 'bg-indigo-400 animate-ping' : 'bg-slate-705'}`} />
                        <span className={geoScanProgress >= 40 ? 'text-slate-300' : 'text-slate-500'}>Fetch HTML Headings</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${geoScanProgress >= 70 ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]' : geoScanProgress >= 40 ? 'bg-indigo-400 animate-ping' : 'bg-slate-705'}`} />
                        <span className={geoScanProgress >= 70 ? 'text-slate-300' : 'text-slate-500'}>Linguistic Score Indexing</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${geoScanProgress >= 90 ? 'bg-emerald-400 shadow-[0_0_6px_#10b981]' : geoScanProgress >= 70 ? 'bg-indigo-400 animate-ping' : 'bg-slate-705'}`} />
                        <span className={geoScanProgress >= 90 ? 'text-slate-300' : 'text-slate-500'}>Compile GEO Guidelines</span>
                      </div>
                    </div>
                  </div>
                  
                  <span className="text-[10px] text-slate-500 font-bold font-mono uppercase tracking-wider animate-pulse h-4 mt-2">
                    {geoScanProgress < 20 ? "Establishing SSL handshake and parsing sitemap structures..." : 
                     geoScanProgress < 50 ? "Crawled response received. Analyzing paragraph weights..." :
                     geoScanProgress < 85 ? "Synthesizing readability clusters and scanning semantic schemas..." :
                     "Running multi-page validation algorithm against Gemini response structures..."}
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
                    <Globe className="w-5 h-5 text-indigo-400" /> Domain Readiness Scan
                  </h3>

              {/* Segmented Control for Mode Switcher */}
              {!geoScanResult && (
                <div className="flex bg-slate-950/40 p-1 rounded-2xl border border-slate-800/85 mb-6 max-w-md">
                  <button
                    type="button"
                    onClick={() => {
                      setScanMethod("crawl");
                      setGeoScanError("");
                    }}
                    className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 ${
                      scanMethod === "crawl"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Search className="w-3.5 h-3.5" /> Auto-Crawl Domain
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScanMethod("manual");
                      setGeoScanError("");
                    }}
                    className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 ${
                      scanMethod === "manual"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/10"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" /> Manual Paste (Max 50)
                  </button>
                </div>
              )}

              {!geoScanResult && scanMethod === "crawl" ? (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                    <div className="flex-1 w-full">
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Domain to Scan <span className="text-red-400">*</span></label>
                          <input 
                            type="text" 
                            value={scanUrl}
                            onChange={(e) => setScanUrl(e.target.value)}
                            placeholder="e.g. example.com"
                            className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 focus:bg-slate-900"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Brand <span className="text-slate-600 italic normal-case">(optional)</span></label>
                          <input 
                            type="text" 
                            value={scanBrand}
                            onChange={(e) => setScanBrand(e.target.value)}
                            placeholder="e.g. Example Co"
                            className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 focus:bg-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={handleFindLinks}
                      disabled={!scanUrl || isDiscoveringLinks}
                      className="px-6 py-2.5 h-[42px] bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase rounded-xl border border-slate-700 transition-colors flex items-center gap-2 mb-0.5 whitespace-nowrap"
                    >
                      {isDiscoveringLinks ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                      {isDiscoveringLinks ? "Finding..." : "Find Pages"}
                    </button>
                  </div>

                  {/* Option to combine manual input URLs */}
                  <div className="bg-slate-950/20 border border-slate-800/60 rounded-2xl p-4 mt-2">
                    <div 
                      onClick={() => setShowCombineManual(!showCombineManual)}
                      className="flex justify-between items-center gap-2 cursor-pointer select-none group"
                    >
                      <div className="min-w-0 flex-1">
                        <h4 className="text-[10px] font-bold text-white uppercase tracking-wider flex items-center gap-1.5 group-hover:text-indigo-400 transition-colors">
                          <Plus className="w-3.5 h-3.5 text-indigo-400 shrink-0" /> Combine with Specific Manual URLs
                        </h4>
                        <p className="text-[10px] text-slate-500 truncate">Add extra pages to merge with auto-discovered links (one URL per line, max 50).</p>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        {manualUrlsNormalized.length > 0 && (
                          <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/5 px-2.5 py-1 rounded-lg border border-indigo-500/10">
                            {manualUrlsNormalized.length} entered
                          </span>
                        )}
                        <span className="text-[10px] font-semibold text-slate-400 hover:text-white bg-slate-900 px-2 py-0.5 rounded border border-slate-800 flex items-center gap-1 transition-colors">
                          {showCombineManual ? "Collapse" : "Expand"}
                          {showCombineManual ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                        </span>
                      </div>
                    </div>

                    {showCombineManual && (
                      <div className="flex flex-col sm:flex-row gap-3 mt-4 animate-in slide-in-from-top-2 duration-200">
                        <textarea
                          value={manualLinkInput}
                          onChange={(e) => setManualLinkInput(e.target.value)}
                          placeholder="e.g.&#10;https://www.disneyplus.com/en-hk/brand/deals&#10;https://www.disneyplus.com/en-hk/help"
                          className="flex-1 min-h-[50px] max-h-[100px] h-[60px] bg-slate-950/40 border border-slate-800/85 rounded-xl p-2.5 text-[11px] text-slate-300 placeholder:text-slate-700 focus:outline-none focus:border-indigo-500/50 transition-colors font-mono resize-y"
                        />
                        <button
                          type="button"
                          onClick={handleMergeManualLinks}
                          disabled={manualUrlsNormalized.length === 0 || manualUrlsNormalized.length > 50}
                          className="px-5 py-2 hover:brightness-110 disabled:opacity-40 text-xs font-bold uppercase tracking-wider bg-indigo-600 text-white rounded-xl shadow-md transition-all self-end h-[42px] shrink-0"
                        >
                          Merge & Select Links
                        </button>
                      </div>
                    )}
                  </div>

                  {discoveredLinks.length > 0 && (
                    <div className="mt-8 border-t border-slate-800 pt-6 animate-in slide-in-from-top-4 duration-300">
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Select Pages to Include in Scan ({selectedLinks.length}/{discoveredLinks.length})</h4>
                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => setSelectedLinks(discoveredLinks)}
                            className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider hover:text-indigo-300 transition-colors"
                          >
                            Select All
                          </button>
                          <button 
                            onClick={() => setSelectedLinks(discoveredLinks.slice(0, 20))}
                            className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider hover:text-indigo-300 transition-colors"
                          >
                            Select Top 20
                          </button>
                          <button 
                            onClick={() => setSelectedLinks([])}
                            className="text-[9px] font-bold text-slate-500 uppercase tracking-wider hover:text-slate-400 transition-colors"
                          >
                             Deselect All
                          </button>
                          <p className="text-[9px] text-slate-600 italic">Max 20 for deep analysis</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[200px] overflow-y-auto mb-6 pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                        {discoveredLinks.map((link) => {
                          const isSelected = selectedLinks.includes(link);
                          const isManual = manuallyAddedUrls.includes(link);
                          return (
                            <div 
                              key={link}
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedLinks(prev => prev.filter(l => l !== link));
                                } else {
                                  if (selectedLinks.length < 20) {
                                    setSelectedLinks(prev => [...prev, link]);
                                  }
                                }
                              }}
                              className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2.5 ${isSelected ? 'bg-indigo-600/10 border-indigo-500/50' : 'bg-slate-950/30 border-slate-800 hover:bg-slate-900'}`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-colors shrink-0 ${isSelected ? 'bg-indigo-500 border-indigo-400' : 'border-slate-700'}`}>
                                  {isSelected && <CheckCircle2 className="w-3 h-3 text-white" />}
                                </div>
                                <span className={`text-[10px] truncate ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>{link}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <a
                                  href={link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 rounded-lg text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors cursor-pointer"
                                  title="Open in a new tab"
                                >
                                  <span>Visit</span>
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                                <span className={`text-[8px] tracking-wide uppercase font-black px-1.5 py-0.5 rounded select-none ${isManual ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'}`}>
                                  {isManual ? "Pasted" : "Crawled"}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex justify-end">
                        <button
                          onClick={() => handleDomainScan()}
                          disabled={selectedLinks.length === 0 || isScanningGeo}
                          className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase rounded-xl shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-colors flex items-center gap-2"
                        >
                          {isScanningGeo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                          {isScanningGeo ? "Scanning Website..." : `Scan ${selectedLinks.length} Selected Pages`}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : !geoScanResult ? (
                // Manual input panel before scan result
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5 col-span-1">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Brand Name <span className="text-slate-600 italic normal-case">(optional)</span></label>
                      <input 
                        type="text" 
                        value={scanBrand}
                        onChange={(e) => setScanBrand(e.target.value)}
                        placeholder="e.g. Disney+"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-semibold text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 focus:bg-slate-900 transition-colors"
                      />
                    </div>
                    <div className="col-span-1 flex flex-col justify-end">
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Directly insert custom target links (up to 50 URLs). This bypasses automatic sitemap/crawler extraction and works perfectly even when firewalls block automated scrapers.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Paste Target Links (One URL per line, max 50)</label>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-lg ${
                        manualUrlsNormalized.length > 50 
                          ? "bg-red-500/15 text-red-400 border border-red-500/30" 
                          : manualUrlsNormalized.length > 0 
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          : "bg-slate-800 text-slate-500 border border-slate-700"
                      }`}>
                        {manualUrlsNormalized.length} / 50 URLs
                      </span>
                    </div>

                    <textarea
                      value={manualLinkInput}
                      onChange={(e) => setManualLinkInput(e.target.value)}
                      placeholder="https://www.disneyplus.com/&#10;https://www.disneyplus.com/brand/info&#10;https://www.disneyplus.com/zh-hk/home"
                      className="w-full h-40 bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-slate-300 placeholder:text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono transition-all resize-none"
                    />

                    {manualUrlsNormalized.length > 50 && (
                      <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] rounded-xl px-4 py-2 flex items-center gap-2 font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>Maximum limit exceeded: Please remove {manualUrlsNormalized.length - 50} target link(s) to proceed below the 50 limit.</span>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-2 border-t border-slate-800/60">
                    <button
                      onClick={() => handleDomainScan(manualUrlsNormalized.slice(0, 50))}
                      disabled={manualUrlsNormalized.length === 0 || manualUrlsNormalized.length > 50 || isScanningGeo}
                      className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold uppercase rounded-xl shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2"
                    >
                      {isScanningGeo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                      {isScanningGeo ? "Scanning Website..." : `Scan ${manualUrlsNormalized.length} Pasted Pages`}
                    </button>
                  </div>
                </div>
              ) : null}

              {geoScanError && (
                 <div className="mt-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl p-4 text-sm flex items-center gap-2">
                   <AlertCircle className="w-4 h-4" /> {geoScanError}
                 </div>
              )}
            </div>

            {geoScanResult && (
              <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-top-4 duration-500">
                 {/* Actions Toolbar */}
                 <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                       <div className="flex items-center gap-6">
                         <button 
                            onClick={() => setShowGeoRefs(!showGeoRefs)}
                            className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-white transition-colors flex items-center gap-2"
                         >
                           <Eye className="w-3.5 h-3.5" /> {showGeoRefs ? "Hide References" : "View References"}
                         </button>
                         <button 
                            onClick={() => setShowManualLinks(!showManualLinks)}
                            className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors flex items-center gap-2 ${showManualLinks ? 'text-indigo-400' : 'text-slate-400 hover:text-white'}`}
                         >
                           <Link2 className="w-3.5 h-3.5" /> {showManualLinks ? "Close Manual Import" : "Manual Import"}
                         </button>
                       </div>
                       <div className="flex items-center gap-3">
                          <button 
                            type="button"
                            onClick={handleExportDomainScanPdf}
                            className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold uppercase rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center gap-1.5 cursor-pointer animate-in fade-in"
                          >
                            <Printer className="w-3.5 h-3.5" /> Export PDF Report
                          </button>
                         <button 
                           onClick={() => handleDomainScan()}
                           disabled={isScanningGeo}
                           className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold uppercase rounded-xl border border-slate-700 transition-all flex items-center gap-2"
                         >
                           {isScanningGeo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <TrendingUp className="w-3.5 h-3.5" />}
                           Rerun Scan
                         </button>
                         <button 
                           onClick={() => { 
                              setGeoScanResult(null); 
                              setDiscoveredLinks([]); 
                              setSelectedLinks([]); 
                              setGeoScanError(""); 
                              setScanUrl(""); 
                              setScanBrand(""); 
                              setManuallyAddedUrls([]); 
                              setExpandedSeoUrls([]); 
                              setShowAllSeoPages(false); 
                              setIsChatOpen(false);
                              setChatMessages([
                                {
                                  role: "assistant",
                                  content: "Hello! I am GEO-Bot, your virtual SEO & GEO visibility optimization specialist. I am armed with your Domain Scan results in real-time. Ask me anything, like:\n\n- *\"How do I fix our H1 headers?\"*\n- *\"Can you summarize my key metrics?\"*\n- *\"Why is our sitemap validation important?\"*"
                                }
                              ]);
                            }}
                           className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase rounded-xl shadow-lg shadow-indigo-500/20 transition-all"
                         >
                           Start New Scan
                         </button>
                       </div>
                     </div>

                     {showManualLinks && (
                      <div className="mt-4 p-5 bg-slate-950/50 border border-slate-800/50 rounded-2xl animate-in zoom-in-95 duration-200">
                         <div className="flex justify-between items-center mb-3">
                            <div>
                               <h5 className="text-[11px] font-bold text-white uppercase tracking-wider mb-1">Manual Link Import</h5>
                               <p className="text-[10px] text-slate-500">Paste specific URLs to focus scanning. One URL per line. Maximum 50 links.</p>
                            </div>
                            <div className="flex items-center gap-3">
                               <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${
                                 manualUrlsNormalized.length > 50 
                                   ? "bg-red-500/15 text-red-400 border border-red-500/30" 
                                   : manualUrlsNormalized.length > 0
                                   ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                   : "bg-slate-800 text-slate-500 border border-slate-700"
                               }`}>
                                 {manualUrlsNormalized.length} / 50 URLs
                               </span>
                               <button 
                                  onClick={() => {
                                     if (manualUrlsNormalized.length > 0 && manualUrlsNormalized.length <= 50) {
                                        handleDomainScan(manualUrlsNormalized);
                                        setShowManualLinks(false);
                                     }
                                  }}
                                  disabled={manualUrlsNormalized.length === 0 || manualUrlsNormalized.length > 50 || isScanningGeo}
                                  className="px-4 py-2 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-[10px] font-bold transition-colors"
                               >
                                  Start Scan with these Links
                               </button>
                            </div>
                         </div>
                         <textarea 
                            value={manualLinkInput}
                            onChange={(e) => setManualLinkInput(e.target.value)}
                            placeholder="https://example.com/important-page"
                            className="w-full h-32 bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs text-slate-300 focus:outline-none focus:border-indigo-500/50 transition-colors font-mono"
                         ></textarea>

                         {manualUrlsNormalized.length > 50 && (
                           <div className="mt-2 text-red-400 text-[10px] flex items-center gap-2 font-medium bg-red-500/5 border border-red-500/10 p-2 rounded-lg">
                             <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                             <span>Cannot scan more than 50 links. Please remove {manualUrlsNormalized.length - 50} link(s) before launching.</span>
                           </div>
                         )}
                      </div>
                     )}
                 </div>

                {showGeoRefs && (
                  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 animate-in slide-in-from-top-2 duration-300">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3">URLs Analyzed in this Scan</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                       {geoScanResult.scannedUrls?.map((url, idx) => (
                         <div key={idx} className="flex items-center gap-2 p-2 bg-slate-950/30 border border-slate-800/50 rounded-lg">
                           <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                           <span className="text-[10px] text-slate-400 truncate">{url}</span>
                         </div>
                       ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   {/* Overall Score */}
                   <div className="col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-center min-h-[260px] relative text-center">
                     <div className="mb-4">
                       <span className="text-[8px] font-black tracking-widest text-indigo-400 uppercase bg-indigo-500/10 border border-indigo-500/15 px-2.5 py-0.5 rounded-md inline-block">Combined Index</span>
                       <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1.5">SEO & GEO Readiness</h4>
                     </div>

                    <div className="w-32 h-32 relative flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle className="text-slate-800 stroke-current" strokeWidth="12" cx="64" cy="64" r="54" fill="none" />
                        <circle 
                           className={`stroke-current ${geoScanResult.overallScore >= 80 ? 'text-emerald-500' : geoScanResult.overallScore >= 60 ? 'text-amber-500' : 'text-red-500'} transition-all duration-1000 ease-out`}
                           strokeWidth="12" 
                           strokeLinecap="round" 
                           cx="64" cy="64" r="54" 
                           fill="none" 
                           strokeDasharray={`${2 * Math.PI * 54}`} 
                           strokeDashoffset={`${2 * Math.PI * 54 * (1 - geoScanResult.overallScore / 100)}`} 
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-4xl font-black text-white">{geoScanResult.overallScore}</span>
                        <span className="text-[9px] uppercase font-extrabold text-indigo-400 tracking-wider">SEO & GEO</span>
                        <span className="text-[8px] uppercase font-bold text-slate-500">Combined</span>
                      </div>
                    </div>
                    <p className="mt-6 text-xs text-center text-slate-400 max-w-[200px]">
                      {geoScanResult.overallScore >= 80 ? "Your site is well-optimized for search engines and AI engines." : "Your site needs improvements for better SEO & AI visibilities."}
                    </p>
                 </div>

                 {/* Metrics */}
                 <div className="col-span-1 md:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col gap-4">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Key SEO/GEO Metrics</h4>
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(geoScanResult.metrics || []).map(m => (
                        <div key={m.name} className="bg-slate-950/50 border border-slate-800/50 rounded-2xl p-4 flex flex-col justify-between">
                           <div>
                             <div className="flex justify-between items-center mb-2">
                               <span className="text-xs font-bold text-white">{m.name}</span>
                               <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${m.score >= 80 ? 'bg-emerald-500/20 text-emerald-400' : m.score >= 60 ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'}`}>
                                 {m.score}/100
                               </span>
                             </div>
                             <p className="text-[10px] text-slate-400 leading-relaxed mb-3">{m.comment}</p>
                           </div>
                           <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                             <div className={`h-full ${m.score >= 80 ? 'bg-emerald-500' : m.score >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${m.score}%` }}></div>
                           </div>
                        </div>
                      ))}
                    </div>
                 </div>

                 {/* Technical Audit */}
                 <div className="col-span-1 md:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6">Technical GEO Audit Detail</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[
                        { 
                          label: "Robots.txt Presence", 
                          checked: geoScanResult.technicalChecks?.robotsTxt, 
                          details: geoScanResult.technicalChecks?.robotsDetails,
                          importance: "Ensures AI bots can access and crawl your site correctly without being blocked.",
                          url: geoScanResult.technicalChecks?.robotsUrl 
                        },
                        { 
                          label: "Sitemap Configuration", 
                          checked: geoScanResult.technicalChecks?.sitemap, 
                          details: geoScanResult.technicalChecks?.sitemapDetails,
                          importance: "Helps AI engines find all your content efficiently through a structured map.",
                          url: geoScanResult.technicalChecks?.sitemapUrl 
                        },
                        { 
                          label: "Schema.org Serialization", 
                          checked: geoScanResult.technicalChecks?.schema, 
                          details: geoScanResult.technicalChecks?.schemaDetails,
                          importance: "Provides semantic meaning to your data, making it 'understandable' for AI models."
                        },
                        {
                          label: "Canonical Tags",
                          checked: geoScanResult.technicalChecks?.canonical,
                          details: geoScanResult.technicalChecks?.canonical ? "Canonical links properly established across scanned URLs." : "Missing or improperly configured canonical tags.",
                          importance: "Prevents duplicate content issues and consolidates authority for AI searches."
                        },
                        {
                          label: "Scrapable Clean HTML",
                          checked: geoScanResult.technicalChecks?.cleanHtml,
                          details: geoScanResult.technicalChecks?.cleanHtml ? "Main content payload easily accessible to AI bots." : "Content relies heavily on client-side JS or is difficult to scrape.",
                          importance: "Critical for AI readers to extract text precisely without complex code interference."
                        }
                      ].map((check) => (
                        <div key={check.label} className="p-4 bg-slate-950/50 border border-slate-800/50 rounded-2xl flex flex-col gap-3 hover:border-slate-700 transition-colors group relative overflow-hidden">
                          <div className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center ${check.checked ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                            {check.checked ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                          </div>
                          <div>
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-xs font-bold text-white">{check.label}</span>
                            </div>
                            <p className="text-[10px] text-slate-400 leading-relaxed mb-2">{check.details || (check.checked ? "Configuration validated programmatically." : "Missing or improperly configured.")}</p>
                            
                            {/* Importance Box */}
                            <div className="mt-2 p-2 bg-indigo-500/5 border border-indigo-500/10 rounded-lg">
                               <p className="text-[9px] font-bold text-indigo-400 uppercase tracking-tight mb-0.5">Why it matters</p>
                               <p className="text-[9px] text-slate-400 leading-tight italic">{check.importance}</p>
                            </div>
                          </div>
                          {check.url && (
                            <a 
                              href={check.url} 
                              target="_blank" 
                              rel="noreferrer" 
                              className="mt-2 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors"
                            >
                              View Source <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                 </div>

                  {/* On-Page SEO Audit Block */}
                  {geoScanResult.seoAudit && (
                    <div className="col-span-1 md:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 animate-in hover:border-slate-800 transition-colors">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5 mb-6">
                        <div>
                          <h4 className="text-sm font-bold text-white flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-emerald-400" /> Deep Page-by-Page SEO Audit
                          </h4>
                          <p className="text-[10px] text-slate-500 mt-0.5">Automated on-page quality analyzer assessing title-tags, content densities, and semantic hierarchies.</p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-slate-500 block">SEO Health Score</span>
                            <span className="text-2xl font-black text-white">{geoScanResult.seoAudit.score}/100</span>
                          </div>
                          <div className="h-8 w-px bg-slate-800" />
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg">
                              {geoScanResult.seoAudit.passedChecks} Passed
                            </span>
                            <span className="text-[10px] font-bold px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-lg animate-pulse">
                              {geoScanResult.seoAudit.failedChecks} Warning(s)
                            </span>
                          </div>
                        </div>
                      </div>
                       {/* Donut Chart and Interactive Quality Stats Panel */}
                      <div className={`grid grid-cols-1 md:grid-cols-12 gap-6 p-5 rounded-3xl mb-6 border ${
                        theme === 'dark' ? 'bg-slate-950/40 border-slate-800/80' : 'bg-slate-50 border-slate-200'
                      }`}>
                        
                        {/* Column 1: Donut Chart representation (colspan 5) */}
                        <div className={`md:col-span-5 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r pb-5 md:pb-0 md:pr-5 ${
                          theme === 'dark' ? 'border-slate-800/60' : 'border-slate-200/80'
                        }`}>
                          <span className="text-[10px] uppercase font-black tracking-widest text-slate-500 block text-center mb-2">
                            Overall Page Health Ratio
                          </span>
                          
                          {seoHealthDistribution.total === 0 ? (
                            <div className="h-36 flex items-center justify-center text-[11px] text-slate-500 italic">
                              No page data generated
                            </div>
                          ) : (
                            <div className="h-40 w-full relative flex items-center justify-center shrink-0">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={seoHealthDistribution.data}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={45}
                                    outerRadius={60}
                                    paddingAngle={2}
                                    dataKey="value"
                                    stroke="none"
                                  >
                                    {seoHealthDistribution.data.map((entry, idx) => (
                                      <Cell key={`cell-${idx}`} fill={entry.color} />
                                    ))}
                                  </Pie>
                                </PieChart>
                              </ResponsiveContainer>
                              {/* Inner status representation */}
                              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                                <span className={`text-2xl font-black leading-none ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                                  {geoScanResult.seoAudit.score}/100
                                </span>
                                <span className="text-[8px] font-black text-slate-500 mt-1 uppercase tracking-wider">
                                  SEO Score
                                </span>
                              </div>
                            </div>
                          )}
                          
                          <span className="text-[10px] text-slate-500 font-bold mt-2 text-center">
                            {seoHealthDistribution.total} Crawled Resource Paths
                          </span>
                        </div>

                        {/* Column 2: Status Legend Selector Buttons (colspan 7) */}
                        <div className="md:col-span-7 flex flex-col justify-center gap-3">
                          <span className="text-[10px] uppercase font-black tracking-widest text-slate-500 block">
                            Interactive Health Legend
                          </span>
                          <div className="space-y-2">
                            {[
                              { 
                                type: "all", 
                                label: "🌐 All Pages", 
                                count: seoHealthDistribution.total, 
                                desc: "Full crawled index of your brand", 
                                darkColor: "border-slate-800 hover:border-indigo-500 bg-slate-900/40 text-slate-200",
                                lightColor: "border-slate-200 hover:border-indigo-400 bg-white text-slate-700",
                                darkActive: "border-indigo-600 bg-indigo-600/10 text-white shadow-md shadow-indigo-600/5",
                                lightActive: "border-indigo-500 bg-indigo-50 text-indigo-905 shadow-md shadow-indigo-200/20",
                                darkDot: "bg-indigo-400",
                                lightDot: "bg-indigo-500"
                              },
                              { 
                                type: "critical", 
                                label: "🔴 Critical Health", 
                                count: seoHealthDistribution.critical, 
                                desc: "Urgent title or density errors", 
                                darkColor: "border-red-950/40 hover:border-red-500/40 bg-red-950/10 text-slate-300",
                                lightColor: "border-red-100 hover:border-red-400 bg-red-50/50 text-slate-700",
                                darkActive: "border-red-500/80 bg-red-500/10 text-red-200",
                                lightActive: "border-red-400 bg-red-55 text-red-900",
                                darkDot: "bg-red-500",
                                lightDot: "bg-red-400"
                              },
                              { 
                                type: "warning", 
                                label: "🟡 Warning Health", 
                                count: seoHealthDistribution.warning, 
                                desc: "Minor schema or layout gaps", 
                                darkColor: "border-amber-950/40 hover:border-amber-500/40 bg-amber-950/10 text-slate-300",
                                lightColor: "border-amber-100 hover:border-amber-400 bg-amber-50/50 text-slate-700",
                                darkActive: "border-amber-500/80 bg-amber-500/10 text-amber-200",
                                lightActive: "border-amber-400 bg-amber-55 text-amber-900",
                                darkDot: "bg-amber-500",
                                lightDot: "bg-amber-400"
                              },
                              { 
                                type: "good", 
                                label: "🟢 Good Health", 
                                count: seoHealthDistribution.good, 
                                desc: "Completely green crawl passes", 
                                darkColor: "border-emerald-950/40 hover:border-emerald-500/40 bg-emerald-950/10 text-slate-300",
                                lightColor: "border-emerald-100 hover:border-emerald-400 bg-emerald-50/50 text-slate-700",
                                darkActive: "border-emerald-500/80 bg-emerald-500/10 text-emerald-200",
                                lightActive: "border-emerald-400 bg-emerald-55 text-emerald-900",
                                darkDot: "bg-emerald-550",
                                lightDot: "bg-emerald-400"
                              }
                            ].map((item) => {
                              const isActive = seoHealthFilter === item.type;
                              const baseStyle = theme === 'dark' ? item.darkColor : item.lightColor;
                              const activeStyle = theme === 'dark' ? item.darkActive : item.lightActive;
                              
                              return (
                                <button
                                  key={item.type}
                                  onClick={() => setSeoHealthFilter(item.type as any)}
                                  className={`w-full text-left p-2.5 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold transition-all outline-none cursor-pointer group active:scale-[0.99] ${
                                    isActive ? activeStyle : baseStyle
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className={`w-2 h-2 rounded-full shrink-0 ${theme === 'dark' ? item.darkDot : item.lightDot}`} />
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold truncate leading-none">{item.label}</p>
                                      <p className={`text-[9px] font-medium truncate mt-1 ${theme === 'dark' ? 'text-slate-500 group-hover:text-slate-400' : 'text-slate-400 group-hover:text-slate-500'}`}>{item.desc}</p>
                                    </div>
                                  </div>
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md font-mono ${
                                    isActive 
                                      ? (theme === 'dark' ? 'bg-slate-900 border border-white/10 text-white' : 'bg-white border border-slate-200 text-indigo-600') 
                                      : (theme === 'dark' ? 'bg-slate-950 text-slate-400' : 'bg-slate-100 text-slate-600')
                                  }`}>
                                    {item.count}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                      </div>

                      {/* On-Page Page Grid */}
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/25 p-3.5 rounded-2xl border border-slate-800/60">
                          <h5 className="text-[10px] font-black tracking-widest text-slate-500 uppercase">On-Page Metric Profiles ({filteredOnPageResults.length} / {geoScanResult.seoAudit.onPageResults?.length || 0} Pages)</h5>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-[10px] font-bold text-slate-500">Filter Health:</span>
                            <select
                              id="seo-health-filter-dropdown"
                              value={seoHealthFilter}
                              onChange={(e) => setSeoHealthFilter(e.target.value as any)}
                              className={`text-[10px] font-bold rounded-lg border px-3 py-1.5 cursor-pointer outline-none transition-all ${
                                theme === 'dark' 
                                  ? 'bg-slate-950 border-slate-800 text-slate-300 focus:border-indigo-500' 
                                  : 'bg-white border-slate-300 text-slate-700 focus:border-indigo-500'
                              }`}
                            >
                              <option value="all">🌐 All Pages</option>
                              <option value="critical">🔴 Critical Issues</option>
                              <option value="warning">🟡 Warning Issues</option>
                              <option value="good">🟢 Good Health</option>
                            </select>
                            {filteredOnPageResults.length > 5 && (
                              <span className="text-[9px] font-semibold text-slate-400 bg-slate-900 border border-slate-800/80 px-2 py-1 rounded-md">
                                Showing {showAllSeoPages ? filteredOnPageResults.length : 5} of {filteredOnPageResults.length}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        {filteredOnPageResults.length === 0 ? (
                          <div className="text-center py-10 bg-slate-950/20 rounded-2xl border border-slate-800/40">
                            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                            <p className="text-xs font-bold text-slate-300">No pages found matching selection</p>
                            <p className="text-[10px] text-slate-500 mt-1">Try selecting another health filter category or check sitemaps.</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {(showAllSeoPages ? (filteredOnPageResults || []) : (filteredOnPageResults || []).slice(0, 5)).map((r) => {
                              const isExpanded = expandedSeoUrls.includes(r.url);
                              const hasWarnings = geoScanResult.seoAudit?.issues.some(iss => iss.url === r.url);
                              return (
                                <div key={r.url} className="bg-slate-950/40 border border-slate-800/80 rounded-2xl overflow-hidden hover:border-slate-700 transition-colors">
                                  {/* Accordion Header */}
                                  <div 
                                    onClick={() => setExpandedSeoUrls(prev => prev.includes(r.url) ? prev.filter(u => u !== r.url) : [...prev, r.url])}
                                    className="p-4 flex items-center justify-between gap-3 cursor-pointer select-none"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${hasWarnings ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-200 truncate">{r.url}</p>
                                        <p className="text-[10px] text-slate-500 truncate mt-0.5 italic">{r.title || "(No Title Detected)"}</p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                      <span className="text-[10px] text-slate-400 bg-slate-900 border border-slate-800/80 rounded px-2 py-0.5 font-mono">
                                        {r.wordCount} words
                                      </span>
                                      {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                                    </div>
                                  </div>

                                  {/* Accordion Body */}
                                  {isExpanded && (
                                    <div className="px-4 pb-5 border-t border-slate-800/50 pt-4 bg-slate-950/80 space-y-4 text-slate-300 animate-in slide-in-from-top-2 duration-200">
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        
                                        {/* SEO Title Card */}
                                        <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800/55">
                                          <div className="flex justify-between items-center mb-1.5">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">SEO Meta Title</span>
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                                              r.titleStatus === 'good' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                              r.titleStatus === 'missing' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                              'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                            }`}>
                                              {r.titleStatus === "good" ? "Length Optimal" : r.titleStatus === "too_short" ? "Too Brief" : r.titleStatus === "too_long" ? "Truncates (>60)" : "Missing"} ({r.titleLength} chars)
                                            </span>
                                          </div>
                                          <p className="text-xs font-medium text-slate-300 bg-slate-950/50 p-2 rounded border border-slate-800/30 break-all">
                                            {r.title || <span className="text-slate-600 italic">No title tag configured on page</span>}
                                          </p>
                                        </div>

                                        {/* SEO Meta Description */}
                                        <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800/55">
                                          <div className="flex justify-between items-center mb-1.5">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">SEO Meta Description</span>
                                            <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                                              r.descriptionStatus === 'good' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                                              r.descriptionStatus === 'missing' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                              'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                            }`}>
                                              {r.descriptionStatus === "good" ? "Length Optimal" : r.descriptionStatus === "too_short" ? "Too Brief" : r.descriptionStatus === "too_long" ? "Truncates (>160)" : "Missing"} ({r.descriptionLength} chars)
                                            </span>
                                          </div>
                                          <p className="text-xs font-medium text-slate-300 bg-slate-950/50 p-2 rounded border border-slate-800/30 line-clamp-2">
                                            {r.description || <span className="text-slate-600 italic">No meta description configured</span>}
                                          </p>
                                        </div>

                                        {/* Headers & structural breakdown */}
                                        <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800/55 md:col-span-2">
                                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                                            <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-800/40">
                                              <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wide mb-1">H1 Tag Count</span>
                                              <span className={`text-sm font-black ${r.h1Count !== 1 ? 'text-amber-400' : 'text-emerald-400'}`}>{r.h1Count}</span>
                                              {r.h1Count !== 1 && (
                                                <span className="text-[8px] text-amber-400 block font-semibold mt-0.5">{r.h1Count === 0 ? "Missing H1" : "Multiple H1s"}</span>
                                              )}
                                            </div>
                                            <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-800/40">
                                              <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wide mb-1">H2 Subheadings</span>
                                              <span className="text-sm font-black text-slate-200">{r.h2Count}</span>
                                            </div>
                                            <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-800/40">
                                              <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wide mb-1">Outbound Links</span>
                                              <span className="text-sm font-black text-slate-200">{r.linksCount}</span>
                                            </div>
                                            <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-800/40">
                                              <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wide mb-1">Word Content</span>
                                              <span className={`text-sm font-black ${r.wordCount < 150 ? 'text-amber-400' : 'text-slate-200'}`}>{r.wordCount}</span>
                                              {r.wordCount < 150 && (
                                                <span className="text-[8px] text-amber-500/80 block font-semibold mt-0.5">Thin content warning</span>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </div>

                                      {/* Warnings if any for this URL */}
                                      {geoScanResult.seoAudit?.issues.some(iss => iss.url === r.url) && (
                                        <div className="mt-3 bg-red-500/5 border border-red-500/10 rounded-xl p-3 space-y-2">
                                          <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest flex items-center gap-1">
                                            <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Local Warnings Detected ({geoScanResult.seoAudit.issues.filter(iss => iss.url === r.url).length})
                                          </p>
                                          <ul className="space-y-1.5">
                                            {geoScanResult.seoAudit.issues.filter(iss => iss.url === r.url).map((iss, iidx) => (
                                              <li key={iidx} className="text-[11px] text-slate-400 pl-3 border-l-2 border-amber-500/60 font-medium">
                                                <span className="font-bold text-slate-300 uppercase tracking-tight text-[9px] bg-slate-900 border border-slate-800 px-1 py-0.1 inline-block mr-1.5 rounded">{iss.category}</span>
                                                <strong>{iss.title}:</strong> {iss.message} <span className="text-indigo-400 italic font-semibold">Suggestion: {iss.recommendation}</span>
                                              </li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {filteredOnPageResults && filteredOnPageResults.length > 5 && (
                          <div className="flex justify-center pt-4">
                            <button
                              type="button"
                              onClick={() => setShowAllSeoPages(!showAllSeoPages)}
                              className="px-5 py-2 hover:brightness-110 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                            >
                              {showAllSeoPages ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5" /> Show Fewer Pages
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5" /> View Remaining {filteredOnPageResults.length - 5} Page{filteredOnPageResults.length - 5 > 1 ? 's' : ''}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Global Critical SEO Feed */}
                      {(() => {
                        const issues = geoScanResult.seoAudit.issues || [];
                        if (issues.length === 0) return null;

                        type IssueGroup = {
                          title: string;
                          category: string;
                          messageTemplate: string;
                          recommendation: string;
                          type: "critical" | "warning" | "success";
                          urls: string[];
                          impact: "GEO" | "SEO" | "Both";
                        };

                        const groupsMap: { [key: string]: IssueGroup } = {};

                        issues.forEach((iss) => {
                          const key = `${iss.category || ""}|${iss.title || ""}|${iss.recommendation || ""}`;
                          let messageTemplate = iss.message || "";
                          if (iss.url) {
                            messageTemplate = messageTemplate.replace(iss.url, "the respective page");
                          }

                          let impact: "GEO" | "SEO" | "Both" = "Both";
                          if (iss.category === "Headers" || iss.category === "Links") {
                            impact = "SEO";
                          } else if (iss.category === "Title" || iss.category === "Meta Description" || iss.category === "Content") {
                            impact = "Both";
                          }

                          if (!groupsMap[key]) {
                            groupsMap[key] = {
                              title: iss.title,
                              category: iss.category,
                              messageTemplate,
                              recommendation: iss.recommendation,
                              type: iss.type,
                              urls: [],
                              impact
                            };
                          }

                          if (iss.url && !groupsMap[key].urls.includes(iss.url)) {
                            groupsMap[key].urls.push(iss.url);
                          }
                        });

                        const groupedIssues = Object.values(groupsMap);

                        return (
                          <div className="mt-8 border-t border-slate-800 pt-6">
                            <h5 className="text-[10px] font-black tracking-widest text-slate-500 uppercase mb-4 flex items-center gap-2">
                              <AlertCircle className="w-4 h-4 text-amber-500" /> Actionable SEO Audit Critical Feed
                            </h5>
                            
                            <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                              {groupedIssues.map((group, idx) => (
                                <div key={idx} className="flex gap-4 items-start p-4 bg-slate-950/30 rounded-2xl border border-slate-800/40 hover:bg-slate-800/25 transition-all">
                                  <div className="flex flex-col gap-1.5 shrink-0 items-center justify-center mt-0.5">
                                    <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase tracking-wide text-center shrink-0 min-w-[50px] ${
                                      group.type === "critical" ? 'bg-red-500/15 text-red-400 border border-red-500/20' : 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                                    }`}>
                                      {group.type}
                                    </span>
                                    <span className={`text-[7px] font-bold px-1.5 py-0.1 border rounded uppercase tracking-wider shrink-0 min-w-[50px] text-center ${
                                      group.impact === 'Both' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                                      group.impact === 'GEO' ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' :
                                      'bg-amber-500/10 text-amber-300 border-amber-500/20'
                                    }`}>
                                      {group.impact === 'Both' ? 'SEO & GEO' : group.impact === 'GEO' ? 'GEO Only' : 'SEO Only'}
                                    </span>
                                  </div>
                                  <div className="space-y-2 flex-1 min-w-0 text-slate-300">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h6 className="text-xs font-bold text-white uppercase tracking-tight">{group.title}</h6>
                                      <span className="text-[8px] bg-slate-900 text-slate-400 border border-slate-800/60 rounded-md px-1.5 py-0.5 shrink-0 font-bold">
                                        {group.urls.length} Page{group.urls.length > 1 ? 's' : ''} Affected
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 leading-relaxed">{group.messageTemplate}</p>
                                    
                                    {/* URLs list tag cloud */}
                                    <div className="flex gap-1.5 flex-wrap pt-1">
                                      {group.urls.map((url, uidx) => (
                                        <span key={uidx} className="text-[8px] bg-slate-950 text-slate-500 border border-slate-800 rounded px-1.5 py-0.5 font-mono truncate max-w-[200px]" title={url}>
                                          {url.replace(/^https?:\/\//, '')}
                                        </span>
                                      ))}
                                    </div>

                                    <div className="p-2.5 bg-indigo-500/5 border border-indigo-500/10 rounded-xl text-[10px] text-indigo-300 italic font-medium">
                                      <strong className="text-slate-300 not-italic uppercase tracking-wide text-[9px] mr-1.5">Recommendation:</strong>
                                      {group.recommendation}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                 {/* Recommendations */}
                 <div className="col-span-1 md:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4">Actionable Recommendations</h4>

                     {/* Floating Chat Bot Widget */}
                     {geoScanResult && (
                       <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 font-sans" id="geo-chatbot-root">
                         {isChatOpen && (
                           <div className="w-[360px] sm:w-[390px] h-[480px] bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 fade-in duration-200" id="geo-chatbot-window">
                             {/* Header */}
                             <div className="p-4 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 border-b border-slate-800 flex justify-between items-center">
                               <div className="flex items-center gap-2">
                                 <div className="w-8 h-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center relative">
                                   <Bot className="w-4 h-4 text-indigo-400" />
                                   <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-slate-900"></span>
                                 </div>
                                 <div>
                                   <h4 className="text-xs font-black text-white uppercase tracking-wider">GEO-Bot Assistant</h4>
                                   <p className="text-[9px] text-slate-400 font-medium">Contextual Search Expert</p>
                                 </div>
                               </div>
                               <button 
                                 onClick={() => setIsChatOpen(false)}
                                 className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
                                 id="geo-chatbot-close-btn"
                               >
                                 <X className="w-4 h-4" />
                               </button>
                             </div>

                             {/* Messages */}
                             <div className="flex-grow overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800">
                               {chatMessages.map((msg, idx) => (
                                 <div key={idx} className={`flex gap-2.5 items-start ${msg.role === 'user' ? 'justify-end' : ''}`}>
                                   {msg.role === 'assistant' && (
                                     <div className="w-6 h-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
                                       <Sparkles className="w-3 h-3 text-indigo-400" />
                                     </div>
                                   )}
                                   <div className={`max-w-[82%] min-w-0 break-words rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                                     msg.role === 'user' 
                                       ? 'bg-indigo-600 text-white rounded-tr-sm' 
                                       : 'bg-slate-950 border border-slate-800 text-slate-300 rounded-tl-sm'
                                   }`}>
                                     {msg.role === 'user' ? (
                                       <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                                     ) : (
                                       <div className="markdown-body space-y-1 break-words overflow-hidden w-full">
                                         <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                                       </div>
                                     )}
                                   </div>
                                 </div>
                               ))}

                               {isSendingChat && (
                                 <div className="flex gap-2.5 items-start">
                                   <div className="w-6 h-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
                                     <Loader2 className="w-3 h-3 text-indigo-400 animate-spin" />
                                   </div>
                                   <div className="bg-slate-950 border border-slate-800 text-slate-400 rounded-2xl rounded-tl-sm px-4 py-2.5 text-xs flex items-center gap-2">
                                     <span>GEO-Bot is scanning results...</span>
                                   </div>
                                 </div>
                               )}
                             </div>

                             {/* Quick suggestions panel - only shows when not busy and empty input */}
                             {!isSendingChat && chatInput.trim() === "" && (
                               <div className="px-4 py-2 border-t border-slate-805 bg-slate-950/20 flex gap-1.5 overflow-x-auto scrollbar-none shrink-0 whitespace-nowrap">
                                 <button 
                                   onClick={() => handleSendChatMessage("Explain overall SEO & GEO readiness scores")}
                                   className="text-[9px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 rounded-full px-2.5 py-1.5 shrink-0 transition-all focus:outline-none"
                                 >
                                   Explain Scores
                                 </button>
                                 <button 
                                   onClick={() => handleSendChatMessage("What are the most critical indexing & crawling weaknesses listed?")}
                                   className="text-[9px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 rounded-full px-2.5 py-1.5 shrink-0 transition-all focus:outline-none"
                                 >
                                   Worst Weaknesses
                                 </button>
                                 <button 
                                   onClick={() => handleSendChatMessage("Give me a checklist based on these recommendations")}
                                   className="text-[9px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/5 hover:bg-indigo-500/10 border border-indigo-500/10 rounded-full px-2.5 py-1.5 shrink-0 transition-all focus:outline-none"
                                 >
                                   Action Checklist
                                 </button>
                               </div>
                             )}

                             {/* Input form */}
                             <form 
                               onSubmit={(e) => {
                                 e.preventDefault();
                                 handleSendChatMessage();
                               }}
                               className="p-3 bg-slate-950 border-t border-slate-800/80 flex gap-2 items-center shrink-0"
                               id="geo-chatbot-input-form"
                             >
                               <input 
                                 type="text"
                                 value={chatInput}
                                 onChange={(e) => setChatInput(e.target.value)}
                                 disabled={isSendingChat}
                                 placeholder="Ask about scan results, metrics, fixes..."
                                 className="flex-grow bg-slate-900 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 text-white placeholder-slate-500 rounded-2xl px-4 py-2.5 text-xs transition-all outline-none"
                               />
                               <button 
                                 type="submit"
                                 disabled={isSendingChat || !chatInput.trim()}
                                 className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white rounded-2xl transition-all flex items-center justify-center shadow-lg shadow-indigo-500/15 shrink-0"
                                 id="geo-chatbot-send-btn"
                               >
                                 <Send className="w-3.5 h-3.5" />
                               </button>
                             </form>
                           </div>
                         )}

                         {/* Bubble Toggle Button */}
                         <button 
                           onClick={() => setIsChatOpen(!isChatOpen)}
                           className={`p-4 rounded-full shadow-2xl border flex items-center gap-2.5 transition-all duration-300 hover:scale-105 active:scale-95 group relative ${
                             isChatOpen 
                               ? 'bg-slate-900 border-slate-800 text-indigo-400 hover:border-slate-700' 
                               : 'bg-indigo-600 border-indigo-500 text-white hover:bg-indigo-500'
                           }`}
                           id="geo-chatbot-toggle-btn"
                         >
                           {isChatOpen ? (
                             <X className="w-5 h-5" />
                           ) : (
                             <>
                               <MessageSquare className="w-5 h-5 shrink-0" />
                               <span className="text-[10px] font-black uppercase tracking-widest pr-1 inline-flex items-center gap-1">
                                 <span className="relative flex h-2 w-2">
                                   <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                   <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                 </span>
                                 Ask GEO-Bot
                               </span>
                             </>
                           )}
                         </button>
                       </div>
                     )}
                    <div className="space-y-3">
                      {(geoScanResult.recommendations || []).map((rec, idx) => (
                        <div key={idx} className="flex gap-4 items-start p-4 bg-slate-950/30 rounded-2xl border border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                          <CheckCircle2 className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                          <p className="text-sm text-slate-300 leading-relaxed">{rec}</p>
                        </div>
                      ))}
                    </div>
                 </div>
              </div>
            </div>
            )}
              </>
            )}
          </div>
        ) : activeTab === "guide" ? (
          <div className="flex-1 min-h-0 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Guide & Instructions Segment */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              
              {/* Left Segment: Sub-topics checklist navigation */}
              <div className="lg:col-span-1 flex flex-col gap-2">
                <div className="text-[10px] font-black tracking-widest text-slate-500 uppercase px-3 mb-1">Playbook Chapters</div>
                
                {[
                  { id: "getting-started", label: "Getting Started & Brand Setup", desc: "Configuration basics", icon: Settings2 },
                  { id: "geo-benchmark", label: "GEO Citations & Benchmark", desc: "Understanding citations", icon: BarChart2 },
                  { id: "topics-research", label: "Custom Topics Research", desc: "Query filters & parameters", icon: Sparkles },
                  { id: "domain-scan", label: "Domain Scan Diagnostics", desc: "Technical SEO guidelines", icon: Globe },
                  { id: "on-page-profiles", label: "On-Page Metrics Auditor", desc: "Title tags & densities", icon: Eye },
                  { id: "geobot", label: "GEO-Bot Interactive Chat", desc: "Insights & brief plans", icon: MessageSquare }
                ].map((item) => {
                  const IconComponent = item.icon;
                  const isGuideSecActive = activeGuideSec === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setActiveGuideSec(item.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 outline-none cursor-pointer group ${
                        isGuideSecActive 
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/10' 
                          : theme === 'dark' 
                            ? 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800/50 hover:border-slate-700' 
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <IconComponent className={`w-4 h-4 shrink-0 mt-0.5 ${isGuideSecActive ? 'text-white' : 'text-indigo-400 group-hover:scale-110 transition-transform'}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-none">{item.label}</div>
                        <div className={`text-[9px] mt-1 font-medium ${isGuideSecActive ? 'text-indigo-200' : 'text-slate-500'}`}>{item.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Segment: Detail card content */}
              <div className="lg:col-span-3">
                <div className={`p-6 md:p-8 rounded-3xl border ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} space-y-6 shadow-xl`}>
                  {activeGuideSec === "getting-started" && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
                      <div className="flex items-center gap-3 border-b border-slate-800/60 pb-4">
                        <div className="w-10 h-10 bg-indigo-500/15 rounded-xl flex items-center justify-center text-indigo-400">
                          <Settings2 className="w-5 h-5 font-bold" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white uppercase tracking-wider">🚀 Getting Started & Brand Setup</h4>
                          <p className="text-[10px] text-slate-500">Configure your target brand footprint and major competitive signals</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-medium">
                        To analyze your brand’s presence in AI generative engines and LLMs, you must first establish the target domain profile.
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <div className="p-4 bg-slate-950/35 border border-slate-800/80 rounded-2xl space-y-2">
                          <div className="text-xs font-bold text-indigo-400 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" /> Setup Target Profile
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Paster your company's formal <strong>Brand Name</strong> and <strong>Web Domain</strong>. The SEO and GEO scanners will utilize this domain to verify if search engines map highlights back to your pages.
                          </p>
                        </div>
                        <div className="p-4 bg-slate-950/35 border border-slate-800/80 rounded-2xl space-y-2">
                          <div className="text-xs font-bold text-indigo-400 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" /> Benchmark Competitors
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Input key industry competitors. This lets you inspect citation rates side-by-side to understand your share of voice on search engines.
                          </p>
                        </div>
                      </div>

                      <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-2xl p-4 mt-2">
                        <h5 className="text-xs font-bold text-indigo-400 flex items-center gap-1.5">💡 Expert Workflow Tip</h5>
                        <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                          Provide precise brand handles. If your brand is globally known by a short acronym (for example, "MTR" or "Octopus"), type that precise name inside the brand input box to ensure Gemini parses citations accurately.
                        </p>
                      </div>
                    </div>
                  )}

                  {activeGuideSec === "geo-benchmark" && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
                      <div className="flex items-center gap-3 border-b border-slate-800/60 pb-4">
                        <div className="w-10 h-10 bg-indigo-500/15 rounded-xl flex items-center justify-center text-indigo-400">
                          <BarChart2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white uppercase tracking-wider">🔍 GEO Citations & Benchmark Analysis</h4>
                          <p className="text-[10px] text-slate-500">Learn how modern search agents scan, discuss, and recommend your service</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-medium">
                        Rather than traditional blue link directories, modern AI systems cite source pages during natural conversation.
                      </p>

                      <div className="space-y-3 pt-2">
                        <div className="flex gap-3 items-start p-3 bg-slate-950/35 border border-slate-800/60 rounded-xl">
                          <div className="text-[10px] bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded font-black mt-0.5">SCORE</div>
                          <div>
                            <h5 className="text-xs font-bold text-slate-200">GEO Citation Benchmarks</h5>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              Tracks what percentage of topic queries trigger your company in citation grids relative to competitor URLs.
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-3 items-start p-3 bg-slate-950/35 border border-slate-800/60 rounded-xl">
                          <div className="text-[10px] bg-indigo-500/15 text-indigo-400 px-2 py-0.5 rounded font-black mt-0.5">SENTIMENT</div>
                          <div>
                            <h5 className="text-xs font-bold text-slate-200">AI Sentiment Breakdown</h5>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              Evaluates whether engine answers present your services positively, neutrally, or negatively. High-trust products map 100% positive references.
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-3 items-start p-3 bg-slate-950/35 border border-slate-800/60 rounded-xl">
                          <div className="text-[10px] bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded font-black mt-0.5">SOURCE</div>
                          <div>
                            <h5 className="text-xs font-bold text-slate-200">Deep Source Mapping</h5>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              View granular tables stating exactly which page URL was cited, the citation container position, and full snippets.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeGuideSec === "topics-research" && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
                      <div className="flex items-center gap-3 border-b border-slate-800/60 pb-4">
                        <div className="w-10 h-10 bg-indigo-500/15 rounded-xl flex items-center justify-center text-indigo-400">
                          <Sparkles className="w-5 h-5 animate-pulse" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white uppercase tracking-wider">📈 Custom Topics Research Filters</h4>
                          <p className="text-[10px] text-slate-500">Fine-tune simulation query parameters for individual searches</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-medium">
                        User searches differ dramatically by buyer intent, regional geolocation, and device language. The platform supports granular topic rows with standalone configurations:
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                        <div className="p-3.5 bg-slate-950/30 border border-slate-800/60 rounded-xl space-y-1">
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block">Intent Filters</span>
                          <span className="text-xs font-bold text-slate-200 block">Commercial & Informational</span>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Target exact search modes. Informational intent covers "how to" inquiries, while commercial intent checks product comparative buying terms.
                          </p>
                        </div>
                        <div className="p-3.5 bg-slate-950/30 border border-slate-800/60 rounded-xl space-y-1">
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block">Locale Mapping</span>
                          <span className="text-xs font-bold text-slate-200 block">Country Settings</span>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Simulate physical user triggers from countries like Hong Kong (HK), United States (US), Great Britain (GB), and customize regional models.
                          </p>
                        </div>
                        <div className="p-3.5 bg-slate-950/30 border border-slate-800/60 rounded-xl space-y-1">
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block">Language Triggers</span>
                          <span className="text-xs font-bold text-slate-200 block">Bilingual Matching</span>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Toggle seamlessly between Traditional Chinese (zh-HK) and English (en-US) to track how regional localizations behave.
                          </p>
                        </div>
                      </div>

                      <div className="bg-slate-950/50 p-3.5 rounded-2xl border border-slate-800/40 space-y-2 mt-1">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block font-black">System Instructions & Guidelines</span>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Do you have a specific mandate? Input detailed guidelines in the setup area (e.g., <em>"Make sure we prioritize and compare mobile wallet keywords specifically"</em>). The optimizer uses this to review search answers and flag keyword gaps.
                        </p>
                      </div>
                    </div>
                  )}

                  {activeGuideSec === "domain-scan" && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
                      <div className="flex items-center gap-3 border-b border-slate-800/60 pb-4">
                        <div className="w-10 h-10 bg-indigo-500/15 rounded-xl flex items-center justify-center text-indigo-400">
                          <Globe className="w-5 h-5 font-bold" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white uppercase tracking-wider">🌐 Domain Scan Diagrams & Technical SEO</h4>
                          <p className="text-[10px] text-slate-500">Fulfill search crawling requirements and validation diagnostics</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-medium font-medium">
                        Before an LLM can parse and cite your content, it must crawl your pages successfully. The <strong>Domain Scan</strong> tab runs real-time verifications:
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <div className="p-4 bg-slate-950/35 border border-slate-800/80 rounded-2xl space-y-1">
                          <span className="text-xs font-bold text-slate-200 block flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" /> Robots.txt Compliance
                          </span>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Verifies if search bots (including AI user-agents) are blocked from crawling index profiles. Ensure your robots directives authorize safe scrapers.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/35 border border-slate-800/80 rounded-2xl space-y-1">
                          <span className="text-xs font-bold text-slate-200 block flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" /> Sitemap Discovery
                          </span>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Locates site index maps (inclusive of custom HTML maps or XML listings). Sitemaps feed search engines the full tree of active client URLs.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/35 border border-slate-800/80 rounded-2xl space-y-1">
                          <span className="text-xs font-bold text-slate-200 block flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" /> JSON-LD & Structured Schema
                          </span>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Finds schema markup. Schema graphs tell LLMs explicitly what your services represent, your products price range, and geographic coverage.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/35 border border-slate-800/80 rounded-2xl space-y-1">
                          <span className="text-xs font-bold text-slate-200 block flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" /> Canonical Normalizer
                          </span>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Validates that double templates point to correct source directories, preventing index clutter and semantic dilution.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeGuideSec === "on-page-profiles" && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
                      <div className="flex items-center gap-3 border-b border-slate-800/60 pb-4">
                        <div className="w-10 h-10 bg-indigo-500/15 rounded-xl flex items-center justify-center text-indigo-400">
                          <Eye className="w-5 h-5 font-bold" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white uppercase tracking-wider">🛠️ On-Page SEO Metrics & Scoring Thresholds</h4>
                          <p className="text-[10px] text-slate-500">Fine-tune individual page quality vectors to maximize natural semantic authority</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-medium">
                        Single-page quality profiles directly affect whether AI search models summarize your web pages or skip them completely. Review our precise rule metrics:
                      </p>

                      <div className="space-y-3.5 pt-2">
                        <div className="p-4 bg-slate-950/35 border border-slate-850 rounded-2xl space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-200">1. Meta Titles (Optimal: 30-60 characters)</span>
                            <span className="text-[9px] text-indigo-400 font-extrabold uppercase">CRITICAL</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Titles shorter than 30 characters lack core keyword signals, whereas titles longer than 60 characters get truncated on search engine result pages.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/35 border border-slate-850 rounded-2xl space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-200">2. Meta Descriptions (Optimal: 50-160 characters)</span>
                            <span className="text-[9px] text-indigo-400 font-extrabold uppercase">RECOMMENDED</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Serves as your primary summary hook. Must contain active calls-to-action and clear offerings within physical display lengths to avoid clipping.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/35 border border-slate-850 rounded-2xl space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-200">3. Heading Density (Exactly ONE H1 tag)</span>
                            <span className="text-[9px] text-emerald-400 font-extrabold uppercase">ESSENTIAL</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            The H1 tags represent the definitive main topic of the page. Having zero H1s or nesting multiple H1 headings confuses page schema crawlers.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/35 border border-slate-850 rounded-2xl space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-200">4. Word Counts (Minimum: 150 words)</span>
                            <span className="text-[9px] text-amber-500 font-extrabold uppercase">WARNING</span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Pages with less than 150 words are marked as "Thin Content". LLMs favor high-density, informative copy that yields high semantic relevance.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeGuideSec === "geobot" && (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-3 duration-200">
                      <div className="flex items-center gap-3 border-b border-slate-800/60 pb-4">
                        <div className="w-10 h-10 bg-indigo-500/15 rounded-xl flex items-center justify-center text-indigo-400">
                          <MessageSquare className="w-5 h-5 font-bold" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white uppercase tracking-wider">🤖 Co-Pilot & GEO-Bot Interactive Assistant</h4>
                          <p className="text-[10px] text-slate-500">Extract optimal recommendations and compound content strategies with AI</p>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-medium">
                        With real-time access to sitemaps and on-page scanner properties, <strong>GEO-Bot</strong> works as a context-aware co-pilot to debug and optimize site visibility.
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <div className="p-4 bg-slate-950/25 border border-slate-800/80 rounded-2xl space-y-2">
                          <div className="text-xs font-bold text-indigo-400 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" /> Suggestions Overlay
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Click on instant suggestion cards (such as <em>"How do I fix our H1 headers?"</em> or <em>"Summarize key sitemap metrics"</em>) inside the bubble chat widget to draft formatted replies immediately.
                          </p>
                        </div>

                        <div className="p-4 bg-slate-950/25 border border-slate-800/80 rounded-2xl space-y-2">
                          <div className="text-xs font-bold text-indigo-400 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" /> Consolidated Strategy
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            Combine research metrics! When executing multiple topic rows, click on "Generate Combined Content Brief" to extract a singular consolidated roadmap bridging all checked results.
                          </p>
                        </div>
                      </div>

                      <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4 mt-2 flex gap-3.5 items-start">
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                          <h5 className="text-xs font-bold text-emerald-400">Dynamic PDF Reports</h5>
                          <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                            Compile results immediately into clean, shareable PDFs. Export domain audits, benchmarking details, or strategic briefings to share with your clients or development teams.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        ) : activeTab === "topic-planner" ? (
          <div className="flex-1 min-h-0 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-505 text-left">
            
            {/* Header control block */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-900 p-5 rounded-3xl border border-slate-800 gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-5 h-5 text-indigo-400" /> Topic Planner (Optional) & Keyword Intelligent Grouping
                </h3>
                <p className="text-xs text-slate-400">
                  Import keyword lists from Google Keyword Planner to discover core search intent themes, total volume metrics, and optimize GEO target structures.
                </p>
              </div>
              {uploadedKeywords.length > 0 && (
                <button
                  onClick={() => {
                    setUploadedKeywords([]);
                    setTopicGroups([]);
                    setSelectedTopicGroup(null);
                    setSelectedTopicNamesForQueue([]);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-750 border border-slate-700/65 text-slate-300 transform hover:scale-[1.01] hover:text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-400" /> Reset Planner
                </button>
              )}
            </div>

            {uploadedKeywords.length === 0 ? (
              /* EMPTY STATE - UPLOAD SCREEN / PASTED SCREEN */
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-2xl mx-auto my-6 space-y-6 shadow-xl text-left">
                
                {/* Mode Selector Tab Container */}
                <div className="flex border-b border-slate-805 pb-3 justify-center sm:justify-start gap-4">
                  <button
                    onClick={() => setPlannerInputMode("upload")}
                    className={`pb-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                      plannerInputMode === 'upload'
                        ? 'border-indigo-500 text-white'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Upload CSV / TSV File
                  </button>
                  <button
                    onClick={() => setPlannerInputMode("paste")}
                    className={`pb-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                      plannerInputMode === 'paste'
                        ? 'border-indigo-500 text-white'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Paste Raw Data
                  </button>
                </div>

                {plannerInputMode === "upload" ? (
                  <div className="space-y-6 text-center">
                    <div className="w-16 h-16 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto border border-indigo-500/15">
                      <Download className="w-7 h-7 text-indigo-400" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-base font-black text-white uppercase tracking-wider">Upload Keyword Report</h4>
                      <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed text-left sm:text-center">
                        Upload raw files exported from <strong>Google Ads Keyword Planner</strong>. Our parser automatically decodes UTF-16 LE encodings, strips localized byte headers, and cleans currencies (e.g. HKD).
                      </p>
                    </div>

                    <div className="flex justify-center items-center pt-3">
                      <label className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer transition-all shadow-lg shadow-indigo-600/15 flex items-center gap-2">
                        <Table className="w-4 h-4" /> Select CSV / TSV File
                        <input 
                          type="file" 
                          accept=".csv,.tsv,.txt" 
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = async (event) => {
                              try {
                                const arrayBuffer = event.target?.result as ArrayBuffer;
                                if (!arrayBuffer) return;
                                const uint8 = new Uint8Array(arrayBuffer);
                                
                                // Dynamic Encoding Detection (Perfect for Google Planner UTF-16LE or standard UTF-8 exports)
                                let text = "";
                                if (uint8[0] === 0xFF && uint8[1] === 0xFE) {
                                  text = new TextDecoder('utf-16le').decode(uint8);
                                } else if (uint8[0] === 0xFE && uint8[1] === 0xFF) {
                                  text = new TextDecoder('utf-16be').decode(uint8);
                                } else {
                                  let nullCount = 0;
                                  for (let idxTest = 0; idxTest < Math.min(uint8.length, 100); idxTest++) {
                                    if (uint8[idxTest] === 0) nullCount++;
                                  }
                                  if (nullCount > 8) {
                                    text = new TextDecoder('utf-16le').decode(uint8);
                                  } else {
                                    text = new TextDecoder('utf-8').decode(uint8);
                                  }
                                }
                                
                                if (!text) return;
                                const lines = text.split(/\r?\n/);
                                const parsed: any[] = [];
                                let headerIdx = -1;
                                let isTsv = false;
                                for (let i = 0; i < lines.length; i++) {
                                  const line = lines[i];
                                  if (line.toLowerCase().includes('keyword') && (line.toLowerCase().includes('searches') || line.toLowerCase().includes('monthly') || line.toLowerCase().includes('volume') || line.toLowerCase().includes('語'))) {
                                    headerIdx = i;
                                    isTsv = line.includes('\t');
                                    break;
                                  }
                                }
                                if (headerIdx === -1) {
                                  for (let i = 0; i < lines.length; i++) {
                                    if (lines[i].trim()) {
                                      isTsv = lines[i].includes('\t');
                                      headerIdx = i - 1;
                                      break;
                                    }
                                  }
                                }
                                const delimiter = isTsv ? '\t' : ',';
                                const parseLine = (line: string): string[] => {
                                  const result: string[] = [];
                                  let curVal = '';
                                  let inQuotes = false;
                                  for (let j = 0; j < line.length; j++) {
                                    const char = line[j];
                                    if (char === '"') inQuotes = !inQuotes;
                                    else if (char === delimiter && !inQuotes) {
                                      result.push(curVal);
                                      curVal = '';
                                    } else curVal += char;
                                  }
                                  result.push(curVal);
                                  return result.map(v => v.trim().replace(/^"|"$/g, ''));
                                };
                                let keywordCol = -1;
                                let volumeCol = -1;
                                let compCol = -1;

                                if (headerIdx !== -1) {
                                  const headers = parseLine(lines[headerIdx]);
                                  headers.forEach((h, idx) => {
                                    const low = h.toLowerCase();
                                    
                                    // Match keyword column
                                    if (low === 'keyword' || low === '關鍵字') {
                                      keywordCol = idx;
                                    }
                                    
                                    // Match average monthly searches with high priority
                                    if (low.includes('avg. monthly searches') || low.includes('avg. searches') || low.includes('average searches') || low.includes('monthly searches') || low.includes('搜尋量')) {
                                      volumeCol = idx;
                                    } else if ((low.includes('searches') || low.includes('volume')) && volumeCol === -1) {
                                      volumeCol = idx;
                                    }
                                    
                                    // Match competition column
                                    if (low === 'competition' || low === '競爭') {
                                      compCol = idx;
                                    } else if ((low.includes('competition') || low.includes('競爭')) && compCol === -1) {
                                      compCol = idx;
                                    }
                                  });
                                }

                                // Robust fallbacks if matching failed
                                if (keywordCol === -1) keywordCol = 0;
                                if (volumeCol === -1) volumeCol = 2;
                                if (compCol === -1) compCol = 5;
                                const startIndex = headerIdx === -1 ? 0 : headerIdx + 1;
                                for (let i = startIndex; i < lines.length; i++) {
                                  const line = lines[i].trim();
                                  if (!line) continue;
                                  const cols = parseLine(line);
                                  if (cols.length <= keywordCol) continue;
                                  const keyword = cols[keywordCol]?.trim();
                                  if (!keyword || keyword === "" || keyword.toLowerCase().includes('keyword stats') || keyword.toLowerCase().includes('total') || keyword.toLowerCase().includes('average')) continue;
                                  const rawVal = cols[volumeCol] || '0';
                                  const cleanVal = rawVal.replace(/[^0-9]/g, '');
                                  const volume = parseInt(cleanVal, 10) || 0;
                                  const comp = cols[compCol]?.trim() || 'Low';
                                  parsed.push({ keyword, volume, competition: comp });
                                }
                                if (parsed.length === 0) {
                                  alert("No valid keywords identified in this document. Please verify the format.");
                                  return;
                                }
                                setUploadedKeywords(parsed);
                                setGroupingError("");
                                setTopicGroups([]);
                                setSelectedTopicNamesForQueue([]);
                              } catch (err) {
                                alert("Failed parsing system keyword file.");
                              }
                            };
                            reader.readAsArrayBuffer(file);
                          }} 
                          className="hidden" 
                        />
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <h4 className="text-sm font-black text-white uppercase tracking-wider">Paste Keyword Planner Data</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Copy and paste raw data columns straight from your spreadsheet software (e.g. Excel / Google Sheets). 
                        Expected columns are: <strong className="text-indigo-400">Keyword</strong>, <strong className="text-indigo-400">Avg. Searches / Month</strong>.
                      </p>
                    </div>
                    
                    <textarea
                      rows={8}
                      placeholder="e.g.&#10;fried chicken&#10;炸雞	5000&#10;韓式 炸雞	500"
                      value={pastedKeywordsText}
                      onChange={(e) => setPastedKeywordsText(e.target.value)}
                      className="w-full text-xs font-mono p-4 bg-slate-950 text-white rounded-2xl border border-slate-800 focus:border-indigo-500 outline-none leading-relaxed"
                    />

                    <div className="flex justify-between items-center pt-1">
                      <button
                        onClick={() => {
                          setPastedKeywordsText(
                            `fried chicken\t5000\n炸雞\t5000\n日式 炸雞\t5000\n韓式 炸雞\t500\n氣炸鍋 炸雞 做法\t50\nGoobne 炸雞\t50\nkfc 優惠 2022\t500`
                          );
                        }}
                        className="px-4 py-2 hover:bg-slate-800 text-slate-400 hover:text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
                      >
                        Insert Example Rows
                      </button>
                      <button
                        onClick={() => {
                          if (!pastedKeywordsText.trim()) {
                            alert("Please enter some rows first.");
                            return;
                          }
                          const lines = pastedKeywordsText.split(/\r?\n/);
                          const parsed: any[] = [];
                          
                          const parseLine = (line: string, delimiter: string): string[] => {
                            const result: string[] = [];
                            let curVal = '';
                            let inQuotes = false;
                            for (let j = 0; j < line.length; j++) {
                              const char = line[j];
                              if (char === '"') inQuotes = !inQuotes;
                              else if (char === delimiter && !inQuotes) {
                                result.push(curVal);
                                curVal = '';
                              } else curVal += char;
                            }
                            result.push(curVal);
                            return result.map(v => v.trim().replace(/^"|"$/g, ''));
                          };

                          lines.forEach(line => {
                            const trimmed = line.trim();
                            if (!trimmed) return;
                            
                            // Guess separator
                            let parts: string[] = [];
                            if (trimmed.includes('\t')) {
                              parts = trimmed.split('\t');
                            } else if (trimmed.includes(',')) {
                              parts = parseLine(trimmed, ',');
                            } else {
                              parts = trimmed.split(/\s{2,}/);
                              if (parts.length < 2) {
                                parts = trimmed.split(' ');
                              }
                            }
                            
                            parts = parts.map(p => p.trim().replace(/^"|"$/g, ''));
                            if (parts.length >= 2) {
                              const kw = parts[0];
                              const lowKW = kw.toLowerCase();
                              // Filter headings
                              if (lowKW.includes('avg.') || lowKW.includes('keyword') || lowKW === 'competition' || lowKW.includes('monthly searches')) {
                                return;
                              }
                              
                              let volume = 0;
                              let rawComp = "Low";
                              
                              const cleanSecond = parts[1].replace(/[^0-9]/g, '');
                              const cleanThird = (parts[2] || '').replace(/[^0-9]/g, '');
                              
                              if (cleanSecond !== '') {
                                volume = parseInt(cleanSecond, 10);
                                rawComp = parts[2] || "Low";
                              } else if (cleanThird !== '') {
                                volume = parseInt(cleanThird, 10);
                                rawComp = parts[1] || "Low";
                              } else {
                                volume = parseInt(parts[1], 10) || 0;
                                rawComp = parts[2] || "Low";
                              }
                              
                              let finalComp = "Low";
                              const lowComp = rawComp.toLowerCase();
                              if (lowComp.includes('high') || lowComp.includes('高')) finalComp = "High";
                              else if (lowComp.includes('medium') || lowComp.includes('mid') || lowComp.includes('中')) finalComp = "Medium";
                              
                              parsed.push({
                                keyword: kw,
                                volume: volume,
                                competition: finalComp
                              });
                            }
                          });
                          
                          if (parsed.length === 0) {
                            alert("We could not match any valid keyword rows. Check your columns separator (TAB is preferred).");
                            return;
                          }
                          
                          setUploadedKeywords(parsed);
                          setGroupingError("");
                          setTopicGroups([]);
                          setSelectedTopicNamesForQueue([]);
                        }}
                        className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer shadow-lg shadow-indigo-600/15"
                      >
                        Parse Pasted Keywords
                      </button>
                    </div>

                  </div>
                )}

              </div>
            ) : topicGroups.length === 0 ? (
              /* KEYWORDS LOADED BUT NOT GROUPED YET */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* Left Card: CTA Grouping actions */}
                <div className="lg:col-span-4 bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6">
                  <div className="space-y-2 text-left">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#a855f7] bg-purple-500/10 border border-purple-500/15 px-2.5 py-0.5 rounded-full inline-block">
                      Parsing Completed
                    </span>
                    <h4 className="text-base font-black text-white uppercase tracking-wider">Group Clustered Topics</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      We discovered <strong>{uploadedKeywords.length} keywords</strong> in the file with a combined total monthly search volume of <strong>{uploadedKeywords.reduce((sum, k) => sum + k.volume, 0).toLocaleString()} Searches</strong>.
                    </p>
                  </div>

                  <div className="border-t border-slate-800/80 pt-5 space-y-4">
                    <button
                      onClick={async () => {
                        if (uploadedKeywords.length === 0) return;
                        setIsGroupingKeywords(true);
                        setGroupingError("");
                        try {
                          const res = await fetch("/api/group-keywords", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ keywords: uploadedKeywords, limit: 120 })
                          });
                          if (!res.ok) {
                            const errData = await res.json();
                            throw new Error(errData.error || "Failed to cluster keywords");
                          }
                          const data = await res.json();
                          if (data && data.groupedTopics) {
                            setTopicGroups(data.groupedTopics);
                            if (data.groupedTopics.length > 0) {
                              setSelectedTopicGroup(data.groupedTopics[0]);
                            }
                          } else {
                            throw new Error("Invalid grouping schema returned");
                          }
                        } catch (err: any) {
                          setGroupingError(err.message || "Cluster server error.");
                        } finally {
                          setIsGroupingKeywords(false);
                        }
                      }}
                      disabled={isGroupingKeywords}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-lg flex justify-center items-center gap-2 cursor-pointer"
                    >
                      {isGroupingKeywords ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-white" />
                          <span>AI Grouping Keywords ({uploadedKeywords.length})...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-white animate-pulse" />
                          <span>Group with Gemini AI</span>
                        </>
                      )}
                    </button>
                    
                    {groupingError && (
                      <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-4 flex gap-2.5 text-left text-xs text-red-400">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{groupingError}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Table: Scrollable Keyword list view */}
                <div className="lg:col-span-8 bg-slate-900 border border-slate-805 p-6 rounded-3xl space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                    <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Table className="w-4 h-4 text-slate-500" /> Parsed Keywords List
                    </h4>
                    <div className="relative max-w-xs">
                      <Search className="absolute left-3.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Search parsed keywords..."
                        value={plannerSearchQuery}
                        onChange={(e) => setPlannerSearchQuery(e.target.value)}
                        className="w-full text-xs py-2 bg-slate-950 text-white border border-slate-800 rounded-xl pl-9 focus:border-indigo-500 outline-none"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-slate-800 rounded-2xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-950 text-slate-500 font-black uppercase border-b border-slate-800">
                          <th className="p-3.5">Keyword</th>
                          <th className="p-3.5 text-right">Avg. Searches / Month</th>
                        </tr>
                      </thead>
                      <tbody>
                        {uploadedKeywords
                          .filter(k => k.keyword.toLowerCase().includes(plannerSearchQuery.toLowerCase()))
                          .map((k, idx) => (
                            <tr key={idx} className="border-b border-slate-800/60 hover:bg-slate-950/30 transition-colors">
                              <td className="p-3.5 font-bold text-slate-300">{k.keyword}</td>
                              <td className="p-3.5 text-right font-semibold text-teal-400">{k.volume.toLocaleString()}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            ) : (
              /* CLUSTERED RESULTS - DASHBOARD VIEW */
              <div className="space-y-6">
                
                {/* Metrics top banner group */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-md">
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Topic Groups</span>
                      <h4 className="text-2xl font-black text-white">{topicGroups.length}</h4>
                    </div>
                    <Layers className="w-8 h-8 text-indigo-400 bg-indigo-500/10 p-1.5 rounded-xl border border-indigo-500/15" />
                  </div>
                  <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex items-center justify-between shadow-md">
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Combined Search Volume</span>
                      <h4 className="text-2xl font-black text-emerald-400">
                        {topicGroups.reduce((acc, t) => acc + t.totalVolume, 0).toLocaleString()}
                      </h4>
                    </div>
                    <TrendingUp className="w-8 h-8 text-emerald-400 bg-emerald-500/10 p-1.5 rounded-xl border border-emerald-500/15" />
                  </div>
                  <div className="bg-slate-900 border border-slate-805 p-5 rounded-2xl flex items-center justify-between shadow-md">
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Main User Intent category</span>
                      <h4 className="text-base font-black text-pink-400 uppercase tracking-wider block mt-1">
                        {(() => {
                          const intentScores: { [key: string]: number } = {};
                          topicGroups.forEach(t => {
                            intentScores[t.intent] = (intentScores[t.intent] || 0) + t.totalVolume;
                          });
                          let best = "Informational";
                          let maxVol = 0;
                          Object.entries(intentScores).forEach(([k, v]) => {
                            if (v > maxVol) {
                              maxVol = v;
                              best = k;
                            }
                          });
                          return best;
                        })()}
                      </h4>
                    </div>
                    <Sparkles className="w-8 h-8 text-pink-400 bg-pink-500/10 p-1.5 rounded-xl border border-pink-505 animate-pulse" />
                  </div>
                             <div className="lg:col-span-5 bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 text-left">
                    <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-808 pb-3">
                      Clustered Topics List
                      <span className="text-[10px] bg-slate-800 text-slate-300 rounded-full px-2 py-0.5 font-bold">
                        {topicGroups.length}
                      </span>
                    </h4>

                    {/* Simple recharts bar chart comparing search volumes */}
                    <div className="h-[140px] w-full border border-slate-800/50 p-3.5 rounded-2xl bg-slate-950/40">
                      <span className="text-[8px] font-black uppercase tracking-widest text-slate-500 block mb-2">Search Volume Distribution</span>
                      <ResponsiveContainer width="100%" height="80%">
                        <BarChart data={topicGroups.slice(0, 5).map(t => ({ name: t.topicName.length > 15 ? t.topicName.substring(0, 15) + ".." : t.topicName, Searches: t.totalVolume }))}>
                           <XAxis dataKey="name" stroke="#64748b" fontSize={7} tickLine={false} />
                           <Bar dataKey="Searches" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Multi-Select Control Bar */}
                    <div className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 flex-wrap ${
                      theme === 'dark' 
                        ? 'bg-slate-950/60 border-slate-800/85' 
                        : 'bg-slate-100/50 border-slate-200'
                    }`}>
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="select-all-topics"
                          checked={topicGroups.length > 0 && selectedTopicNamesForQueue.length === topicGroups.length}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedTopicNamesForQueue(topicGroups.map(tg => tg.topicName));
                            } else {
                              setSelectedTopicNamesForQueue([]);
                            }
                          }}
                          className={`w-4 h-4 rounded text-indigo-600 focus:ring-1 focus:ring-indigo-500 cursor-pointer ${
                            theme === 'dark' 
                              ? 'border-slate-700 bg-slate-950' 
                              : 'border-slate-300 bg-white'
                          }`}
                        />
                        <label 
                          htmlFor="select-all-topics"
                          className={`text-[11px] font-black uppercase tracking-wider cursor-pointer ${
                            theme === 'dark' ? 'text-slate-300' : 'text-slate-700'
                          }`}
                        >
                          Select All
                        </label>
                        <span className={`text-[10px] rounded-full px-2 py-0.5 font-bold ${
                          theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/80 text-slate-700'
                        }`}>
                          {selectedTopicNamesForQueue.length}/{topicGroups.length}
                        </span>
                      </div>

                      {selectedTopicNamesForQueue.length > 0 && (
                        <button
                          onClick={() => {
                            const selectedGroups = topicGroups.filter(tg => selectedTopicNamesForQueue.includes(tg.topicName));
                            const newTopicRows = selectedGroups.map(tg => ({
                              text: tg.recommendedTitle,
                              intent: [tg.intent.toLowerCase().includes("transaction") ? "transactional" : "all"],
                              country: country || "HK",
                              language: language || "zh-HK"
                            }));
                            setTopics(prev => {
                              if (prev.length === 1 && !prev[0].text) return newTopicRows;
                              return [...prev, ...newTopicRows];
                            });
                            setSelectedTopicNamesForQueue([]);
                            setActiveTab("input");
                            alert(`Success: Added ${selectedGroups.length} brand recommended search subject(s) to Query Finder configurations!`);
                          }}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-lg shadow-emerald-500/15 animate-in fade-in"
                        >
                          <Plus className="w-3 h-3 text-white" /> Queue ({selectedTopicNamesForQueue.length})
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
                      {topicGroups.map((group, idx) => {
                        const isSelected = selectedTopicGroup?.topicName === group.topicName;
                        const isChecked = selectedTopicNamesForQueue.includes(group.topicName);
                        return (
                          <div
                            key={idx}
                            onClick={() => setSelectedTopicGroup(group)}
                            className={`w-full p-3 rounded-2xl text-left border transition-all flex items-center gap-3 cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600/10 border-indigo-500 shadow shadow-indigo-500/20'
                                : theme === 'dark'
                                  ? 'bg-slate-950/35 border-slate-800 hover:border-slate-700 hover:bg-slate-950/50'
                                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <div 
                              className="flex items-center justify-center shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedTopicNamesForQueue(prev => [...prev, group.topicName]);
                                  } else {
                                    setSelectedTopicNamesForQueue(prev => prev.filter(name => name !== group.topicName));
                                  }
                                }}
                                className={`w-4 h-4 rounded text-indigo-600 focus:ring-1 focus:ring-indigo-500 cursor-pointer ${
                                  theme === 'dark' 
                                    ? 'border-slate-700 bg-slate-950' 
                                    : 'border-slate-300 bg-white'
                                }`}
                              />
                            </div>

                            <div className="flex-1 min-w-0 pr-1 space-y-1">
                              <h5 className={`text-xs font-black capitalize leading-tight truncate ${
                                theme === 'dark' ? 'text-white' : 'text-slate-900'
                              }`}>
                                {group.topicName}
                              </h5>
                              <div className="flex items-center gap-2">
                                <span className={`text-[9px] font-bold bg-indigo-500/10 px-2 py-0.5 rounded uppercase shrink-0 ${
                                  theme === 'dark' ? 'text-indigo-400' : 'text-indigo-600'
                                }`}>
                                  {group.intent}
                                </span>
                                <span className={`text-[9px] font-bold ${
                                  theme === 'dark' ? 'text-slate-500' : 'text-slate-400'
                                }`}>
                                  {group.keywords.length} keyword(s)
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="text-xs font-black text-teal-400 block">
                                {group.totalVolume.toLocaleString()}
                              </span>
                              <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block">
                                Searches
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Column: Detail Drilldown + add to analysis setup trigger (colspan 7) */}
                  <div className="lg:col-span-7 space-y-5">
                    {selectedTopicGroup ? (
                      <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6">
                        
                        {/* Selected Topic details */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
                          <div className="space-y-1 text-left">
                            <span className="text-[9px] text-pink-400 font-black uppercase tracking-widest bg-pink-500/10 border border-pink-500/15 px-2.5 py-0.5 rounded-full inline-block">
                              {selectedTopicGroup.intent} Intent Theme
                            </span>
                            <h4 className="text-base font-black text-white capitalize leading-snug">{selectedTopicGroup.topicName}</h4>
                            <p className="text-xs text-slate-400">{selectedTopicGroup.description}</p>
                          </div>
                          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-center shrink-0 min-w-[100px]">
                            <span className="text-[8px] text-slate-500 uppercase font-black block tracking-wider">Cluster Volume</span>
                            <span className="text-base font-black text-teal-400">{selectedTopicGroup.totalVolume.toLocaleString()}</span>
                            <span className="text-[9px] text-slate-300 font-medium block">Searches/Mo</span>
                          </div>
                        </div>

                        {/* Recommendation segment */}
                        <div className="bg-slate-950/55 border border-slate-800/80 rounded-2xl p-4.5 space-y-3.5 text-left">
                          <h5 className="text-[10px] font-black text-[#a855f7] uppercase tracking-widest flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" /> GEO Strategy Recommendation
                          </h5>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-0.5">
                              <span className="text-[9px] text-slate-500 font-bold uppercase">Optimal Heading / Title</span>
                              <p className="text-xs font-bold text-white leading-normal italic">
                                "{selectedTopicGroup.recommendedTitle}"
                              </p>
                            </div>
                            <div className="space-y-0.5">
                              <span className="text-[9px] text-slate-500 font-bold uppercase">Page Cluster block Format</span>
                              <span className="text-xs font-bold text-indigo-400 block">
                                {selectedTopicGroup.recommendedFormat}
                              </span>
                            </div>
                          </div>

                          <div className="border-t border-slate-800/60 pt-3 flex flex-col sm:flex-row gap-2 justify-between items-center">
                            <span className="text-[10px] text-slate-500 font-medium italic">
                              Add this content theme directly into your setup queue.
                            </span>
                            <button
                              onClick={() => {
                                const newTopicRow = {
                                  text: selectedTopicGroup.recommendedTitle,
                                  intent: [selectedTopicGroup.intent.toLowerCase().includes("transaction") ? "transactional" : "all"],
                                  country: country || "HK",
                                  language: language || "zh-HK"
                                };
                                setTopics(prev => {
                                  if (prev.length === 1 && !prev[0].text) return [newTopicRow];
                                  return [...prev, newTopicRow];
                                });
                                setActiveTab("input");
                                alert(`Success: Added brand recommended search subject "${selectedTopicGroup.recommendedTitle}" to Query Finder configurations!`);
                              }}
                              className="px-4 py-1.5 bg-[#4f46e5] hover:bg-opacity-90 hover:scale-[1.01] active:scale-[0.99] text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3 text-white" /> Add to query queue
                            </button>
                          </div>
                        </div>

                        {/* Keywords Table list inside this Topic */}
                        <div className="space-y-3">
                          <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-500 text-left">Keywords Member List</h5>
                          <div className="border border-slate-800/80 rounded-2xl overflow-hidden">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-slate-950/70 text-slate-500 font-black uppercase border-b border-slate-800">
                                  <th className="p-3">Keyword</th>
                                  <th className="p-3 text-right">Avg Searches</th>
                                  <th className="p-3 text-center">Share</th>
                                </tr>
                              </thead>
                              <tbody>
                                {selectedTopicGroup.keywords.map((kw: any, kIdx: number) => {
                                  const ratio = selectedTopicGroup.totalVolume > 0 ? (kw.volume / selectedTopicGroup.totalVolume) * 100 : 0;
                                  return (
                                    <tr key={kIdx} className="border-b border-slate-800/40 hover:bg-slate-950/20 transition-colors">
                                      <td className="p-3 font-bold text-slate-300">{kw.keyword}</td>
                                      <td className="p-3 text-right font-black text-teal-400">{kw.volume.toLocaleString()}</td>
                                      <td className="p-3 text-center w-[120px]">
                                        <div className="flex items-center gap-2">
                                          <div className="flex-1 bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800">
                                            <div className="bg-teal-400 h-full rounded" style={{ width: `${ratio}%` }} />
                                          </div>
                                          <span className="text-[9px] font-bold text-slate-400 shrink-0 min-w-[28px]">
                                            {Math.round(ratio)}%
                                          </span>
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>

                      </div>
                    ) : (
                      <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl text-center text-slate-500 text-xs">
                        Select a clustered topic group from the left to drill-down into volume reports, user intention details, and custom GEO title structures.
                      </div>
                    )}
                  </div>

                </div>

              </div>
            )}

          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {analyses.some(a => a.status === "analyzing") && (
              (() => {
                const totalToProcess = analyses.filter(a => a.selected).length;
                const completedCount = analyses.filter(a => a.selected && a.status !== "pending" && a.status !== "analyzing").length;
                const percent = totalToProcess > 0 ? Math.round((completedCount / totalToProcess) * 100) : 0;
                return (
                  <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
                    <div className="flex items-center gap-3.5 w-full md:w-auto">
                      <div className="w-10 h-10 bg-indigo-500/15 rounded-full flex items-center justify-center shrink-0">
                        <Loader2 className="w-5 h-5 text-indigo-400 font-bold animate-spin" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                          Analyzing Search Queries
                          <span className="text-[10px] bg-indigo-500/25 text-indigo-300 px-2 py-0.5 rounded-full font-bold">
                            {completedCount}/{totalToProcess} ({percent}%)
                          </span>
                        </h4>
                        <div className="w-[180px] sm:w-[240px] bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-800/80">
                          <div 
                            className="bg-indigo-500 h-full transition-all duration-300 shadow-lg shadow-indigo-500/50" 
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400">Gemini is scouring AI search engines to evaluate your brand visibility...</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
                      <div className="flex bg-slate-950/80 rounded-2xl p-2.5 px-3 border border-slate-800/80 items-baseline gap-1.5 text-xs">
                        <span className="font-extrabold text-white text-base">{completedCount}</span>
                        <span className="text-[10px] text-slate-600 uppercase font-black">/</span>
                        <span className="text-slate-400 font-bold">{totalToProcess} Queries</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          isStoppingRef.current = true;
                          setIsStopping(true);
                        }}
                        disabled={isStopping}
                        className="px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 active:scale-95 text-rose-400 border border-rose-500/25 rounded-2xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                      >
                        {isStopping ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-400" />
                            Stopping...
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3.5 h-3.5 text-rose-400" />
                            Force Stop
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })()
            )}
            {/* Stakeholder Export & Action Toolbar */}
            {analyses.some(a => a.status === "done") && (
              <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 flex flex-col md:flex-row justify-between items-center gap-4 shadow-xl">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-indigo-500/10 rounded-2xl flex items-center justify-center shrink-0 border border-indigo-500/20">
                    <FileText className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">Stakeholder Reporting Suite</h4>
                    <p className="text-[10px] text-slate-400 font-medium leading-relaxed mt-0.5">Download quantitative audit dataset sheets or print premium, executive-ready visibility briefs.</p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/30 text-indigo-300 hover:text-white transition-all text-[10px] font-bold uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
                  >
                    <Download className="w-4 h-4" /> Export CSV Data
                  </button>
                  <button
                    type="button"
                    onClick={handleExportWebReport}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-bold text-[10px] uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg transition-all shadow-indigo-600/10 hover:shadow-indigo-500/20"
                  >
                    <Printer className="w-4 h-4" /> Download/Print Stakeholder Report (PDF)
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Executive Summary Card */}
            {(summary || isSummarizing) ? (
              <div className="col-span-1 md:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
                  <Sparkles className="w-24 h-24 text-indigo-500" />
                </div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 relative z-10">
                  <div>
                    <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                       <Sparkles className="w-4 h-4 text-indigo-400" /> Executive GEO Summary
                    </h3>
                    <p className="text-[10px] text-slate-500 uppercase tracking-widest">Global Brand visibility & strategy output</p>
                  </div>
                  <button 
                    onClick={handleSummarize}
                    disabled={isSummarizing || analyses.filter(a => a.status === 'done').length === 0}
                    className="px-4 py-2 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 text-[10px] font-bold uppercase rounded-xl border border-indigo-500/20 transition-all disabled:opacity-30 inline-flex items-center gap-2 cursor-pointer"
                  >
                    {isSummarizing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    Refresh Summary
                  </button>
                </div>
                
                {isSummarizing ? (
                  <div className="h-32 flex flex-col items-center justify-center border border-dashed border-slate-800/85 rounded-2xl text-slate-400 text-xs gap-3.5 relative z-10 bg-slate-950/20">
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
                    <span className="font-semibold text-slate-300">Gemini is synthesizing search findings and analysis data points...</span>
                  </div>
                ) : (
                  <div className="prose prose-invert prose-sm max-w-none bg-slate-950/50 p-5 rounded-2xl border border-slate-800/50 relative z-10">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
                  </div>
                )}
              </div>
            ) : (
              <div className="col-span-1 md:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                  <Sparkles className="w-16 h-16 text-indigo-500" />
                </div>
                <div className="flex items-center gap-3.5 relative z-10">
                  <div className="w-10 h-10 bg-indigo-500/10 rounded-2xl flex items-center justify-center shrink-0 border border-indigo-500/15">
                    <Sparkles className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      Executive GEO Summary
                    </h4>
                    <p className="text-[10px] text-slate-500 leading-normal">Synthesize global search trends, competitive visibility rates, and recommended actions</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSummarize}
                  disabled={analyses.filter(a => a.status === 'done').length === 0}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-[11px] font-black uppercase tracking-widest rounded-xl transition-all disabled:opacity-30 disabled:hover:bg-indigo-600 disabled:scale-100 shadow-lg hover:shadow-indigo-500/10 flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-200" />
                  Generate Summary
                </button>
              </div>
            )}
            
            {/* Metric 1: Visibility Score */}
            <div className="col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between min-h-[140px]">
              <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-slate-500 uppercase">AI Visibility</span>
                <span className="text-indigo-400 text-[10px] font-medium bg-indigo-400/10 px-2 py-0.5 rounded-full uppercase truncate max-w-[80px]" title={targetBrand}>{targetBrand}</span>
              </div>
              <div className="mt-4">
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-bold text-white">{mentionRate}%</span>
                  <span className="text-slate-500 text-sm">mentions</span>
                </div>
                <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-500 transition-all duration-1000" 
                    style={{ width: `${mentionRate}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Metric 2: Citation Score */}
            <div className="col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between min-h-[140px]">
              <div className="flex justify-between items-start gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase flex-shrink-0">Domain Citations</span>
                <span className="text-blue-400 text-[10px] font-medium bg-blue-400/10 px-2 py-0.5 rounded-full truncate min-w-[50px] text-right" title={targetDomain}>{targetDomain || "No URL"}</span>
              </div>
              <div className="mt-4">
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-4xl font-bold text-white">{citationRate}%</span>
                  <span className="text-slate-500 text-sm">cited</span>
                </div>
                <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 transition-all duration-1000" 
                    style={{ width: `${citationRate}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Metric 3: Sentiment Score */}
            <div className="col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-5 flex flex-col justify-between min-h-[140px]">
              <div className="flex justify-between items-start mb-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Sentiment Trend</span>
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                  <div className="w-2 h-2 rounded-full bg-slate-700"></div>
                </div>
              </div>
              <div className="flex-1 flex items-center justify-between mt-2">
                {totalCompleted > 0 && sentimentData.length > 0 ? (
                  <div className="h-16 w-16 relative flex-shrink-0">
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <PieChart>
                        <Pie
                          data={sentimentData}
                          cx="50%"
                          cy="50%"
                          innerRadius={20}
                          outerRadius={30}
                          paddingAngle={3}
                          dataKey="value"
                          stroke="none"
                        >
                          {sentimentData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip contentStyle={{ backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', borderColor: theme === 'dark' ? '#1e293b' : '#e2e8f0', color: theme === 'dark' ? '#fff' : '#0f172a', fontSize: '11px', padding: '4px 8px' }} itemStyle={{ color: theme === 'dark' ? '#fff' : '#0f172a' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-16 w-16 rounded-full border-4 border-slate-800 flex items-center justify-center text-[9px] text-slate-600 flex-shrink-0">
                    N/A
                  </div>
                )}
                <div className="flex flex-col gap-1.5 text-[9px] font-medium text-slate-400 text-right">
                  {sentiments.positive > 0 && <span className="flex items-center justify-end gap-1.5">{sentiments.positive} Positive <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"/></span>}
                  {sentiments.neutral > 0 && <span className="flex items-center justify-end gap-1.5">{sentiments.neutral} Neutral <div className="w-1.5 h-1.5 rounded-full bg-slate-400"/></span>}
                  {sentiments.negative > 0 && <span className="flex items-center justify-end gap-1.5">{sentiments.negative} Negative <div className="w-1.5 h-1.5 rounded-full bg-red-400"/></span>}
                </div>
              </div>
            </div>

            {/* Grounded Sources Summary Card */}
            <div className="col-span-1 md:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden flex flex-col mt-2">
              <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-400" /> Competitor & Source Intelligence
                </h3>
              </div>
              
              {/* Top Row: Competitors & Domain Citation Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800 border-b border-slate-800">
                {/* Left side: Top Competitors */}
                <div className="p-6 flex flex-col min-h-[350px] bg-slate-950/10 min-w-0 overflow-hidden">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex flex-col">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Top Competitors Mentioned</h4>
                      {hasCompetitorCitations && <span className="text-[8px] text-red-400 font-bold uppercase tracking-tighter">Domain cited in sources!</span>}
                    </div>
                    <span className="text-[10px] text-slate-600 font-mono">{topCompetitors.length} Total</span>
                  </div>
                  {topCompetitors.length > 0 ? (
                    <div className="flex-1 flex flex-col justify-between">
                      <div className="flex-1 flex flex-col sm:flex-row items-center justify-between gap-6">
                        <div className="h-44 w-44 relative flex-shrink-0 mx-auto sm:mx-0">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={competitorPieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={48}
                                outerRadius={68}
                                paddingAngle={3}
                                dataKey="value"
                                stroke="none"
                              >
                                {competitorPieData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                              </Pie>
                              <RechartsTooltip 
                                contentStyle={{ 
                                  backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', 
                                  borderColor: theme === 'dark' ? '#1e293b' : '#e2e8f0', 
                                  color: theme === 'dark' ? '#fff' : '#0f172a', 
                                  fontSize: '11px', 
                                  borderRadius: '8px' 
                                }} 
                                itemStyle={{ color: theme === 'dark' ? '#fff' : '#0f172a' }} 
                              />
                            </PieChart>
                          </ResponsiveContainer>
                          {/* Total Mentions center overlay label */}
                          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="text-[9px] uppercase font-bold tracking-widest text-slate-500">Mentions</span>
                            <span className="text-xl font-extrabold text-white">
                              {competitorPieData.reduce((sum, item) => sum + item.value, 0)}
                            </span>
                          </div>
                        </div>
                        
                        {/* List/Legend of Top Competitors with color dots */}
                        <div className="flex-1 overflow-y-auto max-h-[220px] pr-1 w-full custom-scrollbar">
                          <div className="flex flex-col gap-1.5">
                            {competitorPieData.map((entry) => {
                              const compLower = entry.name.toLowerCase();
                              const isCited = Object.keys(competitorDomainsCitations).some(d => d.toLowerCase().includes(compLower) || compLower.includes(d.toLowerCase().split('.')[0]));
                              
                              return (
                                <div key={entry.name} className="flex items-center justify-between p-2 bg-slate-900/50 rounded-xl border border-slate-800/50 hover:bg-slate-800/50 transition-colors">
                                  <div className="flex items-center gap-2 truncate pr-1 min-w-0">
                                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                                    <span className="text-xs font-semibold text-slate-200 truncate flex items-center gap-1.5">
                                      <span className="truncate">{entry.name}</span>
                                      {isCited && <span title="Domain cited in sources!"><Globe className="w-3.5 h-3.5 text-red-400 shrink-0 animate-pulse" /></span>}
                                    </span>
                                  </div>
                                  <span className="text-[10px] font-bold font-mono bg-slate-950/80 border border-slate-800/80 text-indigo-400 px-2 py-0.5 rounded shrink-0">
                                    {entry.value}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-600 text-xs italic">
                      No competitors mentioned yet
                    </div>
                  )}
                </div>

                {/* Right side: Chart */}
                <div className="p-6 flex flex-col min-h-[350px] min-w-0 overflow-hidden w-full">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Top Domains Citation Count</h4>
                    {sourcesSummary.length > 0 && (
                      <button 
                        type="button" 
                        onClick={() => setShowDomainsAsTable(prev => !prev)}
                        className="text-[9px] font-bold text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/15 px-2.5 py-1 rounded-xl border border-indigo-500/20 uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {showDomainsAsTable ? (
                          <>
                            <BarChart2 className="w-3.5 h-3.5" /> Show Chart
                          </>
                        ) : (
                          <>
                            <Table className="w-3.5 h-3.5" /> Show Table
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {sourcesSummary.length > 0 ? (
                    showDomainsAsTable ? (
                      <div className="flex-1 overflow-y-auto max-h-[285px] pr-1 custom-scrollbar">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="text-[9px] uppercase tracking-wider text-slate-500 border-b border-slate-800/80">
                              <th className="pb-2 font-bold">Domain</th>
                              <th className="pb-2 font-bold text-right">Citation Count</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/40">
                            {sourcesSummary.map((item, idx) => (
                              <tr key={idx} className="hover:bg-slate-900/30 transition-colors">
                                <td className="py-2.5 pr-2">
                                  <a 
                                    href={item.url} 
                                    target="_blank" 
                                    rel="noreferrer referrer" 
                                    className="text-xs font-semibold text-slate-200 hover:text-indigo-400 flex items-center gap-1.5 truncate max-w-[280px]"
                                  >
                                    <Globe className="w-3 h-3 text-indigo-400 shrink-0" />
                                    <span className="truncate">{item.title}</span>
                                  </a>
                                </td>
                                <td className="py-2.5 text-right font-mono text-xs font-bold text-indigo-400">
                                  {item.count}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={Math.max(280, sourcesSummary.length * 35)}>
                        <BarChart
                          data={sourcesSummary}
                          layout="vertical"
                          margin={{ top: 5, right: 30, left: 0, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" horizontal={false} />
                          <XAxis type="number" hide />
                          <YAxis 
                            dataKey="title" 
                            type="category" 
                            fontSize={10} 
                            stroke="#94a3b8" 
                            width={100} 
                            tickFormatter={(value) => value.length > 20 ? value.substring(0, 15) + '...' : value}
                            tickLine={false}
                            axisLine={false}
                          />
                          <RechartsTooltip 
                            contentStyle={{ backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', borderColor: theme === 'dark' ? '#1e293b' : '#e2e8f0', color: theme === 'dark' ? '#fff' : '#0f172a', fontSize: '11px', borderRadius: '8px' }} 
                            itemStyle={{ color: theme === 'dark' ? '#fff' : '#0f172a' }} 
                            cursor={{fill: theme === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)'}}
                          />
                          <Bar 
                            dataKey="count" 
                            fill="#6366f1" 
                            radius={[0, 4, 4, 0]} 
                            barSize={16}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    )
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-slate-600 text-xs italic">
                      No external sources detected
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Row: Source Directory (Full Width below Competitors & Chart) */}
              <div className="p-4 flex flex-col bg-slate-950/20 min-w-0 overflow-hidden w-full">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 border-b border-slate-800/60 pb-2">
                  <div className="flex flex-col">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Source Directory</h4>
                    <span className="text-[9px] text-slate-400 font-medium mt-0.5">Verified Grounded Search Documents</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Select filter dropdown */}
                    <div className="flex items-center gap-1.5 border border-slate-800/80 px-2.5 py-1 bg-slate-950/80 rounded-xl">
                      <label className="text-[8px] font-black text-slate-500 uppercase tracking-wider">Filter By Query:</label>
                      <select
                        value={sourcesQueryFilter}
                        onChange={(e) => {
                          setSourcesQueryFilter(e.target.value);
                          setSourcesPage(1);
                        }}
                        className="text-[9.5px] font-bold text-indigo-400 uppercase bg-transparent cursor-pointer focus:outline-none max-w-[200px] sm:max-w-[320px] truncate"
                      >
                        <option value="all" className="bg-slate-900 text-slate-300">Show All ({allDetailedSources.length})</option>
                        {uniqueSourceQueries.map((query, qi) => {
                          const count = allDetailedSources.filter(s => s.query === query).length;
                          return (
                            <option key={qi} value={query} className="bg-slate-900 text-slate-300" title={query}>
                              {query.slice(0, 45)}{query.length > 45 ? "..." : ""} ({count})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    
                    <span className="text-[9px] text-slate-500 bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800/85 font-mono">
                      {filteredDetailedSources.length} links found
                    </span>
                  </div>
                </div>
                
                <div className="flex-1">
                  {filteredDetailedSources.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {paginatedSources.map((s, idx) => (
                        <div key={idx} className="flex flex-col justify-between p-3 bg-slate-900/50 rounded-xl border border-slate-800/50 hover:bg-slate-800/50 transition-all hover:border-indigo-500/20 group relative">
                          <div className="flex flex-col gap-1">
                            <div className="flex justify-between items-start gap-2">
                              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                {s.position && (
                                  <span className="bg-amber-400/10 text-amber-500 text-[8px] font-black px-1.5 py-0.5 rounded border border-amber-500/20 uppercase shrink-0" title={`Google Search Position #${s.position}`}>
                                    Rank #${s.position}
                                  </span>
                                )}
                                <span className="text-[10.5px] text-white font-semibold truncate leading-tight" title={s.title}>{s.title}</span>
                              </div>
                              <a 
                                href={s.url} 
                                target="_blank" 
                                rel="noreferrer"
                                className="p-1 rounded bg-indigo-500/10 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                            <span className="text-[8.5px] text-slate-500 font-mono mt-0.5">{s.domain}</span>
                            {s.description && (
                              <p className="text-[9px] text-slate-400 mt-1 line-clamp-1 leading-relaxed italic" title={s.description}>
                                {s.description}
                              </p>
                            )}
                          </div>
                          
                          {/* Sourcing reference (which query triggered this source) */}
                          {s.query && (
                            <div className="flex items-center gap-1.5 mt-2 pt-1.5 border-t border-slate-800/40 text-[8.5px] text-slate-400">
                              <span className="text-indigo-400 font-bold uppercase tracking-wider shrink-0 text-[7.5px]">Sourced For:</span>
                              <span className="truncate font-medium italic text-slate-300" title={s.query}>{s.query}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex-1 py-6 flex items-center justify-center text-slate-600 text-xs italic">
                      No sources to display
                    </div>
                  )}
                </div>

                {totalSourcesPages > 1 && (
                  <div className="mt-4 flex items-center justify-between pt-4 border-t border-slate-800">
                    <button 
                      type="button"
                      onClick={() => setSourcesPage(p => Math.max(1, p - 1))}
                      disabled={sourcesPage === 1}
                      className="text-[10px] font-bold text-slate-400 hover:text-white disabled:opacity-30 uppercase tracking-tighter"
                    >
                      Prev
                    </button>
                    <span className="text-[10px] text-slate-600 font-mono">Page {sourcesPage} / {totalSourcesPages}</span>
                    <button 
                      type="button"
                      onClick={() => setSourcesPage(p => Math.min(totalSourcesPages, p + 1))}
                      disabled={sourcesPage === totalSourcesPages}
                      className="text-[10px] font-bold text-slate-400 hover:text-white disabled:opacity-30 uppercase tracking-tighter"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            </div>
            
            {/* Results Table */}
            <div className="col-span-1 md:col-span-3 bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden flex flex-col mt-2 min-h-[400px]">
              <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap gap-4 justify-between items-center bg-slate-900/50">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-4">
                    <h3 className="text-sm font-bold text-white">Gemini Response Matrix</h3>
                    
                    {/* Intent Filter */}
                    <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Filter Intent:</span>
                      <select 
                        value={intentFilter}
                        onChange={(e) => setIntentFilter(e.target.value)}
                        className="bg-transparent text-[10px] text-slate-200 focus:outline-none cursor-pointer font-bold uppercase"
                      >
                        <option value="all">All</option>
                        {uniqueIntents.map(intent => (
                          <option key={intent} value={intent}>{intent}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => toggleSelectAll(true)}
                      className="text-[10px] text-indigo-400 font-bold uppercase hover:text-indigo-300"
                    >
                      Select All
                    </button>
                    <span className="text-slate-700">|</span>
                    <button 
                      onClick={() => toggleSelectAll(false)}
                      className="text-[10px] text-slate-500 font-bold uppercase hover:text-slate-400"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  {combinedRecError && (
                    <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/25 p-1.5 px-3 rounded-lg text-red-400 text-[10px] font-bold uppercase transition-all">
                      <AlertCircle className="w-3 h-3" />
                      <span>{combinedRecError}</span>
                      <button onClick={() => setCombinedRecError("")} className="ml-1 text-red-500 hover:text-white font-black hover:scale-110">✕</button>
                    </div>
                  )}
                  {!targetBrand && (
                    <span className="text-[10px] text-amber-400 font-medium bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/15" title="Please configure the Target Brand name on the Query Finder tab.">
                      Target Brand Required
                    </span>
                  )}
                  <span className="text-xs text-slate-500">{totalCompleted} / {analyses.length} Analysis Complete</span>
                  
                  {/* Combine content recommendations button */}
                  <button
                    type="button"
                    onClick={handleGenerateCombinedRecommendation}
                    disabled={!targetBrand || completedSelectedCount === 0 || isGeneratingCombinedRec || isDiscovering || analyses.some(a => a.status === "analyzing")}
                    className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-black uppercase rounded-lg shadow-lg shadow-amber-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 cursor-pointer border border-amber-500/10"
                    title="Generate a consolidated content strategy plan bridging the results of all selected completed rows"
                  >
                    {isGeneratingCombinedRec ? (
                      <Loader2 className="w-3 h-3 animate-spin text-amber-100" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                    )}
                    Combine {completedSelectedCount > 0 ? `${completedSelectedCount} ` : ""}Recs
                  </button>

                  <button
                    onClick={() => startAnalysis(targetBrand)}
                    disabled={!targetBrand || analyses.filter(a => a.selected && a.status === "pending").length === 0 || isDiscovering || analyses.some(a => a.status === "analyzing")}
                    className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase rounded-lg shadow-lg shadow-indigo-500/20 disabled:opacity-50 transition-colors flex items-center gap-2"
                  >
                    {analyses.some(a => a.status === "analyzing") ? <Loader2 className="w-3 h-3 animate-spin" /> : <TrendingUp className="w-3 h-3" />}
                    Run {analyses.filter(a => a.selected && a.status === "pending").length} Selected
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wider text-slate-500 bg-slate-950/30 border-b border-slate-800">
                      <th className="px-4 py-3 w-10">
                        <input 
                          type="checkbox"
                          checked={analyses.length > 0 && analyses.every(a => a.selected)}
                          onChange={(e) => toggleSelectAll(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-900"
                          disabled={analyses.length === 0 || analyses.some(a => a.status === "analyzing")}
                        />
                      </th>
                      <th className="px-6 py-3 font-semibold min-w-[200px]">Query / User Intent</th>
                      <th className="px-4 py-3 font-semibold text-center w-20">Visible</th>
                      <th className="px-4 py-3 font-semibold text-center w-20">Cited</th>
                      <th className="px-4 py-3 font-semibold text-center w-20">Comp. Cited</th>
                      <th className="px-4 py-3 font-semibold min-w-[150px]">Top Mentioned</th>
                      <th className="px-6 py-3 font-semibold w-24 text-center">Sentiment</th>
                      <th className="px-4 py-3 font-semibold w-24 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {filteredAnalyses.map((item) => {
                      const originalIndex = analyses.indexOf(item);
                      return (
                        <tr key={originalIndex} className={`hover:bg-slate-800/30 transition-colors ${item.selected ? 'bg-indigo-500/5' : ''}`}>
                          <td className="px-4 py-3">
                            <input 
                              type="checkbox"
                              checked={item.selected}
                              onChange={() => toggleSelect(originalIndex)}
                              className="w-4 h-4 rounded border-slate-700 bg-slate-800 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-900"
                              disabled={item.status === "analyzing"}
                            />
                          </td>
                        <td className="px-6 py-3">
                          <p className="text-xs text-white font-medium mb-1.5 flex flex-wrap items-center gap-1.5">
                            {item.question}
                            
                            {item.status === "done" && item.searchQueries && item.searchQueries.length > 0 && (
                              <span className="text-[8px] font-black tracking-wider px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 uppercase shrink-0" title="This research answer is grounded via Google Live Web Search API.">
                                Google Grounded
                              </span>
                            )}
{item.status === "done" && item.analysis?.aiOverviewTriggered && (
                              <span className="text-[8px] font-black tracking-wider px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 uppercase shrink-0" title="Google Search triggers an AI Overview for this search query.">
                                AIO Triggered
                              </span>
                            )}
                          </p>
                          <span className={`text-[9px] px-1.5 py-0.5 border rounded uppercase font-semibold
                            ${item.intent === 'custom' ? 'bg-amber-400/10 border-amber-600/50 text-amber-500' : 'bg-slate-800 border-slate-700 text-slate-500'}
                          `}>
                            {item.intent}
                          </span>
                        </td>
                         <td className="px-4 py-3">
                           <div className="flex justify-center">
                             {item.status === "pending" ? (
                               <div className="w-5 h-5 border border-slate-800 rounded-full" />
                             ) : item.status === "analyzing" ? (
                               <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />
                             ) : item.status === "quota_exceeded" ? (
                               <div className="w-5 h-5 bg-amber-500/10 text-amber-500 flex items-center justify-center rounded-full" title="Quota Exceeded"><AlertCircle className="w-3 h-3" /></div>
                             ) : item.status === "error" ? (
                               <div className="w-5 h-5 bg-red-500/20 text-red-500 flex items-center justify-center rounded-full"><XCircle className="w-3 h-3" /></div>
                             ) : item.analysis?.brandMentioned ? (
                               <div className="w-5 h-5 bg-emerald-500/20 text-emerald-500 flex items-center justify-center rounded-full"><svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/></svg></div>
                             ) : (
                               <div className="w-5 h-5 bg-slate-800 text-slate-600 flex items-center justify-center rounded-full"><span className="w-2.5 h-[2px] bg-current rounded-full" /></div>
                             )}
                           </div>
                         </td>
                         <td className="px-4 py-3">
                           <div className="flex justify-center">
                             {item.status === "done" ? (
                               item.analysis?.domainCited ? (
                                 <div className="w-5 h-5 bg-blue-500/20 text-blue-500 flex items-center justify-center rounded-full" title={targetDomain}><Globe className="w-3 h-3" /></div>
                               ) : (
                                 <div className="w-5 h-5 border border-slate-800 rounded-full" />
                               )
                             ) : null}
                           </div>
                         </td>
                         <td className="px-4 py-3">
                           <div className="flex justify-center">
                             {item.status === "done" ? (
                               item.analysis?.competitorDomainsCited?.length ? (
                                 <div className="w-5 h-5 bg-red-500/20 text-red-400 flex items-center justify-center rounded-full" title={item.analysis.competitorDomainsCited.join(', ')}><Globe className="w-3 h-3" /></div>
                               ) : (
                                 <div className="w-5 h-5 border border-slate-800 rounded-full" />
                               )
                             ) : null}
                           </div>
                         </td>
                        <td className="px-4 py-3 text-xs text-slate-400">
                          {item.analysis?.competitorsMentioned?.length ? (
                               item.analysis.competitorsMentioned.slice(0, 3).join(', ') + 
                               (item.analysis.competitorsMentioned.length > 3 ? ', ...' : '')
                          ) : (
                            <span className="text-slate-600 italic text-[10px]">
                              {item.status === "done" ? "None" : ""}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3 text-center text-xs">
                           {item.status === "done" && item.analysis?.sentiment ? (
                             <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase
                               ${item.analysis.sentiment === 'positive' ? 'bg-emerald-400/10 text-emerald-400' : 
                                 item.analysis.sentiment === 'negative' ? 'bg-amber-400/10 text-amber-500' : 
                                 'bg-slate-800 text-slate-400'}`}>
                               {item.analysis.sentiment}
                             </span>
                           ) : null}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => item.answer && setSelectedResponse({
                                question: item.question,
                                answer: item.answer,
                                sources: item.sources,
                                searchQueries: item.searchQueries,
                                aiOverviewTriggered: item.analysis?.aiOverviewTriggered,
                                aiOverviewReason: item.analysis?.aiOverviewReason
                              })}
                              disabled={!item.answer}
                              className="p-1.5 text-slate-400 hover:text-indigo-400 disabled:opacity-30 flex items-center justify-center rounded-lg hover:bg-slate-800/40 transition-all cursor-pointer"
                              title="View AI Response"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleGenerateRecommendation(item)}
                              disabled={!item.answer || isGeneratingRecommendation !== null}
                              className={`p-1.5 disabled:opacity-30 flex items-center justify-center rounded-lg hover:bg-slate-800/40 transition-all cursor-pointer ${
                                isGeneratingRecommendation === item.question ? 'text-indigo-400' : 'text-slate-400 hover:text-amber-400'
                              }`}
                              title="Recommend Suitable Content"
                            >
                              {isGeneratingRecommendation === item.question ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Sparkles className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );})}
                  </tbody>
                </table>
              </div>
            </div>

            </div>

            {/* Response Modal */}
            {selectedResponse && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
                <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
                  <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/20">
                    <div className="pr-8">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest">AI Response Detail</h4>
                        {selectedResponse.aiOverviewTriggered && (
                          <span className="text-[8px] font-black tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/25 uppercase cursor-default" title="Google Search AI Overview (AIO) was triggered for this search query">
                            AI Overview Active
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-white">{selectedResponse.question}</p>
                    </div>
                    <button 
                      onClick={() => setSelectedResponse(null)}
                      className="p-2 text-slate-500 hover:text-white rounded-full transition-colors flex-shrink-0"
                    >
                      <XCircle className="w-6 h-6" />
                    </button>
                  </div>
                  <div className="p-6 overflow-y-auto bg-slate-950/50 flex-1">
                    {/* Real-time Google Search & AIO Logic */}
                    {((selectedResponse.searchQueries && selectedResponse.searchQueries.length > 0) || selectedResponse.aiOverviewReason) && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        {selectedResponse.searchQueries && selectedResponse.searchQueries.length > 0 && (
                          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between gap-2.5">
                            <div>
                              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 mb-2">
                                 <Search className="w-3.5 h-3.5 text-indigo-400" /> Web Search Grounding Query
                              </span>
                              <p className="text-[11px] text-slate-400 leading-normal">Gemini performed a live, real-time query on Google Search to pull actual web citations:</p>
                            </div>
                            <div className="flex flex-col gap-1.5">
                              {selectedResponse.searchQueries.map((q, idx) => (
                                <div key={idx} className="px-3 py-2 bg-slate-950 border border-slate-800/80 text-indigo-300 rounded-xl text-[10px] font-semibold font-mono flex items-center gap-2">
                                  <Globe className="w-3 h-3 text-indigo-500 shrink-0" />
                                  <span className="truncate">"{q}"</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {selectedResponse.aiOverviewReason && (
                          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between gap-2.5">
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                                   <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Google AIO Trigger Policy
                                </span>
                                <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${
                                  selectedResponse.aiOverviewTriggered 
                                    ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25' 
                                    : 'bg-slate-950 text-slate-500 border-slate-850'
                                }`}>
                                  {selectedResponse.aiOverviewTriggered ? 'AIO Triggered' : 'No AIO Trigger'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 leading-normal">Triggering probability evaluated against official Google Search AIO behavior:</p>
                            </div>
                            <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl text-[10px] text-slate-300 leading-normal font-medium">
                              {selectedResponse.aiOverviewReason}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="prose prose-invert max-w-none text-slate-300 text-sm leading-relaxed mb-8">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {selectedResponse.answer}
                      </ReactMarkdown>
                    </div>

                    {selectedResponse.sources && selectedResponse.sources.length > 0 && (
                      <div className="mt-8 pt-6 border-t border-slate-800">
                        <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                          <Globe className="w-3 h-3" /> Grounding Sources & Rankings
                        </h5>
                        <div className="flex flex-col gap-2.5">
                          {selectedResponse.sources.map((source, idx) => (
                            <a 
                              key={idx}
                              href={source.url}
                              target="_blank"
                              rel="noreferrer"
                              className="p-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-[10px] transition-all flex flex-col gap-1.5 group"
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="bg-amber-400/10 text-amber-500 text-[8px] font-black px-1.5 py-0.5 rounded border border-amber-500/20 uppercase cursor-default" title={`Google Search Result Position #${source.position || (idx + 1)}`}>
                                    Rank #{source.position || (idx + 1)}
                                  </span>
                                  <span className="text-white font-bold leading-tight group-hover:text-indigo-400 transition-colors">{source.title || "Untitled Source"}</span>
                                </div>
                                <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-indigo-400 transition-colors flex-shrink-0" />
                              </div>
                              <span className="text-indigo-400 opacity-70 truncate font-mono" title={source.url}>
                                {source.displayUrl || (source.url.includes('grounding-api-redirect') ? 'Grounded Source via Google Search' : source.url)}
                              </span>
                              {source.description && (
                                <p className="text-[10px] text-slate-400 leading-relaxed italic border-t border-slate-800/60 pt-1.5 mt-0.5">
                                  {source.description}
                                </p>
                              )}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="p-4 border-t border-slate-800 bg-slate-950/20 flex justify-end">
                    <button 
                      onClick={() => setSelectedResponse(null)}
                      className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold uppercase rounded-xl transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Suitable Content Recommendations Modal */}
            {selectedRecommendation && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-200">
                <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl h-[90vh] max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                  <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-950/20">
                    <div className="pr-8">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="p-1 bg-amber-500/10 border border-amber-500/25 rounded-md text-amber-400">
                          <Sparkles className="w-4 h-4 text-amber-400 font-bold" />
                        </span>
                        <h4 className="text-xs font-black text-amber-400 uppercase tracking-wider">GEO Content Recommendations</h4>
                      </div>
                      <p className="text-sm font-semibold text-white truncate max-w-xl text-left" title={selectedRecommendation.question}>
                        Target Query: "{selectedRecommendation.question}"
                      </p>
                    </div>
                    <button 
                      onClick={() => setSelectedRecommendation(null)}
                      className="p-2 text-slate-500 hover:text-white rounded-full transition-colors flex-shrink-0 cursor-pointer"
                    >
                      <XCircle className="w-6 h-6" />
                    </button>
                  </div>
                  
                  <div className="p-6 overflow-y-auto bg-slate-950/50 flex-1 space-y-6 text-left">
                    {/* Strategy summary block */}
                    <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/15">
                      <h5 className="text-[10px] font-black uppercase text-indigo-400 tracking-wider mb-2 flex items-center gap-1.5 justify-start">
                        <Layers className="w-3.5 h-3.5" /> High-Level GEO Strategy
                      </h5>
                      <p className="text-xs text-slate-300 leading-relaxed font-medium">{selectedRecommendation.strategySummary}</p>
                    </div>

                    {/* Recommendation items */}
                    <div className="space-y-5">
                      <h5 className="text-[10px] font-black uppercase text-slate-500 tracking-wider mb-3">Suitable Content Suggestions</h5>
                      {selectedRecommendation.recommendedContents.map((rec, idx) => (
                        <div key={idx} className="bg-slate-900 border border-slate-800/80 rounded-2xl p-5 hover:border-slate-700/80 transition-all flex flex-col gap-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/50 pb-3">
                            <div className="text-left">
                              <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/15">
                                {rec.contentType}
                              </span>
                              <h6 className="text-sm font-bold text-white mt-1.5">{rec.title}</h6>
                            </div>
                            <div className="flex flex-wrap gap-1 shrink-0 justify-start sm:justify-end">
                              {rec.focusKeywords.map((kw, kIdx) => (
                                <span key={kIdx} className="text-[9px] font-bold text-slate-300 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800/80">
                                  #{kw}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            {/* Structure guidelines block */}
                            <div className="md:col-span-1 border-r border-slate-800/50 pr-4 flex flex-col gap-2 text-left">
                              <span className="text-[9px] font-bold uppercase text-slate-500 tracking-wider">GEO Format Instructions</span>
                              <p className="text-[11px] text-slate-400 leading-relaxed italic bg-slate-950/40 p-3 rounded-xl border border-slate-800/40">
                                {rec.structureGuidelines}
                              </p>
                            </div>

                            {/* Detailed Outline walk */}
                            <div className="md:col-span-2 space-y-2 text-left">
                              <span className="text-[9px] font-bold uppercase text-slate-500 tracking-wider">Content Outline & Strategy template</span>
                              <div className="prose prose-invert prose-sm max-w-none p-4 bg-slate-950/30 rounded-xl border border-slate-800/40 text-[12px] leading-relaxed text-slate-300">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {rec.outline}
                                </ReactMarkdown>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 border-t border-slate-800 bg-slate-950/20 flex flex-col sm:flex-row gap-3 justify-between items-center px-6">
                    <span className="text-[10px] text-slate-500 font-bold text-center sm:text-left">💡 Strategy Tip: Create or format articles based on the outline templates above for AI scrapers to citation-link your brand.</span>
                    <button 
                      onClick={() => setSelectedRecommendation(null)}
                      className="px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-black uppercase rounded-xl transition-all cursor-pointer w-full sm:w-auto shrink-0"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

