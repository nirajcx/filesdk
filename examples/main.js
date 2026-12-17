import { FileExplorerSDK } from "../sdk/index.js";

const sdk = new FileExplorerSDK();

const documents = sdk.createFolder("root", "Documents");
sdk.createFile(documents.id, "Resume.pdf");
sdk.createFile(documents.id, "Project Plan.docx");

const images = sdk.createFolder("root", "Images");
sdk.createFile(images.id, "Photo.png");
sdk.createFile(images.id, "Logo.svg");

sdk.createFile("root", "Notes.txt");

console.log("Search by name:", sdk.search("  RESUME  "));
console.log("Folders:", sdk.search("", { type: "folder" }));

const results = sdk.search("", {
  type: "file",
  sortBy: "name",
  order: "asc",
  page: 2,
  pageSize: 2,
});

console.log(`Page ${results.page} of ${results.totalPages} (${results.total} files)`);
console.table(results.items.map(({ name, type, path }) => ({ name, type, path })));

console.log(sdk.getSnapshot());

console.log("Complete Tree");
console.dir(sdk.getTree(), { depth: null });

console.log("--------------------");
console.log("Documents Tree");
console.dir(sdk.getTree(documents.id), { depth: null });

const renamed = sdk.rename(documents.id, "Personal");
console.log("Before rename:", documents.name);
console.log("After rename:", renamed.name);
console.log("Same ID:", documents.id === renamed.id);

try {
  sdk.rename(documents.id, "images");
} catch (error) {
  console.log("Duplicate name:", error.message);
}

const projects = sdk.createFolder(documents.id, "Projects");
const app = sdk.createFile(projects.id, "App.jsx");

const backup = sdk.copy(documents.id, images.id);
console.log("Copied folder:", backup.name);
console.log("New folder ID:", backup.id !== documents.id);

const firstCopy = sdk.copy(app.id, projects.id);
const secondCopy = sdk.copy(app.id, projects.id);
console.log("Repeated copies:", firstCopy.name, secondCopy.name);

try {
  sdk.copy(documents.id, projects.id);
} catch (error) {
  console.log("Invalid destination:", error.message);
}

console.log("Before Delete");
console.dir(sdk.getTree(), { depth: null });

sdk.delete(documents.id);

console.log("Remaining App.jsx matches:", sdk.search("App.jsx").items);

console.log("Backup after deleting the original:");
console.dir(sdk.getTree(backup.id), { depth: null });

console.log("After Delete");
console.dir(sdk.getTree(), { depth: null });

try {
  console.log(sdk.getItem(app.id));
} catch (error) {
  console.log(error.message);
}

try {
  sdk.delete("root");
} catch (error) {
  console.log(error.message);
}

console.log("Undo and redo a folder deletion");

sdk.undo();
console.log("Restored nested file:", sdk.getItem(app.id).name);
console.log("Can redo:", sdk.canRedo());

sdk.redo();
console.log(
  "Original folder still exists:",
  Object.hasOwn(sdk.getSnapshot(), documents.id),
);

sdk.undo();
sdk.rename(app.id, "Main.jsx");
console.log("Can redo after a new edit:", sdk.canRedo());

console.log("Watching file changes");

const unsubscribe = sdk.subscribe(({ type, item }) => {
  console.log("Event:", type, item?.name ?? "");
});

const draft = sdk.createFile("root", "Draft.txt");
sdk.rename(draft.id, "Draft.txt"); // Same name, no event
sdk.rename(draft.id, "Final.txt");
sdk.undo();
sdk.redo();

unsubscribe();
sdk.delete(draft.id);
console.log("File deleted after unsubscribe:", !Object.hasOwn(sdk.getSnapshot(), draft.id));
