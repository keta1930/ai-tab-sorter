import { domainOf } from "./sorter.js";

export async function closeSameDomainTabs(tabsApi, sourceTab) {
  const domain = sourceTab && domainOf(sourceTab);
  if (!domain || !Number.isInteger(sourceTab.id) || !Number.isInteger(sourceTab.windowId)) {
    throw new Error("当前标签页没有可识别的网页域名");
  }

  const tabs = await tabsApi.query({ windowId: sourceTab.windowId });
  const current = tabs.find(tab => tab.id === sourceTab.id && tab.windowId === sourceTab.windowId);
  if (!current || domainOf(current) !== domain) {
    throw new Error("目标标签页发生变化，请重试");
  }

  const ids = tabs
    .filter(tab => tab.windowId === sourceTab.windowId && !tab.pinned &&
      Number.isInteger(tab.id) && domainOf(tab) === domain)
    .map(tab => tab.id);

  if (ids.length > 0) await tabsApi.remove(ids);
  return { domain, count: ids.length };
}
