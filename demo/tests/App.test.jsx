import { StrictMode } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import App from "../src/App.jsx";
import Explorer from "../src/Explorer.jsx";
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

test("grid and list distinguish same-name search results by type and location", () => {
  const docs = explorer.search("Documents").items[0];
  explorer.createFile(docs.id, "Images");
  render(<App />);
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "images" },
  });

  const results = within(screen.getByRole("main"));
  function checkMatches() {
    expect(
      results.getByRole("button", { name: /Images Folder · My Files$/ }),
    ).toBeDefined();
    expect(
      results.getByRole("button", {
        name: /Images File · My Files \/ Documents$/,
      }),
    ).toBeDefined();
  }

  checkMatches();
  click("List view");
  checkMatches();
  fireEvent.change(screen.getByLabelText("Filter by type"), {
    target: { value: "file" },
  });
  expect(results.queryByText("Folder · My Files")).toBeNull();
  expect(results.getByText("File · My Files / Documents")).toBeDefined();
});

test("search reacts to edits while the details panel is closed", () => {
  render(<App />);
  select("Resume.pdf");
  click("Close details");
  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "resume" },
  });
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
  expect(
    explorer.search("Resume").items.some((file) => file.parentId === "root"),
  ).toBe(true);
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
  fireEvent.change(screen.getByLabelText("Sort results"), {
    target: { value: "name-asc" },
  });
  click("Next page");
  const main = within(screen.getByRole("main"));
  fireEvent.click(main.getByText("Resume.pdf"));
  edit("Delete");
  click("Delete");
  expect(main.queryByText("No items to show")).toBeNull();
  expect(main.queryByRole("button", { name: "Next page" })).toBeNull();
  expect(main.getByText("Notes.txt")).toBeTruthy();
});

test("bulk delete skips selected descendants and keeps selection after failure", () => {
  const docs = explorer.search("Documents").items[0];
  const nested = explorer.createFolder(docs.id, "Nested");
  explorer.createFile(nested.id, "Draft.txt");
  const notes = explorer.search("Notes").items[0];
  const bulkDelete = vi.fn().mockImplementationOnce(() => {
    throw new Error("Delete failed");
  });
  render(<Explorer nodes={explorer.getSnapshot()} actions={{ bulkDelete }} />);
  click("Select");
  for (const name of [/Draft.txt/, /Resume.pdf/, /^Documents/, /Notes.txt/]) {
    fireEvent.click(screen.getByRole("checkbox", { name }));
  }
  click("Delete selected");
  expect(screen.getByText(/2 selected items are already/)).toBeTruthy();
  click("Delete");
  expect(bulkDelete).toHaveBeenCalledWith([docs.id, notes.id]);
  expect(screen.getByRole("alert").textContent).toBe("Delete failed");
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(4);
  click("Delete");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
});

test("selection survives paging and layout changes and Escape exits selection", () => {
  render(<App />);
  fireEvent.change(screen.getByLabelText("Sort results"), {
    target: { value: "name-asc" },
  });
  click("Select");
  click("Select all visible");
  expect(screen.getByText("6 selected")).toBeTruthy();
  click("Next page");
  expect(screen.getByText("6 outside this view")).toBeTruthy();
  click("List view");
  click("Select all visible");
  expect(screen.getByText("7 selected")).toBeTruthy();
  click("Deselect all visible");
  click("Previous page");
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(6);
  fireEvent.keyDown(document.body, { key: "Escape" });
  expect(screen.queryByRole("checkbox")).toBeNull();
});

function chooseItems(...names) {
  click("Select");
  for (const name of names) {
    fireEvent.click(screen.getByRole("checkbox", { name }));
  }
}

test("bulk delete records one event and one undo restores the full selection", () => {
  render(<App />);
  const before = explorer.getSnapshot();
  chooseItems(/Resume.pdf/, /^Documents/, /Photo.png/);
  click("Delete selected");
  click("Delete");
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(explorer.search("Resume").total).toBe(0);
  expect(explorer.search("Photo").total).toBe(0);
  expect(explorer.search("Project Plan").total).toBe(0);
  expect(explorer.search("Logo").total).toBe(1);
  click("Toggle details");
  expect(screen.getAllByText("Applied changes together")).toHaveLength(1);
  click("Undo");
  expect(explorer.getSnapshot()).toBe(before);
  expect(explorer.canUndo()).toBe(false);
  click("Redo");
  expect(explorer.search("Documents").total).toBe(0);
});

test("bulk copy skips nested selections, keeps the clipboard and supports repeated paste", () => {
  render(<App />);
  const before = explorer.getSnapshot();
  chooseItems(/^Documents/, /Resume.pdf/, /Notes.txt/);
  click("Copy");
  select("Images");
  click("Paste");
  expect(explorer.search("Resume").total).toBe(2);
  expect(explorer.search("Notes").total).toBe(2);
  click("Paste");
  expect(explorer.search("Documents copy").total).toBe(1);
  expect(explorer.search("Resume").total).toBe(3);
  click("Undo");
  expect(explorer.search("Resume").total).toBe(2);
  click("Undo");
  expect(explorer.getSnapshot()).toBe(before);
});

test("a conflicting move rolls back earlier edits and the selection can be retried", () => {
  render(<App />);
  const images = explorer.search("Images").items[0];
  act(() => {
    explorer.createFile(images.id, "Resume.pdf");
  });
  const before = explorer.getSnapshot();
  chooseItems(/Notes.txt/, /Resume.pdf.*Documents/);
  click("Move to…");
  fireEvent.click(screen.getByRole("radio", { name: "Images" }));
  click("Move");
  expect(screen.getByRole("alert").textContent).toMatch(/already exists/);
  expect(explorer.getSnapshot()).toBe(before);
  expect(screen.getAllByRole("checkbox", { checked: true })).toHaveLength(2);
  fireEvent.click(screen.getByRole("radio", { name: "Documents" }));
  click("Move");
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(explorer.search("Notes").items[0].path).toBe(
    "My Files / Documents / Notes.txt",
  );
  click("Undo");
  expect(explorer.getSnapshot()).toBe(before);
});

test("keyboard cut and paste move both files together and clear the clipboard", () => {
  render(<App />);
  const before = explorer.getSnapshot();
  chooseItems(/Resume.pdf/, /Project Plan/);
  fireEvent.keyDown(document.body, { key: "x", metaKey: true });
  select("Documents");
  expect(screen.getByRole("button", { name: "Paste" }).disabled).toBe(true);
  select("Images");
  fireEvent.keyDown(document.body, { key: "v", metaKey: true });
  expect(screen.queryByText("Paste")).toBeNull();
  const images = explorer.search("Images").items[0];
  expect(images.children).toHaveLength(4);
  click("Undo");
  expect(explorer.getSnapshot()).toBe(before);
});

test("a deleted source invalidates the entire batch and descendants cannot be destinations", () => {
  render(<App />);
  const docs = explorer.search("Documents").items[0];
  act(() => {
    explorer.createFolder(docs.id, "Nested");
  });
  chooseItems(/^Documents/, /Notes.txt/);
  click("Copy");
  select("Nested");
  expect(screen.getByRole("button", { name: "Paste" }).disabled).toBe(true);
  act(() => {
    explorer.delete(docs.id);
  });
  expect(screen.queryByText("Paste")).toBeNull();
  click("Undo");
  expect(screen.queryByText("Paste")).toBeNull();
});
