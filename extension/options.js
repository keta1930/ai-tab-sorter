import { API_URL, readSettings, validateSettings } from "./settings.js";
import { requestDomainOrder } from "./ai.js";

const form = document.querySelector("#settings-form");
const keyInput = document.querySelector("#api-key");
const toggleKey = document.querySelector("#toggle-key");
const status = document.querySelector("#status");
const saveButton = document.querySelector("#save");
const testButton = document.querySelector("#test");

function showStatus(message, kind = "") {
  status.textContent = message;
  status.dataset.kind = kind;
}

function collectSettings() {
  return validateSettings(Object.fromEntries(new FormData(form)));
}

async function load() {
  const settings = await readSettings();
  keyInput.value = settings.apiKey;
  form.elements.model.value = settings.model;
  form.elements.mode.value = settings.mode;
  form.elements.sortRule.value = settings.sortRule;
  document.querySelector("#endpoint").value = API_URL;
}

toggleKey.addEventListener("click", () => {
  const visible = keyInput.type === "password";
  keyInput.type = visible ? "text" : "password";
  toggleKey.textContent = visible ? "隐藏" : "显示";
  toggleKey.setAttribute("aria-pressed", String(visible));
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  saveButton.disabled = true;
  try {
    const settings = collectSettings();
    await chrome.storage.local.set(settings);
    showStatus("设置已保存，下次点击插件时生效。", "success");
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    saveButton.disabled = false;
  }
});

testButton.addEventListener("click", async () => {
  if (!form.reportValidity()) return;
  testButton.disabled = true;
  showStatus("正在测试 GLM 连接…");
  try {
    const settings = collectSettings();
    await requestDomainOrder([
      { id: 1, domain: "example.com", titles: ["项目文档"], count: 1 },
      { id: 2, domain: "example.org", titles: ["参考资料"], count: 1 }
    ], settings);
    showStatus("连接成功，模型已返回有效的排序结果。", "success");
  } catch (error) {
    showStatus(error.message, "error");
  } finally {
    testButton.disabled = false;
  }
});

load().catch(error => showStatus(error.message, "error"));
