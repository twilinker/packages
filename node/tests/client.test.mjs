import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { TwilinkerClient, TwilinkerError } from "../dist/index.js";

function startMockServer() {
  const requests = [];
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      const body = raw ? JSON.parse(raw) : null;
      requests.push({
        method: req.method,
        url: req.url,
        auth: req.headers.authorization,
        body,
      });

      if (req.url === "/api/messaging/999/quick-send") {
        res.writeHead(402, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            message: "Your subscription has ended.",
            code: "subscription_required",
          })
        );
        return;
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true, method: req.method, url: req.url, body }));
    });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        baseUrl: `http://127.0.0.1:${port}/api/messaging`,
        requests,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

test("constructor validates token and senderId", () => {
  assert.throws(() => new TwilinkerClient({ token: "", senderId: 123 }), /token/);
  assert.throws(() => new TwilinkerClient({ token: "abc", senderId: "" }), /senderId/);
});

test("sends text, templates, queries messages, updates webhooks, and checks status", async () => {
  const mock = await startMockServer();
  try {
    const client = new TwilinkerClient({
      token: "secret-token",
      senderId: 42,
      baseUrl: mock.baseUrl,
    });

    const textRes = await client.sendText("+212600000000", "Hello Node!");
    assert.equal(textRes.ok, true);
    assert.equal(mock.requests[0].method, "POST");
    assert.equal(mock.requests[0].url, "/api/messaging/42/quick-send");
    assert.equal(mock.requests[0].auth, "Bearer secret-token");
    assert.deepEqual(mock.requests[0].body, {
      to: "+212600000000",
      type: "text",
      text: { body: "Hello Node!" },
    });

    await client.sendTemplate("+212600000000", "order_shipped", "en_US", [
      { type: "body", parameters: [{ type: "text", text: "ORD-1" }] },
    ]);
    assert.equal(mock.requests[1].url, "/api/messaging/42/quick-send/template");
    assert.equal(mock.requests[1].body.template, "order_shipped");

    await client.listMessages({ direction: "in", page_size: 10 });
    assert.equal(mock.requests[2].method, "GET");
    assert.equal(mock.requests[2].url, "/api/messaging/42/messages?direction=in&page_size=10");

    await client.updateWebhooks({ webhook_url: "https://example.com/hook" });
    assert.equal(mock.requests[3].method, "PUT");
    assert.equal(mock.requests[3].url, "/api/messaging/42/webhooks");

    await client.getStatus();
    assert.equal(mock.requests[4].url, "/api/messaging/42/status");
  } finally {
    await mock.close();
  }
});

test("throws TwilinkerError with status and code on 402 subscription_required", async () => {
  const mock = await startMockServer();
  try {
    const client = new TwilinkerClient({
      token: "secret-token",
      senderId: 999,
      baseUrl: mock.baseUrl,
    });

    await assert.rejects(
      () => client.sendText("+212600000000", "Hi"),
      (err) => {
        assert.ok(err instanceof TwilinkerError);
        assert.equal(err.status, 402);
        assert.equal(err.code, "subscription_required");
        return true;
      }
    );
  } finally {
    await mock.close();
  }
});

