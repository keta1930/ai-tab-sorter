import assert from "node:assert/strict";
import { test } from "node:test";
import { requestDomainOrder } from "../extension/ai.js";
import { API_URL, DEFAULT_SETTINGS } from "../extension/settings.js";

const settings = { ...DEFAULT_SETTINGS, apiKey: "test-key" };
const domains = [
  { id: 1, domain: "example.com", titles: ["Work"], count: 1 },
  { id: 2, domain: "example.org", titles: ["Reference"], count: 1 }
];

test("requests the expected endpoint and handles streamed JSON over chunk boundaries", async () => {
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      const events = [
        'data: {"choices":[{"delta":{"reasoning_content":"Ignore me"}}]}\r\n\r\n',
        'data: {"choices":[{"delta":{"content":"{\\"or',
        'der\\":[2,"}}]}\n\n',
        'data: {"choices":[{"delta":{"content":"1]}"}}]}\n\n',
        'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n',
        'data: [DONE]\n\n'
      ];
      for (const event of events) controller.enqueue(encoder.encode(event));
      controller.close();
    }
  });
  const order = await requestDomainOrder(domains, settings, async (url, init) => {
    assert.equal(url, API_URL);
    assert.equal(init.headers.Authorization, "Bearer test-key");
    const body = JSON.parse(init.body);
    assert.equal(body.model, "glm-5.3-flash");
    assert.deepEqual(JSON.parse(body.messages[1].content), domains);
    return new Response(stream, { headers: { "content-type": "text/event-stream" } });
  });
  assert.deepEqual(order, [2, 1]);
});

test("accepts complete JSON responses and rejects incomplete or invalid output", async () => {
  function completion(content) {
    return async () => Response.json({ choices: [{ message: { content } }] });
  }
  assert.deepEqual(await requestDomainOrder(domains, settings, completion('{"order":[1,2]}')), [1, 2]);
  await assert.rejects(requestDomainOrder(domains, settings, completion('{"order":[1,1]}')), /无效编号/);
  await assert.rejects(requestDomainOrder(domains, settings, completion("invalid")), /JSON/);
  await assert.rejects(requestDomainOrder(domains, settings, async () => new Response("", { status: 401 })), /401/);
});

test("a truncated stream cannot be used to reorder tabs", async () => {
  const response = new Response('data: {"choices":[{"delta":{"content":"{\\"order\\":[1,2]}"}}]}\n\n', {
    headers: { "content-type": "text/event-stream" }
  });
  await assert.rejects(requestDomainOrder(domains, settings, async () => response), /提前中断/);
});

test("single domains do not require a request or a key", async () => {
  const result = await requestDomainOrder([domains[0]], DEFAULT_SETTINGS, () => {
    throw new Error("Unexpected request");
  });
  assert.deepEqual(result, [1]);
  await assert.rejects(requestDomainOrder(domains, DEFAULT_SETTINGS), /API Key/);
});
