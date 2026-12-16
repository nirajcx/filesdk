export function getNode(nodes, id) {
  if (typeof id !== "string" || !Object.hasOwn(nodes, id)) {
    throw new Error("Item not found");
  }

  return nodes[id];
}

function validateName(nodes, parent, name, excludedId = null) {
  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Item name is required");
  }

  const cleanName = name.trim();

  const duplicate = parent.children.some((childId) => {
    if (childId === excludedId) {
      return false;
    }

    const child = getNode(nodes, childId);

    return child.name.toLowerCase() === cleanName.toLowerCase();
  });

  if (duplicate) {
    throw new Error("An item with this name already exists");
  }

  return cleanName;
}

export function createItem(nodes, parentId, name, type) {
  const parent = getNode(nodes, parentId);

  if (parent.type !== "folder") {
    throw new Error("Parent must be a folder");
  }

  if (type !== "file" && type !== "folder") {
    throw new Error("Invalid item type");
  }

  const cleanName = validateName(nodes, parent, name);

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

export function renameItem(nodes, id, name) {
  const item = getNode(nodes, id);

  if (item.id === "root") {
    throw new Error("Cannot rename root");
  }

  const parent = getNode(nodes, item.parentId);
  const validatedName = validateName(nodes, parent, name, id);

  if (item.name === validatedName) {
    return {
      updatedNodes: nodes,
      item,
    };
  }

  const updatedItem = Object.freeze({
    ...item,
    name: validatedName,
  });

  const updatedNodes = Object.freeze({
    ...nodes,
    [id]: updatedItem,
  });

  return {
    updatedNodes,
    item: updatedItem,
  };
}
