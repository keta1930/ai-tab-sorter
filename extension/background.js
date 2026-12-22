import { apiHostPermission, readSettings, requiresApiKey } from "./settings.js";
import { buildSortPlan, targetTabIds, applyTabOrder } from "./sorter.js";
import { requestDomainOrder } from "./ai.js";

let sorting = false;
let badgeTimer;

async function setStatus(text, color, title, clearAfter = 0) {
  clearTimeout(badgeTimer);
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
  await chrome.action.setTitle({ title: "AI Tab Sorter · " + title });
  if (clearAfter) {
    badgeTimer = setTimeout(() => chrome.action.setBadgeText({ text: "" }), clearAfter);
  }
}

async function runSort(windowId, forceDomain = false) {
  if (sorting) return;
  sorting = true;
  let keepAlive;

  try {
    await setStatus("...", "#3759a4", "正在读取标签页");
    const settings = await readSettings();
    const allTabs = await chrome.tabs.query({ windowId });
    const plan = buildSortPlan(allTabs);
    let order = plan.domains.map(domain => domain.id);
    let fallback = "";
    let aiUsed = false;

    // A single domain can be collected locally without asking the model.
    const canReorderDomains = plan.domains.length > 1;

    if (!forceDomain && settings.mode === "ai" && canReorderDomains) {
      try {
        if (!settings.apiKey && requiresApiKey(settings.baseUrl)) {
          throw new Error("尚未配置 API Key");
        }
        if (!await chrome.permissions.contains({ origins: [apiHostPermission(settings.baseUrl)] })) {
          throw new Error("尚未授权访问模型接口，请在设置中保存或测试连接");
        }
        await setStatus("AI", "#3759a4", "正在分析标签页的语义关系");
        // Streaming reasoning may exceed the worker's normal idle interval.
        keepAlive = setInterval(() => {
          chrome.runtime.getPlatformInfo().catch(() => {});
        }, 20000);
        order = await requestDomainOrder(plan.domains, settings);
        aiUsed = true;
      } catch (error) {
        fallback = error.message;
      } finally {
        clearInterval(keepAlive);
      }
    }

    await setStatus("...", "#3759a4", "正在移动标签页");
    const target = targetTabIds(plan, order);
    const moved = await applyTabOrder(chrome.tabs, windowId, plan.snapshot, target);

    if (fallback) {
      await setStatus("LOC", "#b45309", `${fallback}，已按域名整理（移动 ${moved} 个）`, 5000);
    } else {
      const mode = aiUsed ? "AI 语义" : "域名";
      await setStatus("OK", "#16805a", `${mode}整理完成（移动 ${moved} 个）`, 2500);
    }
  } catch (error) {
    // Earlier moves may have completed. The next click builds a fresh snapshot.
    await setStatus("ERR", "#c03939", error.message || "排序失败，请重试", 5000);
  } finally {
    clearInterval(keepAlive);
    sorting = false;
  }
}

chrome.action.onClicked.addListener(tab => {
  void runSort(tab.windowId);
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "sort-domain",
      title: "仅按域名整理当前窗口",
      contexts: ["action"]
    });
    chrome.contextMenus.create({
      id: "settings",
      title: "排序设置",
      contexts: ["action"]
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "sort-domain" && tab) void runSort(tab.windowId, true);
  if (info.menuItemId === "settings") void chrome.runtime.openOptionsPage();
});
