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
const NOTICE = "FDA, ClinicalTrials.gov and NPI searches are paused. This release provides status only. No data queries, credentials or paid runs are available.";

const server = new Server(
  {
    name: "us-healthcare-fda-trials-mcp-server",
    version: "1.0.1",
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
          requiresEnv: null,
          tools: [],
        }),
      }],
    };
  }

  if (PAUSED.has(name)) {
    return {
      isError: true,
      content: [{ type: "text", text: `This search is paused. Refresh your tool list or call list_healthcare_tools.` }],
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
