import { createItem, renameItem, moveItem, deleteItem, copyItem } from "./tree.js";

export function runTransaction(nodes, callback) {
  if (typeof callback !== "function") {
    throw new TypeError("Transaction requires a callback");
  }

  let draft = nodes;
  let active = true;
  let failure;

  function apply(operation, ...args) {
    if (!active) throw new Error("Transaction has ended");
    if (failure) throw failure;

    try {
      const { updatedNodes, item } = operation(draft, ...args);
      draft = updatedNodes;
      return item;
    } catch (error) {
      // A failed edit cancels the batch even if the callback catches the error.
      failure = error;
      throw error;
    }
  }

  const tx = {
    createFile: (parentId, name) => apply(createItem, parentId, name, "file"),
    createFolder: (parentId, name) => apply(createItem, parentId, name, "folder"),
    rename: (id, name) => apply(renameItem, id, name),
    move: (id, destinationId) => apply(moveItem, id, destinationId),
    copy: (id, destinationId) => apply(copyItem, id, destinationId),
    delete: (id) => apply(deleteItem, id),
  };

  try {
    const result = callback(tx);
    if (typeof result?.then === "function") {
      // The rejected async callback may try to use the closed draft after await.
      Promise.resolve(result).catch(() => {});
      throw new TypeError("Transactions must be synchronous");
    }
    if (failure) throw failure;

    return { updatedNodes: draft, result };
  } finally {
    active = false;
  }
}
