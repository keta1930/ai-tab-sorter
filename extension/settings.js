export const DEFAULT_BASE_URL = "https://open.bigmodel.cn/api/coding/paas/v4";
export const API_URL = `${DEFAULT_BASE_URL}/chat/completions`;

export const DEFAULT_SETTINGS = Object.freeze({
  apiKey: "",
  baseUrl: DEFAULT_BASE_URL,
  model: "glm-5.3-flash",
  mode: "ai",
  sortRule: "将同一任务或主题相关的网站排在一起。核心工作和文档靠前，参考资料居中，娱乐和杂项靠后。"
});

export async function readSettings() {
  return chrome.storage.local.get(DEFAULT_SETTINGS);
}

export function normalizeBaseUrl(value) {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("请输入有效的 Base URL（HTTP 或 HTTPS）");
  }

  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.hash) {
    throw new Error("Base URL 必须使用 HTTP 或 HTTPS，且不能包含账号、密码或片段");
  }

  const path = url.pathname.replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
  return `${url.origin}${path}${url.search}`;
}

export function chatCompletionsUrl(baseUrl = DEFAULT_BASE_URL) {
  const url = new URL(normalizeBaseUrl(baseUrl));
  url.pathname = `${url.pathname.replace(/\/+$/, "")}/chat/completions`;
  return url.href;
}

export function apiHostPermission(baseUrl) {
  return `${new URL(chatCompletionsUrl(baseUrl)).origin}/*`;
}

export function requiresApiKey(baseUrl) {
  return new URL(chatCompletionsUrl(baseUrl)).hostname === "open.bigmodel.cn";
}

export function validateSettings(settings) {
  const model = settings.model.trim();
  const sortRule = settings.sortRule.trim();
  if (!model) throw new Error("请输入模型名称");
  if (!sortRule) throw new Error("请输入排序偏好");
  if (!["ai", "domain"].includes(settings.mode)) throw new Error("排序模式无效");

  return {
    apiKey: settings.apiKey.trim(),
    baseUrl: normalizeBaseUrl(settings.baseUrl),
    model,
    mode: settings.mode,
    sortRule
  };
}
