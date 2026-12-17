export function loadSampleData(tx) {
  const documents = tx.createFolder("root", "Documents");
  tx.createFile(documents.id, "Resume.pdf");
  tx.createFile(documents.id, "Project Plan.docx");

  const images = tx.createFolder("root", "Images");
  tx.createFile(images.id, "Photo.png");
  tx.createFile(images.id, "Logo.svg");

  tx.createFile("root", "Notes.txt");
}
