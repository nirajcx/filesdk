import {
  getNode,
  createItem,
  buildTree,
  renameItem,
  moveItem,
  deleteItem,
  copyItem,
} from "./tree.js";
import { searchItems } from "./search.js";

export class FileExplorerSDK {
  #nodes;
  #past = [];
  #future = [];

  constructor() {
    const root = Object.freeze({
      id: "root",
      name: "My Files",
      type: "folder",
      parentId: null,
      children: Object.freeze([]),
    });

    this.#nodes = Object.freeze({ root });
  }

  #commit(updatedNodes) {
    // Renaming to the same name or moving within a folder keeps redo available.
    if (updatedNodes === this.#nodes) return;

    this.#past.push(this.#nodes);
    this.#future = [];
    this.#nodes = updatedNodes;
  }

  canUndo() {
    return this.#past.length > 0;
  }

  canRedo() {
    return this.#future.length > 0;
  }

  undo() {
    if (!this.canUndo()) return false;

    this.#future.push(this.#nodes);
    this.#nodes = this.#past.pop();

    return true;
  }

  redo() {
    if (!this.canRedo()) return false;

    this.#past.push(this.#nodes);
    this.#nodes = this.#future.pop();

    return true;
  }

  getItem(id) {
    return getNode(this.#nodes, id);
  }

  getSnapshot() {
    return this.#nodes;
  }

  getTree(id = "root") {
    return buildTree(this.#nodes, id);
  }

  search(query, options) {
    return searchItems(this.#nodes, query, options);
  }

  createFolder(parentId, name) {
    const { updatedNodes, item } = createItem(this.#nodes, parentId, name, "folder");

    this.#commit(updatedNodes);
    return item;
  }

  createFile(parentId, name) {
    const { updatedNodes, item } = createItem(this.#nodes, parentId, name, "file");

    this.#commit(updatedNodes);
    return item;
  }

  rename(id, name) {
    const { updatedNodes, item } = renameItem(this.#nodes, id, name);

    this.#commit(updatedNodes);
    return item;
  }

  move(id, destinationId) {
    const { updatedNodes, item } = moveItem(this.#nodes, id, destinationId);

    this.#commit(updatedNodes);
    return item;
  }

  delete(id) {
    const { updatedNodes, item } = deleteItem(this.#nodes, id);

    this.#commit(updatedNodes);
    return item;
  }

  copy(id, destinationId) {
    const { updatedNodes, item } = copyItem(this.#nodes, id, destinationId);

    this.#commit(updatedNodes);
    return item;
  }
}
