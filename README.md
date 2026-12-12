# us-healthcare-fda-trials-mcp-server

**Data searches are paused.** FDA, ClinicalTrials.gov and NPI searches are paused. This release provides status only. No data queries, credentials or paid runs are available.

This MCP server exposes one local status tool, `list_healthcare_tools`. It accepts no arguments and returns `status: "paused"`, a notice and an empty `tools` array. If an older client still shows a search, refresh its tool list. Cached search requests return a local error before any network activity.

## Check status locally

With Node.js 18 or newer, run `npm install` and point your MCP client at the following command.

```json
{
  "mcpServers": {
    "us-healthcare-fda-trials-mcp-server": {
      "command": "node",
      "args": [
        "/absolute/path/to/us-healthcare-fda-trials-mcp-server/index.js"
      ]
    }
  }
}
```

Call `list_healthcare_tools` with `{}`. No Apify setup is needed.

## Smoke test

Run `npm test` to check the status response, tool discovery and rejection of cached search calls without running any Actor.

## License

MIT

## Public references during the pause

These links open public directories or official registers for manual checks. Coverage and dates vary. The status command returns the same links without sending your search to a third party.

- [US FDA](https://minjuuuun.github.io/us-fda-recalls-devices-directory/)
- [ClinicalTrials.gov](https://minjuuuun.github.io/us-clinical-trials-directory/)
- [NPI Registry](https://minjuuuun.github.io/us-npi-healthcare-directory/)
