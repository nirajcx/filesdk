import { expect, test } from "vitest";
import { FileExplorerSDK } from "../sdk/index.js";

test("finds nested items and refreshes their paths after edits", () => {
  const sdk = new FileExplorerSDK();
  const folder = sdk.createFolder("root", "Work");
  const file = sdk.createFile(folder.id, "Plan.txt");

  expect(sdk.search(" PLAN ").items[0]).toMatchObject({
    name: "Plan.txt",
    type: "file",
    path: "My Files / Work / Plan.txt",
  });

  sdk.rename(folder.id, "Personal");
  expect(sdk.search("plan").items[0].path).toBe("My Files / Personal / Plan.txt");
  sdk.move(file.id, "root");
  expect(sdk.search("plan").items[0].path).toBe("My Files / Plan.txt");
  sdk.delete(file.id);
  expect(sdk.search("plan").total).toBe(0);
});

test("filters and paginates an empty query without changing the tree", () => {
  const sdk = new FileExplorerSDK();
  const folder = sdk.createFolder("root", "Work");
  sdk.createFile(folder.id, "File 10");
  sdk.createFile(folder.id, "File 2");
  const before = sdk.getSnapshot();

  const page = sdk.search("", { type: "file", page: 2, pageSize: 1 });
  expect(page).toMatchObject({ total: 2, totalPages: 2, page: 2 });
  expect(page.items.map((item) => item.name)).toEqual(["File 10"]);
  expect(sdk.search("", { type: "folder" }).items[0].id).toBe(folder.id);
  expect(sdk.search("", { sortBy: "type", order: "desc" }).items[0].type).toBe("folder");
  expect(sdk.search("", { page: 20 }).items).toEqual([]);
  expect(sdk.getSnapshot()).toBe(before);
});

test("rejects invalid queries and search options", () => {
  const sdk = new FileExplorerSDK();
  expect(() => sdk.search(123)).toThrow(/string/);
  expect(() => sdk.search("", { type: "image" })).toThrow(/type/);
  expect(() => sdk.search("", { page: 0 })).toThrow(/page/);
  expect(() => sdk.search("", { pageSize: -1 })).toThrow(/pageSize/);
  expect(() => sdk.search("", { sortBy: "size" })).toThrow(/sortBy/);
  expect(() => sdk.search("", { order: "up" })).toThrow(/order/);
  expect(() => sdk.search("", { limit: 2 })).toThrow(/Unknown/);
});
