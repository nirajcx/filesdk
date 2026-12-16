import { getNode, createItem, buildTree, renameItem, moveItem } from "./tree.js";

export class FileExplorerSDK {
  #nodes;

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

  getItem(id) {
    return getNode(this.#nodes, id);
  }

  createFolder(parentId, name) {
    const { updatedNodes, item } = createItem(
      this.#nodes,
      parentId,
      name,
      "folder",
    );

    this.#nodes = updatedNodes;

    return item;
  }

  createFile(parentId, name) {
    const { updatedNodes, item } = createItem(
      this.#nodes,
      parentId,
      name,
      "file",
    );

    this.#nodes = updatedNodes;
    return item;
  }

  getSnapshot() {
    return this.#nodes;
  }

  getTree(id = "root") {
    return buildTree(this.#nodes, id);
  }

  rename(id, name) {
    const { updatedNodes, item } = renameItem(this.#nodes, id, name);

    this.#nodes = updatedNodes;
    return item;
  }

  move(id, destinationId) {
    const { updatedNodes, item } = moveItem(this.#nodes, id, destinationId);

    this.#nodes = updatedNodes;
    return item;
  }
}
