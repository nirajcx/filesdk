export function getNode(nodes, id) {
  if (typeof id !== "string" || !Object.hasOwn(nodes, id)) {
    throw new Error("Item not found");
  }

  return nodes[id];
}

export function createItem(nodes, parentId, name, type) {
  const parent = getNode(nodes, parentId);

  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Item name is required");
  }

  if (parent.type !== "folder") {
    throw new Error("Parent must be a folder");
  }

  if (type !== "file" && type !== "folder") {
    throw new Error("Invalid item type");
  }

  const cleanName = name.trim();

  const duplicate = parent.children.some((childId) => {
    const child = getNode(nodes, childId);

    return child.name.toLowerCase() === cleanName.toLowerCase();
  });

  if (duplicate) {
    throw new Error("An item with this name already exists");
  }

  const id = crypto.randomUUID();

  const item = {
    id,
    name: cleanName,
    type,
    parentId,
  };

  if (type === "folder") {
    item.children = Object.freeze([]);
  }

  Object.freeze(item);

  const updatedParent = Object.freeze({
    ...parent,
    children: Object.freeze([...parent.children, id]),
  });

  const updatedNodes = Object.freeze({
    ...nodes,
    [parentId]: updatedParent,
    [id]: item,
  });

  return {
    updatedNodes,
    item,
  };
}

export function buildTree(nodes, id) {
  const item = getNode(nodes, id);

  if (item.type === "file") {
    return item;
  }

  const children = item.children.map((childId) => {
    return buildTree(nodes, childId);
  });

  return {
    ...item,
    children,
  };
}
