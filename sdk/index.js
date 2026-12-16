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
    if (typeof id !== "string" || !Object.hasOwn(this.#nodes, id)) {
      throw new Error("Item not found");
    }

    return this.#nodes[id];
  }

  createFolder(parentId, name) {
    const parent = this.getItem(parentId);

    if (typeof name !== "string" || !name.trim()) {
      throw new Error("Folder name is required");
    }
    if (parent.type !== "folder") {
      throw new Error("Invalid parent folder");
    }

    const cleanName = name.trim();

    const duplicate = parent.children.some((childId) => {
      const child = this.getItem(childId);

      return child.name.toLowerCase() === cleanName.toLowerCase();
    });

    if (duplicate) {
      throw new Error("An item with this name already exists");
    }

    const id = crypto.randomUUID();
    const folder = Object.freeze({
      id,
      name: cleanName,
      type: "folder",
      parentId,
      children: Object.freeze([]),
    });

    const updatedParent = Object.freeze({
      ...parent,
      children: Object.freeze([...parent.children, id]),
    });

    this.#nodes = Object.freeze({
      ...this.#nodes,
      [parentId]: updatedParent,
      [id]: folder,
    });

    return folder;
  }

  getSnapshot() {
    return this.#nodes;
  }
}
