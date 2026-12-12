#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const PAUSED = new Set([
  "search_us_fda_recalls_510k",
  "search_clinical_trials",
  "search_us_npi_healthcare"
]);
const PUBLIC_LINKS = {
  "search_us_fda_recalls_510k": {
    "name": "US FDA",
    "url": "https://minjuuuun.github.io/us-fda-recalls-devices-directory/"
  },
  "search_clinical_trials": {
    "name": "ClinicalTrials.gov",
    "url": "https://minjuuuun.github.io/us-clinical-trials-directory/"
  },
  "search_us_npi_healthcare": {
    "name": "NPI Registry",
    "url": "https://minjuuuun.github.io/us-npi-healthcare-directory/"
  }
};
const NOTICE = "FDA, ClinicalTrials.gov and NPI searches are paused. This release provides status only. No data queries, credentials or paid runs are available.";

const server = new Server(
  {
    name: "us-healthcare-fda-trials-mcp-server",
    version: "1.0.2",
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
          "Show this release’s available data tools and service status. " + NOTICE,
        inputSchema: { type: "object", properties: {} },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;

  if (name === "list_healthcare_tools") {
    return {
      content: [{
        type: "text",
        text: JSON.stringify({
          provider: "kdata-works",
          status: "paused",
          notice: NOTICE,
          publicReferences: PUBLIC_LINKS,
          requiresEnv: null,
          tools: [],
        }),
      }],
    };
  }

  if (PAUSED.has(name)) {
    return {
      isError: true,
      content: [{ type: "text", text: `This search is paused. Public reference for manual lookup (coverage may vary): ${PUBLIC_LINKS[name].url} . Refresh your tool list or call list_healthcare_tools.` }],
    };
  }

  return {
    isError: true,
    content: [{ type: "text", text: `Unknown tool: ${name}` }],
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("Fatal MCP server error:", err);
  process.exit(1);
});
