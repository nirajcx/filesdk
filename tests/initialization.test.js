import { expect, test } from "vitest";
import { FileExplorerSDK } from "../sdk/index.js";
import { loadSampleData } from "../examples/sample-data.js";

test("the default explorer contains only My Files", () => {
  const sdk = new FileExplorerSDK();

  expect(sdk.getTree()).toEqual({
    id: "root",
    name: "My Files",
    type: "folder",
    parentId: null,
    children: [],
  });
});

test("loads the sample folders and files with their parent IDs", () => {
  const sdk = new FileExplorerSDK(loadSampleData);
  const [documents, images, notes] = sdk.getTree().children;

  expect(documents).toMatchObject({
    name: "Documents",
    type: "folder",
    parentId: "root",
    children: [
      { name: "Resume.pdf", type: "file", parentId: documents.id },
      { name: "Project Plan.docx", type: "file", parentId: documents.id },
    ],
  });
  expect(images).toMatchObject({
    name: "Images",
    type: "folder",
    parentId: "root",
    children: [
      { name: "Photo.png", type: "file", parentId: images.id },
      { name: "Logo.svg", type: "file", parentId: images.id },
    ],
  });
  expect(notes).toMatchObject({ name: "Notes.txt", type: "file", parentId: "root" });
  expect(Object.keys(sdk.getSnapshot())).toHaveLength(8);
});

test("undo stops at the initial tree and redo restores the first edit", () => {
  const sdk = new FileExplorerSDK(loadSampleData);
  const initial = sdk.getSnapshot();

  expect(sdk.canUndo()).toBe(false);
  expect(sdk.canRedo()).toBe(false);
  expect(sdk.undo()).toBe(false);

  const file = sdk.createFile("root", "Draft.txt");
  sdk.undo();
  expect(sdk.getSnapshot()).toBe(initial);
  expect(sdk.undo()).toBe(false);
  sdk.redo();
  expect(sdk.getItem(file.id)).toEqual(file);
});

test("rejects invalid initial data using the usual naming rules", () => {
  expect(() => {
    new FileExplorerSDK((tx) => {
      tx.createFolder("root", "Work");
      tx.createFile("root", "work");
    });
  }).toThrow(/already exists/);
});
