import assert from "node:assert/strict";
import { test } from "node:test";
import {
  API_URL, DEFAULT_SETTINGS, apiHostPermission, chatCompletionsUrl, normalizeBaseUrl,
  requiresApiKey, validateSettings
} from "../extension/settings.js";

test("normalizes base URLs and full Chat Completions endpoints", () => {
  assert.equal(chatCompletionsUrl(), API_URL);
  assert.equal(chatCompletionsUrl("https://example.com/v1/"), "https://example.com/v1/chat/completions");
  assert.equal(normalizeBaseUrl("https://example.com/v1/chat/completions/"), "https://example.com/v1");
  assert.equal(chatCompletionsUrl("https://example.com/v1/chat/completions?api-version=1"),
    "https://example.com/v1/chat/completions?api-version=1");
  assert.equal(chatCompletionsUrl("https://example.com"), "https://example.com/chat/completions");
});

test("host permission patterns target the selected origin, including local ports", () => {
  assert.equal(apiHostPermission("https://example.com/v1"), "https://example.com/*");
  assert.equal(apiHostPermission("http://127.0.0.1:11434/v1"), "http://127.0.0.1:11434/*");
  assert.equal(apiHostPermission("http://[::1]:11434/v1"), "http://[::1]:11434/*");
});

test("rejects non-HTTP URLs, embedded credentials and fragments", () => {
  for (const url of ["", "invalid", "file:///etc/passwd", "https://u:p@example.com/v1", "https://example.com/v1#fragment"]) {
    assert.throws(() => normalizeBaseUrl(url), /Base URL/);
  }
});

test("keeps the existing GLM default and accepts another provider without a key", () => {
  assert.equal(requiresApiKey(DEFAULT_SETTINGS.baseUrl), true);
  assert.equal(requiresApiKey("http://localhost:11434/v1"), false);
  const settings = validateSettings({ ...DEFAULT_SETTINGS, baseUrl: "http://localhost:11434/v1/", model: " local-model " });
  assert.equal(settings.baseUrl, "http://localhost:11434/v1");
  assert.equal(settings.apiKey, "");
  assert.equal(settings.model, "local-model");
});
