import { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../src/App.jsx";
import { explorer } from "../src/explorer.js";

// jsdom does not implement native modal dialogs.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  while (explorer.canUndo()) explorer.undo();
});

function click(name) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function select(name) {
  fireEvent.click(within(screen.getByRole("navigation")).getByText(name));
}

function edit(action) {
  click("Item actions");
  click(action);
}

test("Strict Mode leaves one listener per hook and releases both on unmount", () => {
  const subscribe = explorer.subscribe;
  const listeners = new Set();
  vi.spyOn(explorer, "subscribe").mockImplementation((listener) => {
    listeners.add(listener);
    const unsubscribe = subscribe(listener);
    return () => {
      unsubscribe();
      listeners.delete(listener);
    };
  });

  const view = render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  expect(listeners.size).toBe(2);
  act(() => {
    explorer.createFile("root", "Report.txt");
  });
  expect(within(screen.getByRole("main")).getByText("Report.txt")).toBeTruthy();
  click("Toggle details");
  expect(screen.getAllByText("Created file")).toHaveLength(1);
  view.unmount();
  expect(listeners.size).toBe(0);
});

test("a duplicate rename keeps the dialog open and can be corrected", () => {
  render(<App />);
  select("Resume.pdf");
  edit("Rename");
  const input = screen.getByLabelText("File name");
  fireEvent.change(input, { target: { value: "project plan.docx" } });
  click("Rename");
  expect(screen.getByRole("alert").textContent).toMatch(/already exists/);
  expect(explorer.canUndo()).toBe(false);
  fireEvent.change(input, { target: { value: "CV.pdf" } });
  click("Rename");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByRole("heading", { name: "CV.pdf" })).toBeTruthy();
  click("Undo");
  expect(screen.getByRole("heading", { name: "Resume.pdf" })).toBeTruthy();
});

test("deleting a copied item's parent clears the clipboard even after undo", () => {
  render(<App />);
  select("Resume.pdf");
  edit("Copy");
  select("Documents");
  edit("Delete");
  click("Delete");
  expect(screen.queryByText("Paste")).toBeNull();
  click("Undo");
  expect(screen.queryByText("Paste")).toBeNull();
  select("Resume.pdf");
});

test("search reacts to edits while the details panel is closed", () => {
  render(<App />);
  select("Resume.pdf");
  click("Close details");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "resume" } });
  const file = explorer.search("resume").items[0];
  act(() => {
    explorer.rename(file.id, "CV.pdf");
  });
  expect(screen.getByText("No items to show")).toBeTruthy();
  click("Toggle details");
  expect(screen.getByText("Renamed to")).toBeTruthy();
  click("Undo");
  expect(within(screen.getByRole("main")).getByText("Resume.pdf")).toBeTruthy();
});

test("a failed cut keeps the source available for a different destination", () => {
  render(<App />);
  const images = explorer.search("Images").items[0];
  act(() => {
    explorer.createFile(images.id, "Resume.pdf");
  });
  select("Documents");
  fireEvent.click(within(screen.getByRole("main")).getByText("Resume.pdf"));
  edit("Cut");
  select("Images");
  click("Paste");
  expect(screen.getByRole("alert").textContent).toMatch(/already exists/);
  select("My Files");
  expect(screen.queryByRole("alert")).toBeNull();
  click("Paste");
  expect(screen.queryByText("Paste")).toBeNull();
  expect(explorer.search("Resume").items.some((file) => file.parentId === "root")).toBe(true);
});

test("clipboard shortcuts leave the rename field alone and paste the latest name", () => {
  render(<App />);
  select("Resume.pdf");
  edit("Copy");
  edit("Rename");
  const input = screen.getByLabelText("File name");
  fireEvent.keyDown(input, { key: "x", ctrlKey: true });
  fireEvent.keyDown(input, { key: "v", ctrlKey: true });
  expect(explorer.canUndo()).toBe(false);
  fireEvent.change(input, { target: { value: "Portfolio.pdf" } });
  click("Rename");
  select("Documents");
  click("Paste");
  click("Paste");
  expect(explorer.search("Portfolio").total).toBe(3);
  expect(explorer.search("Portfolio copy 2.pdf").total).toBe(1);
});

test("deleting the last result on page two returns to page one", () => {
  render(<App />);
  fireEvent.change(screen.getByLabelText("Sort results"), { target: { value: "name-asc" } });
  click("Next page");
  const main = within(screen.getByRole("main"));
  fireEvent.click(main.getByText("Resume.pdf"));
  edit("Delete");
  click("Delete");
  expect(main.queryByText("No items to show")).toBeNull();
  expect(main.queryByRole("button", { name: "Next page" })).toBeNull();
  expect(main.getByText("Notes.txt")).toBeTruthy();
});
