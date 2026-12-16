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

function validateDestination(nodes, item, destination) {
  let current = destination;

  while (current) {
    if (current.id === item.id) {
      throw new Error("Cannot place a folder inside itself or its descendants");
    }

    current = nodes[current.parentId];
  }
}

export function moveItem(nodes, id, destinationId) {
  const item = getNode(nodes, id);
  const destination = getNode(nodes, destinationId);

  if (id === "root") {
    throw new Error("Cannot move root");
  }

  if (destination.type !== "folder") {
    throw new Error("Destination must be a folder");
  }

  if (item.parentId === destinationId) {
    return { updatedNodes: nodes, item };
  }

  validateDestination(nodes, item, destination);
  validateName(nodes, destination, item.name);

  const oldParent = getNode(nodes, item.parentId);
  const updatedOldParent = Object.freeze({
    ...oldParent,
    children: Object.freeze(
      oldParent.children.filter((childId) => childId !== id),
    ),
  });

  const updatedDestination = Object.freeze({
    ...destination,
    children: Object.freeze([...destination.children, id]),
  });

  const updatedItem = Object.freeze({
    ...item,
    parentId: destinationId,
  });

  const updatedNodes = Object.freeze({
    ...nodes,
    [oldParent.id]: updatedOldParent,
    [destinationId]: updatedDestination,
    [id]: updatedItem,
  });

  return { updatedNodes, item: updatedItem };
}

export function deleteItem(nodes, id) {
  const item = getNode(nodes, id);

  if (item.id === "root") {
    throw new Error("Cannot delete root");
  }

  const parentItem = getNode(nodes, item.parentId);

  const updatedNodes = { ...nodes };

  function removeBranch(nodeId) {
    const node = getNode(nodes, nodeId);

    if (node.type === "folder") {
      node.children.forEach((childId) => {
        removeBranch(childId);
      });
    }
    delete updatedNodes[nodeId];
  }

  removeBranch(id);

  const updatedParent = Object.freeze({
    ...parentItem,
    children: Object.freeze(
      parentItem.children.filter((childId) => childId !== id),
    ),
  });

  updatedNodes[parentItem.id] = updatedParent;

  return {
    updatedNodes: Object.freeze(updatedNodes),
    item,
  };
}

function getCopyName(nodes, destination, source) {
  const names = new Set(
    destination.children.map((id) => nodes[id].name.toLowerCase()),
  );

  if (!names.has(source.name.toLowerCase())) return source.name;

  // Keep the extension on files, but treat .env and dotted folders as whole names.
  const dot = source.type === "file" ? source.name.lastIndexOf(".") : -1;
  const base = dot > 0 ? source.name.slice(0, dot) : source.name;
  const extension = source.name.slice(base.length);
  let name = `${base} copy${extension}`;
  let number = 2;

  while (names.has(name.toLowerCase())) {
    name = `${base} copy ${number}${extension}`;
    number++;
  }

  return name;
}

export function copyItem(nodes, id, destinationId) {
  const source = getNode(nodes, id);
  const destination = getNode(nodes, destinationId);

  if (source.id === "root") {
    throw new Error("Cannot copy root");
  }

  if (destination.type !== "folder") {
    throw new Error("Destination must be a folder");
  }

  validateDestination(nodes, source, destination);
  const updatedNodes = { ...nodes };

  function copyBranch(node, parentId, name = node.name) {
    const copy = { ...node, id: crypto.randomUUID(), parentId, name };

    if (node.type === "folder") {
      const children = node.children.map((childId) => {
        const child = getNode(nodes, childId);
        const copiedChild = copyBranch(child, copy.id);
        return copiedChild.id;
      });
      copy.children = Object.freeze(children);
    }

    updatedNodes[copy.id] = Object.freeze(copy);
    return copy;
  }

  const name = getCopyName(nodes, destination, source);
  const item = copyBranch(source, destinationId, name);

  updatedNodes[destinationId] = Object.freeze({
    ...destination,
    children: Object.freeze([...destination.children, item.id]),
  });

  return { updatedNodes: Object.freeze(updatedNodes), item };
}
