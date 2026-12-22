import { apiHostPermission, chatCompletionsUrl, readSettings, validateSettings } from "./settings.js";
import { requestDomainOrder } from "./ai.js";

const form = document.querySelector("#settings-form");
const keyInput = document.querySelector("#api-key");
const baseInput = document.querySelector("#base-url");
const endpointPreview = document.querySelector("#endpoint-preview");
const toggleKey = document.querySelector("#toggle-key");
const status = document.querySelector("#status");
const saveButton = document.querySelector("#save");
const testButton = document.querySelector("#test");
let storedKey = "";
let storedOrigin = "";

function showStatus(message, kind = "") {
  status.textContent = message;
  status.dataset.kind = kind;
}

function collectSettings() {
  const settings = validateSettings(Object.fromEntries(new FormData(form)));
  if (clearPreviousKey(settings.baseUrl)) {
    throw new Error("接口来源已变更，请填写该服务的 API Key。无需认证时可留空后重试。");
  }
  return settings;
}

function rememberCredentials(settings) {
  storedKey = settings.apiKey;
  storedOrigin = new URL(chatCompletionsUrl(settings.baseUrl)).origin;
}

function clearPreviousKey(baseUrl) {
  const origin = new URL(chatCompletionsUrl(baseUrl)).origin;
  if (storedKey && keyInput.value.trim() === storedKey && origin !== storedOrigin) {
    keyInput.value = "";
    return true;
  }
  return false;
}

function updateEndpointPreview() {
  try {
    endpointPreview.textContent = `请求地址 ${chatCompletionsUrl(baseInput.value)}`;
  } catch {
    endpointPreview.textContent = "请输入有效接口地址";
  }
}

async function ensureApiAccess(settings) {
  const granted = await chrome.permissions.request({ origins: [apiHostPermission(settings.baseUrl)] });
  if (!granted) throw new Error("未授权访问该模型接口");
}

function setBusy(busy) {
  saveButton.disabled = busy;
  testButton.disabled = busy;
}

async function load() {
  const settings = await readSettings();
  keyInput.value = settings.apiKey;
  baseInput.value = settings.baseUrl;
  form.elements.model.value = settings.model;
  form.elements.mode.value = settings.mode;
  form.elements.sortRule.value = settings.sortRule;
  rememberCredentials(settings);
  updateEndpointPreview();
  setBusy(false);
}

baseInput.addEventListener("input", updateEndpointPreview);
baseInput.addEventListener("change", () => {
  try {
    if (clearPreviousKey(baseInput.value)) showStatus("接口来源已变更，请填写新服务的 API Key。无需认证时可留空。");
  } catch {
    // The form and URL preview report invalid addresses.
  }
});

toggleKey.addEventListener("click", () => {
  const visible = keyInput.type === "password";
  keyInput.type = visible ? "text" : "password";
  toggleKey.textContent = visible ? "隐藏" : "显示";
  toggleKey.setAttribute("aria-pressed", String(visible));
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  setBusy(true);
  try {
    const settings = collectSettings();
    if (settings.mode === "ai") await ensureApiAccess(settings);
    await chrome.storage.local.set(settings);
    rememberCredentials(settings);
    baseInput.value = settings.baseUrl;
    updateEndpointPreview();
    showStatus("设置已保存，下次点击插件时生效。", "success");
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    setBusy(false);
  }
});

testButton.addEventListener("click", async () => {
  if (!form.reportValidity()) return;
  setBusy(true);
  showStatus("正在测试模型连接…");
  try {
    const settings = collectSettings();
    await ensureApiAccess(settings);
    await requestDomainOrder([
      { id: 1, domain: "example.com", titles: ["项目文档"], count: 1 },
      { id: 2, domain: "example.org", titles: ["参考资料"], count: 1 }
    ], settings);
    showStatus("连接成功，模型已返回有效的排序结果。", "success");
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    setBusy(false);
  }
});

setBusy(true);
load().catch(error => showStatus(error.message, "error"));
