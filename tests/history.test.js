import { expect, test } from "vitest";
import { FileExplorerSDK } from "../sdk/index.js";

test("undo and redo restore every edit in order", () => {
  const sdk = new FileExplorerSDK();
  expect(sdk.undo()).toBe(false);
  expect(sdk.redo()).toBe(false);

  const folder = sdk.createFolder("root", "Docs");
  const file = sdk.createFile("root", "Draft");
  sdk.rename(file.id, "Final");
  sdk.move(file.id, folder.id);
  const copy = sdk.copy(file.id, "root");
  sdk.delete(file.id);

  sdk.undo();
  expect(sdk.getItem(file.id).parentId).toBe(folder.id);
  sdk.undo();
  expect(() => sdk.getItem(copy.id)).toThrow();
  sdk.undo();
  expect(sdk.getItem(file.id).parentId).toBe("root");
  sdk.undo();
  expect(sdk.getItem(file.id).name).toBe("Draft");
  sdk.undo();
  expect(sdk.getItem("root").children).toEqual([folder.id]);
  sdk.undo();
  expect(sdk.getItem("root").children).toEqual([]);

  sdk.redo();
  sdk.redo();
  expect(sdk.getItem(file.id).name).toBe("Draft");
  sdk.redo();
  expect(sdk.getItem(file.id).name).toBe("Final");
  sdk.redo();
  expect(sdk.getItem(file.id).parentId).toBe(folder.id);
  sdk.redo();
  expect(sdk.getItem(copy.id)).toEqual(copy);
  sdk.redo();
  expect(() => sdk.getItem(file.id)).toThrow();
});

test("undo restores a deleted folder and all descendants", () => {
  const sdk = new FileExplorerSDK();
  const docs = sdk.createFolder("root", "Docs");
  const work = sdk.createFolder(docs.id, "Work");
  const file = sdk.createFile(work.id, "Plan");
  const before = sdk.getTree();

  sdk.delete(docs.id);
  expect(Object.keys(sdk.getSnapshot())).toEqual(["root"]);
  sdk.undo();
  expect(sdk.getTree()).toEqual(before);
  sdk.redo();
  expect(() => sdk.getItem(file.id)).toThrow(/not found/);
});

test("only a successful new edit clears redo", () => {
  const sdk = new FileExplorerSDK();
  const file = sdk.createFile("root", "Draft");
  sdk.rename(file.id, "Final");
  sdk.undo();

  expect(() => sdk.createFolder("root", "Draft")).toThrow();
  sdk.move(file.id, "root");
  sdk.rename(file.id, "Draft");
  expect(sdk.canRedo()).toBe(true);

  sdk.rename(file.id, "Review");
  expect(sdk.canRedo()).toBe(false);
  sdk.undo();
  sdk.undo();
  expect(sdk.canUndo()).toBe(false);
});
