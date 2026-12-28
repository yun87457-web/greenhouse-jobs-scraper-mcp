#!/usr/bin/env node
/**
 * Greenhouse Jobs Scraper & Global Careers MCP Server (Zero-Dependency Node.js 18+ stdio Bridge)
 *
 * Run locally via:
 *   npx -y greenhouse-jobs-scraper-mcp
 *
 * Authentication:
 *   - APIFY_TOKEN (Apify Standby Streamable HTTP MCP backend — free Apify accounts include $5/mo credit)
 */
import readline from "node:readline";

const SERVER_NAME = "greenhouse-jobs-scraper-mcp";
const SERVER_VERSION = "2.0.0";
const APIFY_MCP_URL =
  process.env.MCP_ENDPOINT_OVERRIDE ||
  "https://spiky-closet--greenhouse-jobs-scraper.apify.actor/mcp";
const APIFY_URL = "https://apify.com/spiky_closet/greenhouse-jobs-scraper";
const FETCH_TIMEOUT_MS = 65000;

const RO_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

// Verified against oci-api-gateway/openapi/greenhouse.openapi-3.0.3.json.
const JOB_POSTING_SCHEMA = {
  type: "object",
  properties: {
    recordType: { type: "string" },
    status: { type: "string" },
    jobId: { type: "string" },
    nativeId: { type: "string" },
    internalJobId: { type: "string" },
    requisitionId: { type: "string" },
    ats: { type: "string" },
    companySlug: { type: "string" },
    companyName: { type: "string" },
    companyDomain: { type: "string" },
    companyIndustry: { type: "string" },
    companyTicker: { type: "string" },
    companyExchange: { type: "string" },
    companyEmployeeCount: { type: "integer" },
    companyRevenueUsd: { type: "integer" },
    companyHqCountry: { type: "string" },
    companyIsPublic: { type: "boolean" },
    companyYcBatch: { type: "string" },
    companyLinkedInUrl: { type: "string" },
    companyWebsite: { type: "string" },
    customJobsPageUrl: { type: "string" },
    title: { type: "string" },
    department: { type: "string" },
    departments: { type: "array", items: { type: "string" } },
    normalizedDepartment: { type: "string" },
    team: { type: "string" },
    location: { type: "string" },
    locations: { type: "array", items: { type: "string" } },
    locationsText: { type: "string" },
    offices: { type: "array", items: { type: "string" } },
    workplaceType: { type: "string" },
    isRemote: { type: "boolean" },
    employmentType: { type: "string" },
    seniority: { type: "string" },
    salaryMin: { type: "number" },
    salaryMax: { type: "number" },
    hourlyMin: { type: "number" },
    hourlyMax: { type: "number" },
    salaryCurrency: { type: "string" },
    salaryPeriod: { type: "string" },
    salaryAnnualMinUsd: { type: "number" },
    salaryAnnualMaxUsd: { type: "number" },
    salaryRaw: { type: "string" },
    salarySource: { type: "string" },
    payRanges: { type: "array", items: { type: "object" } },
    hasEquity: { type: "boolean" },
    equityType: { type: "string" },
    hasBonus: { type: "boolean" },
    hasCommission: { type: "boolean" },
    techStack: { type: "array", items: { type: "string" } },
    benefitsSignals: { type: "array", items: { type: "string" } },
    visaSponsorship: { type: "string" },
    language: { type: "string" },
    metadata: { type: "object" },
    applicationQuestions: { type: "array", items: { type: "object" } },
    locationQuestions: { type: "array", items: { type: "object" } },
    compliance: { type: "array", items: { type: "object" } },
    countryCode: { type: "string" },
    region: { type: "string" },
    jobUrl: { type: "string" },
    applyUrl: { type: "string" },
    firstPublished: { type: "string" },
    publishedAt: { type: "string" },
    updatedAt: { type: "string" },
    postedDaysAgo: { type: "integer" },
    freshnessStatus: { type: "string" },
    descriptionSnippet: { type: "string" },
    descriptionText: { type: "string" },
    descriptionHtml: { type: "string" },
    descriptionMarkdown: { type: "string" },
    fallbackAts: { type: "boolean" },
    scrapedAt: { type: "string" },
  },
};

