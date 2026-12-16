import { FileExplorerSDK } from "../sdk/index.js";

const sdk = new FileExplorerSDK();

const documents = sdk.createFolder("root", "Documents");

sdk.createFile(documents.id, "Resume.pdf");
sdk.createFile(documents.id, "Project Plan.docx");

const images = sdk.createFolder("root", "Images");

sdk.createFile(images.id, "Photo.png");
sdk.createFile(images.id, "Logo.svg");

sdk.createFile("root", "Notes.txt");

console.log(sdk.getSnapshot());

console.log("Complete Tree");

console.dir(sdk.getTree(), {
  depth: null,
});

console.log("--------------------");

console.log("Documents Tree");

console.dir(sdk.getTree(documents.id), {
  depth: null,
});

const renamed = sdk.rename(documents.id, "Personal");
console.log("Before rename:", documents.name);
console.log("After rename:", renamed.name);
console.log("Same ID:", documents.id === renamed.id);

try {
  sdk.rename(documents.id, "images");
} catch (error) {
  console.log("Duplicate name:", error.message);
}
