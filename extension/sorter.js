// The exact hostname is the domain key; www is treated as an alias.
export function domainOf(tab) {
  try {
    const url = new URL(tab.url);
    if (!["http:", "https:"].includes(url.protocol)) return null;
    return url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function isSortable(tab) {
  return !tab.pinned && (tab.groupId == null || tab.groupId === -1) && domainOf(tab) !== null;
}

export function buildSortPlan(tabs) {
  const snapshot = [...tabs].sort((a, b) => a.index - b.index);
  const domains = new Map();
  const segments = [];
  let segment = null;

  for (const tab of snapshot) {
    if (!isSortable(tab)) {
      segment = null;
      continue;
    }

    const domain = domainOf(tab);
    if (!domains.has(domain)) {
      domains.set(domain, {
        id: domains.size + 1,
        domain,
        titles: [],
        count: 0
      });
    }

    const entry = domains.get(domain);
    entry.count += 1;
    // Bound the amount of metadata sent for repetitive sites.
    const title = (tab.title || "").trim().slice(0, 160);
    if (title && entry.titles.length < 8 && !entry.titles.includes(title)) {
      entry.titles.push(title);
    }

    if (!segment) {
      segment = { start: tab.index, groups: new Map() };
      segments.push(segment);
    }
    if (!segment.groups.has(entry.id)) segment.groups.set(entry.id, []);
    segment.groups.get(entry.id).push(tab.id);
  }

  return { snapshot, domains: [...domains.values()], segments };
}

export function validateDomainOrder(order, domains) {
  const allowed = new Set(domains.map(domain => domain.id));
  if (
    !Array.isArray(order) ||
    order.length !== allowed.size ||
    new Set(order).size !== allowed.size ||
    order.some(id => !allowed.has(id))
  ) {
    throw new Error("模型返回的排序不完整或包含无效编号");
  }
  return order;
}

export function targetTabIds(plan, domainOrder) {
  validateDomainOrder(domainOrder, plan.domains);
  const target = plan.snapshot.map(tab => tab.id);

  for (const segment of plan.segments) {
    const sorted = domainOrder.flatMap(id => segment.groups.get(id) || []);
    target.splice(segment.start, sorted.length, ...sorted);
  }
  return target;
}

function sameTabs(expected, actual) {
  const ordered = [...actual].sort((a, b) => a.index - b.index);
  return expected.length === ordered.length && expected.every((tab, index) => {
    const other = ordered[index];
    return tab.id === other.id &&
      Boolean(tab.pinned) === Boolean(other.pinned) &&
      (tab.groupId ?? -1) === (other.groupId ?? -1) &&
      domainOf(tab) === domainOf(other);
  });
}

export async function applyTabOrder(tabsApi, windowId, snapshot, target) {
  const expected = [...snapshot];
  let moved = 0;

  async function verify() {
    const actual = await tabsApi.query({ windowId });
    if (!sameTabs(expected, actual)) {
      throw new Error("排序期间标签页发生变化，请重新点击整理");
    }
  }

  await verify();

  for (let index = 0; index < target.length; index += 1) {
    if (expected[index].id === target[index]) continue;
    const from = expected.findIndex(tab => tab.id === target[index]);
    if (from < index || !isSortable(expected[from]) || !isSortable(expected[index])) {
      throw new Error("目标顺序会影响固定标签页或已有标签组");
    }

    // Check that the previous move completed and no tabs have changed.
    await verify();
    await tabsApi.move(target[index], { index });
    const [tab] = expected.splice(from, 1);
    expected.splice(index, 0, tab);
    moved += 1;
  }

  await verify();
  return moved;
}
