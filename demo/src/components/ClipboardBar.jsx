import { ClipboardPaste, Copy, Scissors, X } from "lucide-react";

export default function ClipboardBar({ clipboard, folder }) {
  const { source, cutting, reason, paste, clear } = clipboard;
  if (!source) return null;
  const Icon = cutting ? Scissors : Copy;

  return (
    <div className="clipboard">
      <Icon size={17} />
      <div role="status">
        <strong>{source.name}</strong>
        <small>{reason || `${cutting ? "Move" : "Copy"} to ${folder.name}`}</small>
      </div>
      <button disabled={Boolean(reason)} onClick={paste}>
        <ClipboardPaste size={16} />
        Paste
      </button>
      <button aria-label="Clear clipboard" onClick={clear}>
        <X size={16} />
      </button>
    </div>
  );
}