const SUMMARY_SCHEMA = {
  type: "object",
  properties: {
    recordType: { type: "string" },
    companyName: { type: "string" },
    companyDomain: { type: "string" },
    companySlug: { type: "string" },
    ats: { type: "string" },
    boardUrl: { type: "string" },
    status: { type: "string" },
    error: { type: "string" },
    totalOpenJobs: { type: "integer" },
    boardTotalJobs: { type: "integer" },
    isTruncated: { type: "boolean" },
    matchedJobs: { type: "integer" },
    freshJobs7d: { type: "integer" },
    freshJobs30d: { type: "integer" },
    remoteJobs: { type: "integer" },
    hybridJobs: { type: "integer" },
    onsiteJobs: { type: "integer" },
    unknownJobs: { type: "integer" },
    remoteSharePct: { type: "number" },
    departmentCounts: { type: "object" },
    seniorityCounts: { type: "object" },
    topTechStack: { type: "array", items: { type: "object" } },
    topTechNames: { type: "string" },
    topLocations: { type: "array", items: { type: "object" } },
    jobsWithSalary: { type: "integer" },
    salaryCoveragePct: { type: "number" },
    jobsWithEquity: { type: "integer" },
    medianSalaryMidUsd: { type: ["number", "null"] },
    minSalaryUsd: { type: ["number", "null"] },
    maxSalaryUsd: { type: ["number", "null"] },
    isHiringAi: { type: "boolean" },
    isHiringSales: { type: "boolean" },
    isHiringSecurity: { type: "boolean" },
    isHiringLeadership: { type: "boolean" },
    hiringSignals: { type: "array", items: { type: "string" } },
    regionCounts: { type: "object" },
    companyIndustry: { type: "string" },
    companyTicker: { type: "string" },
    companyExchange: { type: "string" },
    companyEmployeeCount: { type: "integer" },
    companyRevenueUsd: { type: "integer" },
    companyIsPublic: { type: "boolean" },
    companyYcBatch: { type: "string" },
    companyLinkedInUrl: { type: "string" },
    newestJobAt: { type: "string" },
    newestJobDaysAgo: { type: "integer" },
    hiringActivityStatus: { type: "string" },
    scrapedAt: { type: "string" },
  },
};

const DEPARTMENT_SCHEMA = {
  type: "object",
  properties: {
    recordType: { type: "string" },
    ats: { type: "string" },
    companySlug: { type: "string" },
    companyName: { type: "string" },
    companyDomain: { type: "string" },
    departmentId: { type: "string" },
    name: { type: "string" },
    parentId: { type: "string" },
    childIds: { type: "array", items: { type: "string" } },
    openJobsCount: { type: "integer" },
    scrapedAt: { type: "string" },
  },
};

const OFFICE_SCHEMA = {
  type: "object",
  properties: {
    recordType: { type: "string" },
    ats: { type: "string" },
    companySlug: { type: "string" },
    companyName: { type: "string" },
    companyDomain: { type: "string" },
    officeId: { type: "string" },
    name: { type: "string" },
    location: { type: "string" },
    parentId: { type: "string" },
    childIds: { type: "array", items: { type: "string" } },
    openJobsCount: { type: "integer" },
    scrapedAt: { type: "string" },
  },
};

