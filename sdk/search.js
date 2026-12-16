const nameOrder = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

function getPath(nodes, item) {
  const names = [];
  let current = item;

  while (current) {
    names.push(current.name);
    current = nodes[current.parentId];
  }

  return names.reverse().join(" / ");
}

function validateOptions(options) {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new Error("Search options must be an object");
  }

  const allowed = ["type", "sortBy", "order", "page", "pageSize"];

  for (const key of Object.keys(options)) {
    if (!allowed.includes(key)) {
      throw new Error(`Unknown search option: ${key}`);
    }
  }

  const {
    type = "all",
    sortBy = "name",
    order = "asc",
    page = 1,
    pageSize = 10,
  } = options;

  if (!["all", "file", "folder"].includes(type)) {
    throw new Error("type must be all, file or folder");
  }

  if (!["name", "type"].includes(sortBy)) {
    throw new Error("sortBy must be name or type");
  }

  if (!["asc", "desc"].includes(order)) {
    throw new Error("order must be asc or desc");
  }

  if (!Number.isSafeInteger(page) || page < 1) {
    throw new Error("page must be a positive integer");
  }

  if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
    throw new Error("pageSize must be a positive integer");
  }

  return { type, sortBy, order, page, pageSize };
}

export function searchItems(nodes, query = "", options = {}) {
  if (typeof query !== "string") {
    throw new Error("Search query must be a string");
  }

  const { type, sortBy, order, page, pageSize } = validateOptions(options);
  const term = query.trim().toLowerCase();

  const matches = Object.values(nodes).filter((item) => {
    if (item.id === "root") return false;
    if (type !== "all" && item.type !== type) return false;

    return item.name.toLowerCase().includes(term);
  });

  const direction = order === "asc" ? 1 : -1;

  matches.sort((a, b) => {
    if (sortBy === "type" && a.type !== b.type) {
      return direction * a.type.localeCompare(b.type);
    }

    return direction * nameOrder.compare(a.name, b.name);
  });

  const total = matches.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;

  // Only build paths for the requested page.
  const items = matches.slice(start, start + pageSize).map((item) => ({
    ...item,
    path: getPath(nodes, item),
  }));

  return { items, total, totalPages, page, pageSize };
}
