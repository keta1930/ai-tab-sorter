import assert from "node:assert/strict";
import { test } from "node:test";
import { closeSameDomainTabs } from "../extension/tab-actions.js";

function tab(id, url, extra = {}) {
  return { id, url, windowId: 1, pinned: false, groupId: -1, ...extra };
}

function tabsApi(tabs) {
  const removed = [];
  return {
    removed,
    async query({ windowId }) {
      return tabs.filter(tab => tab.windowId === windowId);
    },
    async remove(ids) {
      removed.push(...ids);
    }
  };
}

test("closes all matching unpinned tabs in the clicked tab's window", async () => {
  const source = tab(1, "https://arxiv.org/abs/one");
  const api = tabsApi([
    source,
    tab(2, "https://www.arxiv.org/abs/two"),
    tab(3, "https://arxiv.org/abs/three", { groupId: 8 }),
    tab(4, "https://arxiv.org/abs/pinned", { pinned: true }),
    tab(5, "https://arxiv.org/abs/other-window", { windowId: 2 }),
    tab(6, "https://github.com/repo"),
    tab(7, "https://export.arxiv.org/abs/four")
  ]);
  const result = await closeSameDomainTabs(api, source);
  assert.deepEqual(api.removed, [1, 2, 3]);
  assert.deepEqual(result, { domain: "arxiv.org", count: 3 });
});

test("preserves a pinned clicked tab while closing the matching unpinned tabs", async () => {
  const source = tab(1, "https://arxiv.org", { pinned: true });
  const api = tabsApi([source, tab(2, "https://arxiv.org/abs/two")]);
  assert.deepEqual(await closeSameDomainTabs(api, source), { domain: "arxiv.org", count: 1 });
  assert.deepEqual(api.removed, [2]);
});

test("does not attempt to remove tabs when none are eligible", async () => {
  const source = tab(1, "https://arxiv.org", { pinned: true });
  const api = tabsApi([source]);
  assert.deepEqual(await closeSameDomainTabs(api, source), { domain: "arxiv.org", count: 0 });
  assert.deepEqual(api.removed, []);
});

test("rejects internal pages and missing tab information", async () => {
  const api = tabsApi([]);
  await assert.rejects(closeSameDomainTabs(api, tab(1, "chrome://newtab/")), /网页域名/);
  await assert.rejects(closeSameDomainTabs(api, undefined), /网页域名/);
  assert.deepEqual(api.removed, []);
});

test("aborts if the originally clicked tab has navigated or moved windows", async () => {
  const source = tab(1, "https://arxiv.org/abs/one");
  for (const changed of [tab(1, "https://github.com/"), tab(1, source.url, { windowId: 2 })]) {
    const api = tabsApi([changed, tab(2, "https://arxiv.org/abs/two")]);
    await assert.rejects(closeSameDomainTabs(api, source), /目标标签页发生变化/);
    assert.deepEqual(api.removed, []);
  }
});
