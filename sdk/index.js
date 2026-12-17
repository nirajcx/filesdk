import {
  getNode,
  createItem,
  buildTree,
  renameItem,
  moveItem,
  deleteItem,
  copyItem,
} from "./tree.js";
import { runTransaction } from "./transaction.js";
import { searchItems } from "./search.js";

export class FileExplorerSDK {
  #inTransaction = false;
  #nodes;
  #past = [];
  #future = [];
  #listeners = new Map();

  constructor(initialize) {
    const root = Object.freeze({
      id: "root",
      name: "My Files",
      type: "folder",
      parentId: null,
      children: Object.freeze([]),
    });

    this.#nodes = Object.freeze({ root });

    // The initial tree is the starting point for undo.
    if (initialize !== undefined) {
      this.#nodes = runTransaction(this.#nodes, initialize).updatedNodes;
    }
  }

  subscribe = (listener) => {
    if (typeof listener !== "function") {
      throw new TypeError("Listener must be a function");
    }

    if (this.#listeners.has(listener)) return this.#listeners.get(listener);

    const unsubscribe = () => {
      // A stale cleanup must not remove a later registration of the same listener.
      if (this.#listeners.get(listener) === unsubscribe) this.#listeners.delete(listener);
    };

    this.#listeners.set(listener, unsubscribe);
    return unsubscribe;
  };

  #publish(nodes, type, item = null) {
    this.#nodes = nodes;
    const event = Object.freeze({ type, item });

    // Changes to subscriptions take effect on the next event.
    for (const listener of [...this.#listeners.keys()]) {
      try {
        listener(event);
      } catch (error) {
        console.error("File explorer listener failed", error);
      }
    }
  }

  #assertWritable() {
    if (this.#inTransaction) {
      throw new Error("Use tx methods during a transaction");
    }
  }

  transaction(callback) {
    this.#assertWritable();
    this.#inTransaction = true;

    let batch;
    try {
      batch = runTransaction(this.#nodes, callback);
    } finally {
      this.#inTransaction = false;
    }

    this.#commit(batch.updatedNodes, "transaction", null);
    return batch.result;
  }

  #commit(updatedNodes, type, item) {
    this.#assertWritable();
    // Renaming to the same name or moving within a folder keeps redo available.
    if (updatedNodes === this.#nodes) return;

    this.#past.push(this.#nodes);
    this.#future = [];
    this.#publish(updatedNodes, type, item);
  }

  canUndo() {
    return this.#past.length > 0;
  }

  canRedo() {
    return this.#future.length > 0;
  }

  undo() {
    this.#assertWritable();
    if (!this.canUndo()) return false;

    this.#future.push(this.#nodes);
    this.#publish(this.#past.pop(), "undo");

    return true;
  }

  redo() {
    this.#assertWritable();
    if (!this.canRedo()) return false;

    this.#past.push(this.#nodes);
    this.#publish(this.#future.pop(), "redo");

    return true;
  }

  getItem(id) {
    return getNode(this.#nodes, id);
  }

  getSnapshot = () => this.#nodes;

  getTree(id = "root") {
    return buildTree(this.#nodes, id);
  }

  search(query, options) {
    return searchItems(this.#nodes, query, options);
  }

  createFolder(parentId, name) {
    const { updatedNodes, item } = createItem(this.#nodes, parentId, name, "folder");

    this.#commit(updatedNodes, "createFolder", item);
    return item;
  }

  createFile(parentId, name) {
    const { updatedNodes, item } = createItem(this.#nodes, parentId, name, "file");

    this.#commit(updatedNodes, "createFile", item);
    return item;
  }

  rename(id, name) {
    const { updatedNodes, item } = renameItem(this.#nodes, id, name);

    this.#commit(updatedNodes, "rename", item);
    return item;
  }

  move(id, destinationId) {
    const { updatedNodes, item } = moveItem(this.#nodes, id, destinationId);

    this.#commit(updatedNodes, "move", item);
    return item;
  }

  delete(id) {
    const { updatedNodes, item } = deleteItem(this.#nodes, id);

    this.#commit(updatedNodes, "delete", item);
    return item;
  }

  copy(id, destinationId) {
    const { updatedNodes, item } = copyItem(this.#nodes, id, destinationId);

    this.#commit(updatedNodes, "copy", item);
    return item;
  }
}
