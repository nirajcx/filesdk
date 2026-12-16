import { FileExplorerSDK } from "../sdk/index.js";

const sdk = new FileExplorerSDK();

const documents = sdk.createFolder("root", "Documents");

const images = sdk.createFolder("root", "Images");

const projects = sdk.createFolder(documents.id, "Projects");

console.log(sdk.getItem("root"));
console.log("-----------------------------");

console.log(documents.children);
console.log("-----------------------------");


console.log(sdk.getItem(documents.id).children);
console.log("-----------------------------");


try {
  sdk.createFolder("root", "documents");
} catch (error) {
  console.log(error.message);
}

console.log(sdk.getItem("root"));
