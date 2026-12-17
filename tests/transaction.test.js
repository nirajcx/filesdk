import { expect, test, vi } from "vitest";
import { FileExplorerSDK } from "../sdk/index.js";

test("one undo restores both files after a bulk delete", () => {
  const sdk = new FileExplorerSDK();
  const first = sdk.createFile("root", "First.txt");
  const second = sdk.createFile("root", "Second.txt");
  const listener = vi.fn();
  sdk.subscribe(listener);

  sdk.transaction((tx) => {
    tx.delete(first.id);
    expect(sdk.getItem("root").children).toHaveLength(2);
    expect(listener).not.toHaveBeenCalled();
    tx.delete(second.id);
  });

  expect(sdk.getItem("root").children).toEqual([]);
  expect(listener).toHaveBeenCalledOnce();
  expect(listener).toHaveBeenCalledWith({ type: "transaction", item: null });
  sdk.undo();
  expect(sdk.getItem("root").children).toEqual([first.id, second.id]);
  sdk.redo();
  expect(sdk.getItem("root").children).toEqual([]);
});

test("a failed second delete rolls back the first delete and preserves redo", () => {
  const sdk = new FileExplorerSDK();
  const file = sdk.createFile("root", "Draft");
  sdk.rename(file.id, "Final");
  sdk.undo();
  const before = sdk.getSnapshot();
  const listener = vi.fn();
  sdk.subscribe(listener);

  expect(() =>
    sdk.transaction((tx) => {
      tx.delete(file.id);
      tx.delete("missing");
    }),
  ).toThrow("Item not found");

  expect(sdk.getSnapshot()).toBe(before);
  expect(listener).not.toHaveBeenCalled();
  sdk.redo();
  expect(sdk.getItem(file.id).name).toBe("Final");
  sdk.undo();
  sdk.undo();
  expect(sdk.canUndo()).toBe(false);
});

test("later edits can use IDs created in the same batch", () => {
  const sdk = new FileExplorerSDK();
  const id = sdk.transaction((tx) => {
    const folder = tx.createFolder("root", "Docs");
    const file = tx.createFile("root", "Draft");
    tx.move(file.id, folder.id);
    tx.rename(file.id, "Final");
    return tx.copy(file.id, "root").id;
  });

  expect(sdk.getItem(id).name).toBe("Final");
  expect(sdk.search("Final").total).toBe(2);
  sdk.undo();
  expect(sdk.canUndo()).toBe(false);
});

test("empty and unchanged transactions skip history and notifications", () => {
  const sdk = new FileExplorerSDK();
  const file = sdk.createFile("root", "Notes");
  const listener = vi.fn();
  sdk.subscribe(listener);

  sdk.transaction(() => {});
  sdk.transaction((tx) => tx.rename(file.id, "Notes"));
  expect(listener).not.toHaveBeenCalled();
  sdk.undo();
  expect(sdk.canUndo()).toBe(false);
});

test("catching an invalid edit inside the callback still cancels the batch", () => {
  const sdk = new FileExplorerSDK();
  expect(() =>
    sdk.transaction((tx) => {
      tx.createFile("root", "Notes");
      expect(() => tx.delete("missing")).toThrow();
    }),
  ).toThrow(/not found/);
  expect(sdk.canUndo()).toBe(false);
});

test("rejects nested transactions, live edits and history changes", () => {
  const sdk = new FileExplorerSDK();
  expect(() => sdk.transaction(() => sdk.transaction(() => {}))).toThrow(/tx methods/);
  expect(() => sdk.transaction(() => sdk.createFile("root", "X"))).toThrow(/tx methods/);
  expect(() => sdk.transaction(() => sdk.undo())).toThrow(/tx methods/);
  expect(() => sdk.transaction(() => sdk.redo())).toThrow(/tx methods/);
  expect(sdk.canUndo()).toBe(false);
  sdk.createFile("root", "OK");
  expect(sdk.canUndo()).toBe(true);
});

test("rejects async callbacks and closes the draft after use", () => {
  const sdk = new FileExplorerSDK();
  expect(() =>
    sdk.transaction(async (tx) => {
      tx.createFile("root", "Draft");
    }),
  ).toThrow(/synchronous/);
  const expired = sdk.transaction((tx) => tx);
  expect(() => expired.delete("root")).toThrow(/ended/);
  expect(sdk.canUndo()).toBe(false);
});

test("an exception from the callback leaves the SDK ready for another batch", () => {
  const sdk = new FileExplorerSDK();

  expect(() =>
    sdk.transaction((tx) => {
      tx.createFolder("root", "Docs");
      throw new Error("Cancelled");
    }),
  ).toThrow("Cancelled");

  expect(sdk.getItem("root").children).toEqual([]);
  expect(sdk.canUndo()).toBe(false);
  sdk.transaction((tx) => tx.createFolder("root", "Docs"));
  expect(sdk.getItem("root").children).toHaveLength(1);
});
