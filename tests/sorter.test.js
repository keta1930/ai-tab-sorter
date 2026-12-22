import assert from "node:assert/strict";
import { test } from "node:test";
import {
  domainOf, buildSortPlan, targetTabIds, validateDomainOrder, applyTabOrder
} from "../extension/sorter.js";

function tabsFor(entries) {
  return entries.map((entry, index) => ({
    id: index + 1, index, title: "Tab " + index, pinned: false, groupId: -1,
    ...(typeof entry === "string" ? { url: entry } : entry)
  }));
}

function fakeTabs(tabs) {
  let current = tabs.map(tab => ({ ...tab }));
  return {
    async query() {
      return current.map((tab, index) => ({ ...tab, index }));
    },
    async move(id, { index }) {
      const from = current.findIndex(tab => tab.id === id);
      assert.notEqual(from, -1);
      const [tab] = current.splice(from, 1);
      current.splice(index, 0, tab);
    },
    remove(id) {
      current = current.filter(tab => tab.id !== id);
    }
  };
}

test("domain identity ignores WWW, URL path, port and query", () => {
  assert.equal(domainOf({ url: "https://www.Example.com:8443/path?secret=1" }), "example.com");
  assert.equal(domainOf({ url: "https://docs.example.com" }), "docs.example.com");
  assert.equal(domainOf({ url: "chrome://newtab/" }), null);
  assert.equal(domainOf({ url: "not a URL" }), null);
});

test("reordering groups each domain and keeps the order within domains", async () => {
  const tabs = tabsFor([
    "https://a.example/1", "https://b.example", "https://www.a.example/2",
    "https://c.example", "https://b.example/reference"
  ]);
  const plan = buildSortPlan(tabs);
  assert.deepEqual(plan.domains.map(domain => domain.domain), ["a.example", "b.example", "c.example"]);
  assert.deepEqual(targetTabIds(plan, [1, 2, 3]), [1, 3, 2, 5, 4]);
  const target = targetTabIds(plan, [3, 2, 1]);
  assert.deepEqual(target, [4, 2, 5, 1, 3]);
  const api = fakeTabs(tabs);
  const moved = await applyTabOrder(api, 1, plan.snapshot, target);
  assert.ok(moved > 0);
  assert.deepEqual((await api.query()).map(tab => tab.id), target);
  assert.equal(await applyTabOrder(api, 1, await api.query(), target), 0);
});

test("fixed tabs, existing groups, internal pages are preserved as boundaries", async () => {
  const tabs = tabsFor([
    { url: "https://a.example/pin", pinned: true },
    "https://a.example/1", "https://b.example/1", "https://a.example/2",
    { url: "https://a.example/group", groupId: 7 },
    { url: "https://c.example/group", groupId: 7 },
    "https://b.example/2", "https://a.example/3",
    "chrome://newtab/",
    "https://a.example/4", "https://c.example/1", "https://a.example/5"
  ]);
  const plan = buildSortPlan(tabs);
  const target = targetTabIds(plan, [3, 2, 1]);
  assert.deepEqual(target, [1, 3, 2, 4, 5, 6, 7, 8, 9, 11, 10, 12]);
  const api = fakeTabs(tabs);
  await applyTabOrder(api, 1, plan.snapshot, target);
  assert.deepEqual((await api.query()).map(tab => tab.id), target);
});

test("invalid AI orders cannot influence physical tabs", () => {
  const domains = [{ id: 1 }, { id: 2 }, { id: 3 }];
  for (const order of [[1, 2], [1, 2, 2], [1, 2, 4], ["1", 2, 3], null]) {
    assert.throws(() => validateDomainOrder(order, domains));
  }
  assert.deepEqual(validateDomainOrder([3, 1, 2], domains), [3, 1, 2]);
});

test("metadata exposes domains and titles, not URLs, pinned or grouped pages", () => {
  const tabs = tabsFor([
    { url: "https://private.example/?token=secret", title: "Project" },
    { url: "https://private.example/other#secret", title: "Project" },
    { url: "https://pinned.example", pinned: true },
    { url: "https://grouped.example", groupId: 1 }
  ]);
  const plan = buildSortPlan(tabs);
  assert.deepEqual(plan.domains, [{ id: 1, domain: "private.example", titles: ["Project"], count: 2 }]);
});

test("closing a tab during AI processing aborts before moving anything", async () => {
  const tabs = tabsFor(["https://a.example", "https://b.example", "https://a.example/2"]);
  const api = fakeTabs(tabs);
  const plan = buildSortPlan(tabs);
  api.remove(2);
  await assert.rejects(applyTabOrder(api, 1, plan.snapshot, targetTabIds(plan, [1, 2])), /发生变化/);
  assert.deepEqual((await api.query()).map(tab => tab.id), [1, 3]);
});

test("detects changes during moves and leaves remaining tabs intact", async () => {
  const tabs = tabsFor(["https://a.example", "https://b.example", "https://c.example"]);
  const plan = buildSortPlan(tabs);
  const api = fakeTabs(tabs);
  const move = api.move.bind(api);
  let calls = 0;
  api.move = async (...args) => {
    calls++;
    await move(...args);
    api.remove(2);
  };
  await assert.rejects(applyTabOrder(api, 1, plan.snapshot, targetTabIds(plan, [3, 2, 1])), /发生变化/);
  assert.equal(calls, 1);
});
