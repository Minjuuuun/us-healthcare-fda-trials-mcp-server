# us-healthcare-fda-trials-mcp-server

An open-source **Model Context Protocol (MCP)** server with **3 data tools** powered by [kdata-works on Apify](https://apify.com/kdata-works).

MCP server for FDA recalls and 510(k) device decisions, ClinicalTrials.gov study records, and US NPPES healthcare organizations via Apify.

The Apify free plan includes **$5/month in platform credits**. Actor pricing varies by run. [Apify pricing](https://apify.com/pricing)

## Included MCP Tools

| MCP Tool | Apify Actor | What It Does |
|---|---|---|
| `search_us_fda_recalls_510k` | `kdata-works/us-fda-recalls-510k-devices-scraper` | Search openFDA food, drug and device recalls or 510(k) device decisions by product and date. |
| `search_clinical_trials` | `kdata-works/us-clinical-trials-gov-scraper` | Search public ClinicalTrials.gov study listings by condition, sponsor, phase, recruitment status and country. |
| `search_us_npi_healthcare` | `kdata-works/npi-healthcare-organizations-scraper` | Search the US NPPES NPI Registry for healthcare organizations by specialty, state, city, postal prefix or name. |
| `list_healthcare_tools` | — | Lists tools, Actor store URLs and setup instructions without an API token. |

The Actor's `maxItems` sets the run's result limit. The MCP response includes the returned record count and up to the first 100 records.

For a quick trial, pass the following arguments to `search_us_fda_recalls_510k`.

```json
{
  "dataset": "510k",
  "keyword": "hearing aid",
  "maxItems": 5
}
```

## Quick Start

### 1. Get a free Apify API token
Sign up or log in at [Apify Console → Integrations](https://console.apify.com/settings/integrations) (**$5/month free credit included**).

### 2. Add to Claude Desktop / Cursor / Claude Code

Use a local copy by setting the server command to `node` and its first argument to the absolute path to `index.js`. Run `npm install` in that copy first and set `APIFY_TOKEN` in the client configuration.

Once the GitHub repository is published, you can use this configuration.

```json
{
  "mcpServers": {
    "us-healthcare-fda-trials": {
      "command": "npx",
      "args": ["-y", "github:Minjuuuun/us-healthcare-fda-trials-mcp-server"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

After publication, you can also clone the repository and run it locally.

```bash
git clone https://github.com/Minjuuuun/us-healthcare-fda-trials-mcp-server.git
cd us-healthcare-fda-trials-mcp-server
npm install
APIFY_TOKEN=your_token npm start
```

### Alternative using Apify's remote MCP

```json
{
  "mcpServers": {
    "us-healthcare-fda-trials-remote": {
      "url": "https://mcp.apify.com?actors=kdata-works/us-fda-recalls-510k-devices-scraper,kdata-works/us-clinical-trials-gov-scraper,kdata-works/npi-healthcare-organizations-scraper",
      "headers": {
        "Authorization": "Bearer ${APIFY_TOKEN}"
      }
    }
  }
}
```

## Glama MCP Server Listing

The badge links to the server's Glama listing when it becomes available. Use [MCP Inspector](https://glama.ai/mcp/inspector) to inspect the exposed tools.

<a href="https://glama.ai/mcp/servers/@Minjuuuun/us-healthcare-fda-trials-mcp-server">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/@Minjuuuun/us-healthcare-fda-trials-mcp-server/badge" alt="us-healthcare-fda-trials-mcp-server MCP server" />
</a>

## Related Free & Pro Developer Resources
- Free MIT Claude Code Guard Hooks & Skills: [Minjuuuun/claude-code-starter-kit](https://github.com/Minjuuuun/claude-code-starter-kit)
- Free Zip Download ($0+): [Claude Code Starter Sampler on Gumroad](https://kdataworks.gumroad.com/l/ijjug)
- More downloads on [Gumroad](https://kdataworks.gumroad.com)
- Full Apify Storefront: [apify.com/kdata-works](https://apify.com/kdata-works)

## Smoke test

Run `npm install` and `node test_smoke.js`. The test starts a local MCP process over stdio and checks initialization, tool schemas, the catalog, and request forwarding with a simulated Apify response. It uses no Apify credentials or credits.

## License
MIT