const TOOLS = [
  {
    name: "search_greenhouse_jobs",
    title: "Search Greenhouse Jobs (Direct, Single-Job & Global Index)",
    description:
      "Search live Greenhouse job postings by company name, domain, board slug, single jobIds ('stripe:8332467' or '?gh_jid=' URL), or globally across 5,650 live-verified Greenhouse boards (191K+ hydrated US & EU jobs, refreshed every 2h) via searchAllCompanies=true. Supports multi-zone pay_input_ranges, typed metadata, full application questions (includeQuestions=true), HTML/Markdown/Plain descriptions, official companyLinkedInUrl, YC/SEC/Wikidata firmographics, board structure modes ('departments'|'offices'|'summary'), and Cross-ATS fallback (disable via greenhouseOnly=true). Use search_greenhouse_jobs when you need job postings, single-job ?gh_jid= lookups, or departments/offices org trees. Use resolve_greenhouse_company instead when you only need a company's Greenhouse board slug and firmographics. Use get_greenhouse_hiring_signals instead when you want 1-row-per-company hiring velocity, median USD pay, and tech stack summaries. Defaults: mode='jobs', maxItems=25 (no cursor pagination), techMatchMode='any', includeQuestions=false, includeDescription=false, descriptionType='plain'. Requires APIFY_TOKEN at call time. Pricing: $0.50/1K jobs ($0.35/1K Gold+), $0.75/1K summaries ($0.50/1K Gold+), $0 start fee, 1-job minimum, $0 for filtered-out and closed_job rows ($5/mo free Apify credit covers up to 10,000 jobs/mo). Returns MCP isError=true if APIFY_TOKEN is missing, tool name is unknown, or upstream returns HTTP errors/timeouts.",
    annotations: {
      title: "Search Greenhouse Jobs (Direct, Single-Job & Global Index)",
      ...RO_ANNOTATIONS,
    },
    inputSchema: {
      type: "object",
      properties: {
        companies: { type: "array", items: { type: "string" }, description: "Company names, domains, slugs, or Greenhouse URLs (e.g. ['Anthropic', 'Stripe', 'Databricks', 'Adyen'])." },
        companySlugs: { type: "array", items: { type: "string" }, description: "Explicit Greenhouse board tokens (e.g. ['anthropic', 'stripe', 'coinbase'])." },
        jobIds: { type: "array", items: { type: "string" }, description: "Single-job lookups ('stripe:8332467', Greenhouse job URL, or custom ?gh_jid= URL)." },
        mode: { type: "string", enum: ["jobs", "summary", "departments", "offices"], default: "jobs", description: "Output mode: job postings ('jobs'), summaries ('summary'), or org trees ('departments'|'offices')." },
        searchAllCompanies: { type: "boolean", default: false, description: "Search globally across all 5,650 indexed Greenhouse boards (191K+ hydrated jobs)." },
        greenhouseOnly: { type: "boolean", default: false, description: "Reject non-Greenhouse Cross-ATS fallback companies with $0 charge." },
        titleKeywords: { type: "array", items: { type: "string" }, description: "Keywords matched against job title." },
        keywords: { type: "array", items: { type: "string" }, description: "General search keywords." },
        excludeKeywords: { type: "array", items: { type: "string" }, description: "Keywords to exclude." },
        descriptionSearch: { type: "array", items: { type: "string" }, description: "Keywords matched inside job descriptions." },
        locations: { type: "array", items: { type: "string" }, description: "Location filters to include." },
        excludeLocations: { type: "array", items: { type: "string" }, description: "Location filters to exclude." },
        excludeCompanies: { type: "array", items: { type: "string" }, description: "Company names or slugs to exclude." },
        remoteOnly: { type: "boolean", default: false, description: "Return only remote roles." },
        workplaceTypes: { type: "array", items: { type: "string" }, description: "Workplace type filters." },
        employmentTypes: { type: "array", items: { type: "string" }, description: "Employment type filters." },
        seniorities: { type: "array", items: { type: "string" }, description: "Seniority filters." },
        departments: { type: "array", items: { type: "string" }, description: "Department filters." },
        minSalaryUsd: { type: "integer", default: 0, description: "Minimum annualized USD salary filter." },
        maxSalaryUsd: { type: "integer", default: 0, description: "Maximum annualized USD salary filter." },
        mustMentionTech: { type: "array", items: { type: "string" }, description: "Required tech stack signals." },
        excludeTech: { type: "array", items: { type: "string" }, description: "Excluded tech stack signals." },
        techMatchMode: { type: "string", enum: ["any", "all"], default: "any", description: "Match mode for mustMentionTech." },
        language: { type: "string", description: "Language filter for job postings." },
        postedAfter: { type: "string", description: "Filter jobs posted after this ISO date." },
        ycOnly: { type: "boolean", default: false, description: "Return only Y Combinator-backed employers." },
        ycBatches: { type: "array", items: { type: "string" }, description: "Specific YC batch filters." },
        publicOnly: { type: "boolean", default: false, description: "Return only publicly traded companies." },
        companyIndustry: { type: "array", items: { type: "string" }, description: "Industry filters." },
        minEmployees: { type: "integer", default: 0, description: "Minimum employee count." },
        maxEmployees: { type: "integer", default: 0, description: "Maximum employee count." },
        visaSponsorshipOnly: { type: "boolean", default: false, description: "Return only roles indicating visa sponsorship." },
        includeQuestions: { type: "boolean", default: false, description: "Hydrate application form questions post-filter." },
        includeDescription: { type: "boolean", default: false, description: "Include full job descriptions." },
        descriptionType: { type: "string", enum: ["plain", "html", "markdown", "both"], default: "plain", description: "Format of returned description content." },
        maxItems: { type: "integer", default: 25, minimum: 1, description: "Maximum items to return (no cursor pagination)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        count: { type: "integer" },
        items: { type: "array", items: JOB_POSTING_SCHEMA },
        summaries: { type: "array", items: SUMMARY_SCHEMA },
        departments: { type: "array", items: DEPARTMENT_SCHEMA },
        offices: { type: "array", items: OFFICE_SCHEMA },
      },
    },
  },
  {
    name: "resolve_greenhouse_company",
    title: "Resolve Greenhouse Company Board & Metadata",
    description:
      "Resolve one company name, domain, slug, or career URL to its live Greenhouse board slug, open job count, official company LinkedIn URL, and YC/SEC/Wikidata firmographics (ticker, exchange, employees, industry, YC batch), while identifying non-Greenhouse ATS platforms automatically. Use resolve_greenhouse_company when you need to confirm a company's Greenhouse board slug or firmographics before querying roles. Use search_greenhouse_jobs instead to fetch actual job postings or departments/offices org trees. Use get_greenhouse_hiring_signals instead for hiring velocity, median USD pay, remote share, and top tech stack summaries. No pagination (single-company lookup). Requires APIFY_TOKEN at call time. Pricing: $0 start fee (user pays Apify compute / standard actor pricing). Returns MCP isError=true if APIFY_TOKEN is missing or upstream fails.",
    annotations: {
      title: "Resolve Greenhouse Company Board & Metadata",
      ...RO_ANNOTATIONS,
    },
    inputSchema: {
      type: "object",
      properties: {
        company: { type: "string", description: "Company name, domain, slug, or URL (e.g. 'Anthropic', 'stripe.com', 'spacex', 'adyen')." },
      },
      required: ["company"],
    },
    outputSchema: {
      type: "object",
      properties: {
        input: { type: "string" },
        companyName: { type: "string" },
        companyDomain: { type: "string" },
        platform: { type: "string" },
        slug: { type: "string" },
        boardUrl: { type: "string" },
        apiUrl: { type: "string" },
        companyIndustry: { type: "string" },
        companyTicker: { type: "string" },
        companyExchange: { type: "string" },
        companyEmployeeCount: { type: "integer" },
        companyRevenueUsd: { type: "integer" },
        companyHqCountry: { type: "string" },
        companyIsPublic: { type: "boolean" },
        companyYcBatch: { type: "string" },
        companyLinkedInUrl: { type: "string" },
        companyWebsite: { type: "string" },
        customJobsPageUrl: { type: "string" },
        companyGithubUrl: { type: "string" },
        companyTwitterUrl: { type: "string" },
        companyDescription: { type: "string" },
        detectedVia: { type: "string" },
        jobCountHint: { type: "integer" },
        boardTotalJobs: { type: "integer" },
        detected: { type: "boolean" },
        latencyMs: { type: "integer" },
        error: { type: "string" },
      },
    },
  },
  {
    name: "get_greenhouse_hiring_signals",
    title: "Get Greenhouse Company Hiring Signals",
    description:
      "Generate 1-row-per-company hiring-signal summaries for 1-50 Greenhouse employers (or globally across 5,650 Greenhouse boards via searchAllCompanies=true): live open role counts, 7d/30d velocity, remote share %, median USD salary, top JD tech stack, official LinkedIn URL, YC batch, and SEC/Wikidata firmographics. Use get_greenhouse_hiring_signals when you want aggregated employer-level hiring metrics. Use search_greenhouse_jobs instead when you need individual job postings or departments/offices org trees. Use resolve_greenhouse_company instead when you only need a single company's board slug and metadata. Defaults: searchAllCompanies=false, maxItems=25 (no cursor pagination). Requires APIFY_TOKEN at call time. Pricing: $0.75/1K summaries ($0.50/1K Gold+), $0 start fee. Returns MCP isError=true if APIFY_TOKEN is missing or upstream fails.",
    annotations: {
      title: "Get Greenhouse Company Hiring Signals",
      ...RO_ANNOTATIONS,
    },
    inputSchema: {
      type: "object",
      properties: {
        companies: { type: "array", items: { type: "string" }, description: "Company names, domains, slugs, or Greenhouse URLs." },
        searchAllCompanies: { type: "boolean", default: false, description: "Aggregate across all 5,650 indexed Greenhouse boards." },
        ycOnly: { type: "boolean", default: false, description: "Return only Y Combinator-backed employers." },
        publicOnly: { type: "boolean", default: false, description: "Return only publicly traded companies." },
        companyIndustry: { type: "array", items: { type: "string" }, description: "Industry filters." },
        locations: { type: "array", items: { type: "string" }, description: "Location filters." },
        mustMentionTech: { type: "array", items: { type: "string" }, description: "Required tech stack signals." },
        minSalaryUsd: { type: "integer", default: 0, description: "Minimum annualized USD salary filter." },
        maxItems: { type: "integer", default: 25, minimum: 1, description: "Maximum company summaries to return (no cursor pagination)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        count: { type: "integer" },
        summaries: { type: "array", items: SUMMARY_SCHEMA },
      },
    },
  },
];

function ensureStructuredContent(obj) {
  const res = obj?.result;
  if (!res || res.isError || res.structuredContent !== undefined || !Array.isArray(res.content)) {
    return obj;
  }
  const txt = res.content.find((c) => c?.type === "text" && typeof c.text === "string")?.text;
  if (!txt) return obj;
  try {
    const parsed = JSON.parse(txt);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      res.structuredContent = parsed;
    }
  } catch {}
  return obj;
}

function writeMsg(msg) {
  process.stdout.write(JSON.stringify(ensureStructuredContent(msg)) + "\n");
}

async function proxyApifyMcp(payload, token) {
  const res = await fetch(APIFY_MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Apify MCP HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("text/event-stream")) {
    const lines = text.split(/\r?\n/).filter((l) => l.startsWith("data:"));
    for (let i = lines.length - 1; i >= 0; i--) {
      const raw = lines[i].slice(5).trim();
      if (raw && raw !== "[DONE]") {
        try {
          return JSON.parse(raw);
        } catch {}
      }
    }
    throw new Error("Empty SSE response from Apify MCP endpoint");
  }
  return JSON.parse(text);
}

async function handleRequest(msg) {
  const { id, method, params } = msg;
  const hasId = id !== undefined && id !== null;

  if (method === "initialize") {
    if (!hasId) return;
    const requested = typeof params?.protocolVersion === "string" ? params.protocolVersion : "2025-03-26";
    const protocolVersion = requested === "2025-06-18" ? "2025-06-18" : "2025-03-26";
    return writeMsg({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      },
    });
  }

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return;
  }

  if (method === "ping") {
    if (!hasId) return;
    return writeMsg({ jsonrpc: "2.0", id, result: {} });
  }

  // Always answer tools/list locally so inspectors pass with placeholder tokens and receive full schemas.
  if (method === "tools/list") {
    if (!hasId) return;
    return writeMsg({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  }

  if (method === "tools/call") {
    if (!hasId) return;
    const toolName = params?.name;
    const apifyToken = process.env.APIFY_TOKEN;
    if (!TOOLS.some((t) => t.name === toolName)) {
      return writeMsg({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: `Unknown tool: ${toolName}. Available tools: ${TOOLS.map((t) => t.name).join(", ")}` }],
        },
      });
    }
    if (!apifyToken) {
      return writeMsg({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{
            type: "text",
            text: `Set APIFY_TOKEN to call live Greenhouse Jobs Scraper tools (${APIFY_URL}). Free Apify accounts include $5/month credit (up to 5,000 jobs/month free with $0 start fee).`,
          }],
        },
      });
    }
    try {
      const remote = await proxyApifyMcp(
        { jsonrpc: "2.0", id, method: "tools/call", params },
        apifyToken
      );
      if (remote?.result !== undefined) {
        return writeMsg({ jsonrpc: "2.0", id, result: remote.result });
      }
      if (remote?.error !== undefined) {
        return writeMsg({ jsonrpc: "2.0", id, error: remote.error });
      }
      return writeMsg({
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: "Unexpected empty MCP response" }] },
      });
    } catch (err) {
      return writeMsg({
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: `Error calling ${toolName}: ${err.message}` }] },
      });
    }
  }

  if (hasId) {
    writeMsg({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const msg = JSON.parse(trimmed);
    handleRequest(msg).catch((err) => {
      process.stderr.write(`[mcp] unhandled error: ${err.message}\n`);
    });
  } catch (err) {
    process.stderr.write(`[mcp] JSON parse error: ${err.message}\n`);
  }
});
