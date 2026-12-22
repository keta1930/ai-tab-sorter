import { apiHostPermission, readSettings, requiresApiKey } from "./settings.js";
import { buildSortPlan, targetTabIds, applyTabOrder } from "./sorter.js";
import { requestDomainOrder } from "./ai.js";
import { closeSameDomainTabs } from "./tab-actions.js";

let operationInProgress = false;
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
  if (operationInProgress) return;
  operationInProgress = true;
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
    operationInProgress = false;
  }
}

async function closeDomain(tab) {
  if (operationInProgress) return;
  operationInProgress = true;
  try {
    if (!tab) [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const { domain, count } = await closeSameDomainTabs(chrome.tabs, tab);
    const message = count > 0 ? `已关闭 ${domain} 的 ${count} 个标签页` : `没有可关闭的 ${domain} 标签页`;
    await setStatus("OK", "#16805a", message, 2500);
  } catch (error) {
    await setStatus("ERR", "#c03939", error.message || "关闭标签页失败，请重试", 5000);
  } finally {
    operationInProgress = false;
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
    const closeTitle = "关闭同域名全部标签页（保留固定页）";
    chrome.contextMenus.create({
      id: "close-same-domain",
      title: closeTitle,
      contexts: ["action", "page"]
    });
    // Chrome 150 added the tab-strip context menu. The other entry remains
    // available on browsers without this context.
    if (chrome.contextMenus.ContextType?.TAB) {
      chrome.contextMenus.create({
        id: "close-same-domain-tab",
        title: closeTitle,
        contexts: ["tab"]
      }, () => { void chrome.runtime.lastError; });
    }
    chrome.contextMenus.create({
      id: "settings",
      title: "排序设置",
      contexts: ["action"]
    });
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "sort-domain" && tab) void runSort(tab.windowId, true);
  if (["close-same-domain", "close-same-domain-tab"].includes(info.menuItemId) && tab) void closeDomain(tab);
  if (info.menuItemId === "settings") void chrome.runtime.openOptionsPage();
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "close-same-domain") void closeDomain(tab);
});
