#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const APIFY_BASE = "https://api.apify.com/v2";

const ACTOR_TOOLS = [
  {
    "name": "search_us_fda_recalls_510k",
    "actor": "kdata-works~us-fda-recalls-510k-devices-scraper",
    "description": "Search openFDA food, drug and device recalls or 510(k) device decisions by product and date.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "dataset": {
          "title": "FDA dataset",
          "description": "Choose one of three enforcement feeds or the 510(k) device decision feed.",
          "type": "string",
          "enum": [
            "food",
            "drug",
            "device",
            "510k"
          ],
          "default": "food"
        },
        "keyword": {
          "title": "Product keyword",
          "description": "Optional phrase in the recall product description or 510(k) device name.",
          "type": "string"
        },
        "lastDays": {
          "title": "Reports or decisions in the last N days",
          "description": "Inclusive date window, including today or the specified end date. An explicit start date takes precedence.",
          "type": "integer",
          "default": 365,
          "minimum": 1,
          "maximum": 36500
        },
        "dateFrom": {
          "title": "Reports or decisions from",
          "description": "Inclusive date in YYYY-MM-DD format.",
          "type": "string"
        },
        "dateTo": {
          "title": "Reports or decisions to",
          "description": "Inclusive date in YYYY-MM-DD format. Defaults to today.",
          "type": "string"
        },
        "maxItems": {
          "title": "Max results",
          "description": "Stop after this many result rows.",
          "type": "integer",
          "default": 1000,
          "minimum": 1,
          "maximum": 1000000
        }
      }
    }
  },
  {
    "name": "search_clinical_trials",
    "actor": "kdata-works~us-clinical-trials-gov-scraper",
    "description": "Search public ClinicalTrials.gov study listings by condition, sponsor, phase, recruitment status and country.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "condition": {
          "title": "Condition",
          "description": "Disease or condition to search for, e.g. lung cancer.",
          "type": "string"
        },
        "sponsor": {
          "title": "Lead sponsor",
          "description": "Optional organization name or phrase, e.g. AstraZeneca.",
          "type": "string"
        },
        "country": {
          "title": "Study country",
          "description": "Optional registry country name, e.g. United States.",
          "type": "string"
        },
        "phase": {
          "title": "Trial phase",
          "description": "Studies with more than one phase match each of their registered phases.",
          "type": "string",
          "enum": [
            "ANY",
            "PHASE1",
            "PHASE2",
            "PHASE3",
            "PHASE4"
          ],
          "default": "ANY"
        },
        "recruitmentStatus": {
          "title": "Recruitment status",
          "description": "Choose the overall study status.",
          "type": "string",
          "enum": [
            "ANY",
            "NOT_YET_RECRUITING",
            "RECRUITING",
            "ENROLLING_BY_INVITATION",
            "ACTIVE_NOT_RECRUITING",
            "SUSPENDED",
            "TERMINATED",
            "COMPLETED",
            "WITHDRAWN",
            "AVAILABLE",
            "NO_LONGER_AVAILABLE",
            "TEMPORARILY_NOT_AVAILABLE",
            "APPROVED_FOR_MARKETING",
            "WITHHELD",
            "UNKNOWN"
          ],
          "default": "ANY"
        },
        "industryOnly": {
          "title": "Industry lead sponsors only",
          "description": "Limit results to studies whose lead sponsor is classified as industry.",
          "type": "boolean",
          "default": true
        },
        "maxItems": {
          "title": "Max results",
          "description": "Stop after this many result rows.",
          "type": "integer",
          "default": 1000,
          "minimum": 1,
          "maximum": 1000000
        }
      }
    }
  },
  {
    "name": "search_us_npi_healthcare",
    "actor": "kdata-works~npi-healthcare-organizations-scraper",
    "description": "Search the US NPPES NPI Registry for healthcare organizations by specialty, state, city, postal prefix or name.",
    "inputSchema": {
      "type": "object",
      "properties": {
        "taxonomyDescriptions": {
          "title": "Taxonomy (specialty) descriptions",
          "description": "NPPES taxonomy descriptions, e.g. Dentist, Hospital, Clinic/Center. Any of them matches (one query each).",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "states": {
          "title": "States",
          "description": "2-letter US state codes, e.g. CA, DE. A state alone is not a valid search: add a taxonomy, city, postal prefix or name.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "cities": {
          "title": "Cities",
          "description": "e.g. Wilmington. Optional.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "postalPrefixes": {
          "title": "ZIP / postal prefixes",
          "description": "2 to 5 digits, e.g. 902 (all 902xx ZIPs) or 90210. Optional.",
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "organizationNameContains": {
          "title": "Organization name contains",
          "description": "e.g. Dental. Matches the registry's organization name (at least 2 characters).",
          "type": "string"
        },
        "enumeratedAfter": {
          "title": "Enumerated after",
          "description": "Only organizations whose NPI was issued on or after this date (YYYY-MM-DD).",
          "type": "string"
        },
        "updatedAfter": {
          "title": "Last updated after",
          "description": "Only organizations whose registry record was updated on or after this date (YYYY-MM-DD).",
          "type": "string"
        },
        "maxItems": {
          "title": "Max organizations",
          "description": "Stop after this many organizations (you pay per organization).",
          "type": "integer",
          "default": 1000,
          "minimum": 1,
          "maximum": 1000000
        }
      }
    }
  }
];

const TOOL_MAP = new Map(ACTOR_TOOLS.map((t) => [t.name, t]));

const server = new Server(
  {
    name: "us-healthcare-fda-trials-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_healthcare_tools",
        description:
          "List the Apify Actors exposed by this server, their store links, and setup instructions.",
        inputSchema: { type: "object", properties: {} },
      },
      ...ACTOR_TOOLS.map(({ name, description, inputSchema }) => ({
        name,
        description,
        inputSchema,
      })),
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;

  if (name === "list_healthcare_tools") {
    const catalog = ACTOR_TOOLS.map((t) => ({
      tool: t.name,
      actor: t.actor.replace("~", "/"),
      storeUrl: `https://apify.com/${t.actor.replace("~", "/")}`,
      description: t.description,
    }));
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              provider: "kdata-works",
              storefront: "https://apify.com/kdata-works",
              freeTier: "Apify's free plan includes $5/month in platform credits.",
              requiresEnv: "APIFY_TOKEN (get one free at https://console.apify.com/settings/integrations)",
              tools: catalog,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  const def = TOOL_MAP.get(name);
  if (!def) {
    return {
      isError: true,
      content: [{ type: "text", text: `Unknown tool: ${name}` }],
    };
  }

  const token = process.env.APIFY_TOKEN;
  if (!token) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text:
            `Missing APIFY_TOKEN environment variable.\n` +
            `1. Get a free API token ($5/mo free credit) at https://console.apify.com/settings/integrations\n` +
            `2. Set APIFY_TOKEN in your MCP client config.\n` +
            `Actor page: https://apify.com/${def.actor.replace("~", "/")}`,
        },
      ],
    };
  }

  const endpoint = `${APIFY_BASE}/acts/${def.actor}/run-sync-get-dataset-items?format=json&clean=true`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(120000),
    });

    const text = await res.text();
    if (!res.ok) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Apify API error (${res.status}): ${text.slice(0, 1000)}`,
          },
        ],
      };
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }

    const summary = Array.isArray(parsed)
      ? { count: parsed.length, items: parsed.slice(0, 100) }
      : parsed;

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(summary, null, 2),
        },
      ],
    };
  } catch (err) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Request failed for ${def.actor}: ${err instanceof Error ? err.message : String(err)}`,
        },
      ],
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal MCP server error:", err);
  process.exit(1);
});
