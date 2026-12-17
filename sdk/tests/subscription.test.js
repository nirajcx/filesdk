import { expect, test, vi } from "vitest";
import { FileExplorerSDK } from "../index.js";

test("a listener sees committed changes once and can unsubscribe", () => {
  const sdk = new FileExplorerSDK();
  const events = [];
  const listener = (event) => events.push([event.type, sdk.getSnapshot()]);
  const unsubscribe = sdk.subscribe(listener);
  sdk.subscribe(listener);

  sdk.createFile("root", "Notes");
  const created = sdk.getSnapshot();
  sdk.undo();
  const empty = sdk.getSnapshot();
  sdk.redo();
  unsubscribe();
  unsubscribe();
  sdk.createFolder("root", "Work");

  expect(events).toEqual([
    ["createFile", created],
    ["undo", empty],
    ["redo", created],
  ]);
});

test("reads, failed edits and unchanged items stay silent", () => {
  const sdk = new FileExplorerSDK();
  const file = sdk.createFile("root", "Notes");
  const listener = vi.fn();
  sdk.subscribe(listener);

  sdk.search("Notes");
  sdk.getTree();
  sdk.rename(file.id, "Notes");
  sdk.move(file.id, "root");
  sdk.redo();
  expect(() => sdk.delete("root")).toThrow();
  expect(listener).not.toHaveBeenCalled();
  expect(() => sdk.subscribe(null)).toThrow(TypeError);
});

test("one broken listener does not block the next listener", () => {
  const sdk = new FileExplorerSDK();
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const listener = vi.fn();
  sdk.subscribe(() => {
    throw new Error("Listener failed");
  });
  sdk.subscribe(listener);

  try {
    const item = sdk.createFolder("root", "Docs");
    expect(listener).toHaveBeenCalledWith({ type: "createFolder", item });
    expect(log).toHaveBeenCalledOnce();
  } finally {
    log.mockRestore();
  }
});

test("old cleanup cannot remove a new registration of the same listener", () => {
  const sdk = new FileExplorerSDK();
  const listener = vi.fn();
  const first = sdk.subscribe(listener);
  const duplicate = sdk.subscribe(listener);

  first();
  const stop = sdk.subscribe(listener);
  first();
  duplicate();
  sdk.createFile("root", "Notes");
  stop();
  sdk.undo();

  expect(listener).toHaveBeenCalledOnce();
});
