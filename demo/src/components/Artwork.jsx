import { File, FileText, Image, PenTool, Folder, FileType } from "lucide-react";

export function format(item) {
  if (item.type === "folder") return "folder";
  const extension = item.name.split(".").pop().toLowerCase();
  return item.name.includes(".") && ["pdf", "docx", "png", "svg", "txt"].includes(extension)
    ? extension
    : "file";
}

const icons = {
  folder: Folder,
  pdf: FileType,
  docx: FileText,
  png: Image,
  svg: PenTool,
  txt: FileText,
};

export function ItemIcon({ item, size = 17 }) {
  const kind = format(item);
  const Icon = icons[kind] || File;
  return <Icon size={size} className={kind} aria-hidden="true" />;
}

export function Artwork({ item }) {
  const kind = format(item);
  if (kind === "folder") return <span className="folder-art" aria-hidden="true" />;
  if (kind === "png") return <img src="/mountains.svg" alt="" />;
  if (kind === "svg") {
    return (
      <svg viewBox="0 0 100 100" className="logo-art" aria-hidden="true">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle} 50 50)`}
            fill="currentColor"
            d="M54 39V8C70 8 77 18 73 31L54 39Z"
          />
        ))}
      </svg>
    );
  }
  return (
    <span className={`paper ${kind}`} aria-hidden="true">
      <b>{kind === "pdf" ? "PDF" : kind === "docx" ? "W" : kind === "txt" ? "TXT" : "FILE"}</b>
      <i />
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
