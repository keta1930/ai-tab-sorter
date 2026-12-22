export const API_URL = "https://open.bigmodel.cn/api/coding/paas/v4/chat/completions";

export const DEFAULT_SETTINGS = Object.freeze({
  apiKey: "",
  model: "glm-5.3-flash",
  mode: "ai",
  sortRule: "将同一任务或主题相关的网站排在一起。核心工作和文档靠前，参考资料居中，娱乐和杂项靠后。"
});

export async function readSettings() {
  return chrome.storage.local.get(DEFAULT_SETTINGS);
}

export function validateSettings(settings) {
  const model = settings.model.trim();
  const sortRule = settings.sortRule.trim();
  if (!model) throw new Error("请输入模型名称");
  if (!sortRule) throw new Error("请输入排序偏好");
  if (!["ai", "domain"].includes(settings.mode)) throw new Error("排序模式无效");

  return {
    apiKey: settings.apiKey.trim(),
    model,
    mode: settings.mode,
    sortRule
  };
}
