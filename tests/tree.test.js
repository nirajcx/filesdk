import { beforeEach, expect, test } from "vitest";
import { FileExplorerSDK } from "../sdk/index.js";

let sdk;

beforeEach(() => {
  sdk = new FileExplorerSDK();
});

test("creates a file inside a folder", () => {
  const folder = sdk.createFolder("root", "Documents");

  const file = sdk.createFile(folder.id, "Resume.pdf");

  expect(file.parentId).toBe(folder.id);
  expect(sdk.getItem(folder.id).children).toEqual([file.id]);
});

test("renaming and moving keep the same IDs and update both parents", () => {
  const folder = sdk.createFolder("root", "Work");
  const target = sdk.createFolder("root", "Archive");
  const file = sdk.createFile(folder.id, "Draft");

  expect(sdk.rename(file.id, "Final").id).toBe(file.id);
  expect(sdk.rename(folder.id, "Projects").id).toBe(folder.id);
  sdk.move(folder.id, target.id);
  expect(sdk.getTree(target.id).children[0].id).toBe(folder.id);
  expect(sdk.getItem("root").children).toEqual([target.id]);

  sdk.move(file.id, target.id);
  expect(sdk.getItem(file.id)).toMatchObject({ parentId: target.id, name: "Final" });
  expect(sdk.getItem(folder.id).children).toEqual([]);
});

test("rejects duplicate names in the same folder, ignoring case and spaces", () => {
  const folder = sdk.createFolder("root", "Docs");
  const file = sdk.createFile(folder.id, "Docs");
  const other = sdk.createFile("root", "Notes");

  expect(() => sdk.createFile("root", " docs ")).toThrow(/already exists/);
  expect(() => sdk.rename(other.id, "DOCS")).toThrow(/already exists/);
  expect(() => sdk.move(file.id, "root")).toThrow(/already exists/);
  expect(sdk.getItem(file.id).parentId).toBe(folder.id);
});

test("rejects blank names, missing IDs and files as parents", () => {
  const file = sdk.createFile("root", "Notes");
  const folder = sdk.createFolder("root", "Images");

  expect(() => sdk.createFolder("root", " ")).toThrow(/name is required/);
  expect(() => sdk.rename(file.id, null)).toThrow(/name is required/);
  expect(() => sdk.getItem("missing")).toThrow(/not found/);
  expect(() => sdk.createFile(file.id, "New")).toThrow(/folder/);
  expect(() => sdk.createFolder(file.id, "New")).toThrow(/folder/);
  expect(() => sdk.move(folder.id, file.id)).toThrow(/folder/);
  expect(() => sdk.copy(folder.id, file.id)).toThrow(/folder/);
});

test("protects the root folder", () => {
  expect(() => sdk.rename("root", "Home")).toThrow(/root/);
  expect(() => sdk.move("root", "root")).toThrow(/root/);
  expect(() => sdk.delete("root")).toThrow(/root/);
  expect(() => sdk.copy("root", "root")).toThrow(/root/);
  expect(sdk.canUndo()).toBe(false);
});

test("prevents cycles at any depth", () => {
  const parent = sdk.createFolder("root", "Projects");
  const child = sdk.createFolder(parent.id, "App");
  const nested = sdk.createFolder(child.id, "src");
  const before = sdk.getSnapshot();

  expect(() => sdk.move(parent.id, parent.id)).toThrow(/itself/);
  expect(() => sdk.move(parent.id, nested.id)).toThrow(/descendants/);
  expect(() => sdk.copy(parent.id, nested.id)).toThrow(/descendants/);
  expect(sdk.getSnapshot()).toBe(before);
});

test("copies a branch with fresh IDs and keeps it after deleting the original", () => {
  const folder = sdk.createFolder("root", "Docs");
  const file = sdk.createFile(folder.id, "Resume.pdf");
  const copy = sdk.copy(folder.id, "root");
  const child = sdk.getItem(copy.children[0]);

  expect(copy.id).not.toBe(folder.id);
  expect(child.id).not.toBe(file.id);
  expect(child.parentId).toBe(copy.id);
  sdk.delete(folder.id);
  expect(sdk.getItem(child.id).name).toBe("Resume.pdf");
  expect(() => sdk.copy(file.id, "root")).toThrow(/not found/);
  expect(sdk.copy(child.id, copy.id).name).toBe("Resume copy.pdf");
  expect(sdk.copy(child.id, copy.id).name).toBe("Resume copy 2.pdf");
});

test("returned data cannot change the internal tree", () => {
  const file = sdk.createFile("root", "Notes");
  const snapshot = sdk.getSnapshot();

  expect(() => {
    snapshot.root = null;
  }).toThrow(TypeError);
  expect(() => {
    file.name = "Changed";
  }).toThrow(TypeError);
  expect(() => sdk.getItem("root").children.pop()).toThrow(TypeError);

  sdk.getTree().children.pop();
  sdk.search("Notes").items[0].name = "Changed";
  expect(sdk.getTree().children[0].name).toBe("Notes");
});
