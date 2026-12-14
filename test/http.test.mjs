import assert from "node:assert/strict"
import { request } from "node:http"
import { test } from "node:test"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { startHttpServer } from "../build/http.js"

const initialize = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "t", version: "1" },
  },
})

const post = (port, host) =>
  new Promise((resolve, reject) => {
    const req = request(
      {
        host: "127.0.0.1",
        port,
        path: "/mcp",
        method: "POST",
        headers: {
          host,
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
      },
      (res) => {
        res.resume()
        resolve(res.statusCode)
      },
    )
    req.on("error", reject)
    req.end(initialize)
  })

test("accepts a Host listed in allowedHosts, rejects any other", async () => {
  const port = 39000 + Math.floor(Math.random() * 1000)
  const create = () => new McpServer({ name: "t", version: "1" })
  const server = await startHttpServer(create, {
    host: "127.0.0.1",
    port,
    path: "/mcp",
    allowedHosts: [`dev-worker-mcp:${port}`],
  })
  try {
    assert.equal(await post(port, `dev-worker-mcp:${port}`), 200)
    assert.equal(await post(port, `evil.example:${port}`), 403)
  } finally {
    server.closeAllConnections()
    server.close()
  }
})
