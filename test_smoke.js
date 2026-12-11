import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const serverName = "us-healthcare-fda-trials-mcp-server";
const catalogName = "list_healthcare_tools";
const cases = [
  {
    "name": "search_us_fda_recalls_510k",
    "actor": "kdata-works~us-fda-recalls-510k-devices-scraper",
    "keys": [
      "dataset",
      "keyword",
      "lastDays",
      "dateFrom",
      "dateTo",
      "maxItems"
    ],
    "args": {
      "dataset": "510k",
      "keyword": "hearing aid",
      "maxItems": 5
    }
  },
  {
    "name": "search_clinical_trials",
    "actor": "kdata-works~us-clinical-trials-gov-scraper",
    "keys": [
      "condition",
      "sponsor",
      "country",
      "phase",
      "recruitmentStatus",
      "industryOnly",
      "maxItems"
    ],
    "args": {
      "condition": "osteoarthritis",
      "industryOnly": false,
      "maxItems": 5
    }
  },
  {
    "name": "search_us_npi_healthcare",
    "actor": "kdata-works~npi-healthcare-organizations-scraper",
    "keys": [
      "taxonomyDescriptions",
      "states",
      "cities",
      "postalPrefixes",
      "organizationNameContains",
      "enumeratedAfter",
      "updatedAfter",
      "maxItems"
    ],
    "args": {
      "taxonomyDescriptions": [
        "Dentist"
      ],
      "states": [
        "DE"
      ],
      "maxItems": 5
    }
  }
];
const indexPath = fileURLToPath(new URL("./index.js", import.meta.url));

function connect(env, args = [indexPath]) {
  const client = new Client({ name: "smoke-test", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args,
    env,
    stderr: "inherit",
  });
  return { client, transport };
}

function parseResult(result) {
  assert.notEqual(result.isError, true, result.content[0]?.text);
  assert.equal(result.content[0]?.type, "text");
  return JSON.parse(result.content[0].text);
}

const offline = connect({ APIFY_TOKEN: "" });
let toolCount;
try {
  await offline.client.connect(offline.transport, { timeout: 5000 });
  assert.equal(offline.client.getServerVersion()?.name, serverName);
  assert.equal(offline.client.getServerVersion()?.version, "1.0.0");

  const { tools } = await offline.client.listTools();
  toolCount = tools.length;
  assert.deepEqual(
    tools.map(({ name }) => name).sort(),
    [catalogName, ...cases.map(({ name }) => name)].sort(),
  );
  for (const { name, keys } of cases) {
    const { inputSchema } = tools.find((tool) => tool.name === name);
    assert.equal(inputSchema.type, "object");
    assert.deepEqual(Object.keys(inputSchema.properties).sort(), [...keys].sort(), name);
    assert.deepEqual(inputSchema.required ?? [], [], name);
  }

  const catalog = parseResult(await offline.client.callTool({ name: catalogName }));
  assert.deepEqual(
    catalog.tools.map(({ tool, actor, storeUrl }) => ({ tool, actor, storeUrl })),
    cases.map(({ name, actor }) => ({
      tool: name,
      actor: actor.replace("~", "/"),
      storeUrl: `https://apify.com/${actor.replace("~", "/")}`,
    })),
  );

  const missingToken = await offline.client.callTool({ name: cases[0].name });
  assert.equal(missingToken.isError, true);
  assert.match(missingToken.content[0].text, /Missing APIFY_TOKEN/);
} finally {
  await offline.client.close();
}

const mockApify = `
  globalThis.fetch = async (url, { method, headers, body }) => {
    const row = { url, method, authorization: headers.Authorization, args: JSON.parse(body) };
    return new Response(JSON.stringify([row]));
  };
  await import(${JSON.stringify(new URL("./index.js", import.meta.url).href)});
`;
const mocked = connect({ APIFY_TOKEN: "smoke-test-placeholder" }, [
  "--input-type=module", "--eval", mockApify,
]);
try {
  await mocked.client.connect(mocked.transport, { timeout: 5000 });
  for (const { name, actor, args } of cases) {
    const result = parseResult(await mocked.client.callTool({ name, arguments: args }));
    assert.deepEqual(result, {
      count: 1,
      items: [{
        url: `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?format=json&clean=true`,
        method: "POST",
        authorization: "Bearer smoke-test-placeholder",
        args,
      }],
    });
  }
} finally {
  await mocked.client.close();
}

console.log(`SMOKE PASS: ${serverName} v1.0.0 | tools=${toolCount}`);
