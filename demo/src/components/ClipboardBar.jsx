import { ClipboardPaste, Copy, Scissors, X } from "lucide-react";

export default function ClipboardBar({ clipboard, folder }) {
  const { sources, cutting, reason, paste, clear } = clipboard;
  if (!sources.length) return null;
  const Icon = cutting ? Scissors : Copy;

  return (
    <div className="clipboard">
      <Icon size={17} />
      <div role="status">
        <strong title={sources.map((item) => item.name).join(", ")}>
          {sources.length === 1 ? sources[0].name : `${sources.length} items`}
        </strong>
        <small>
          {reason || `${cutting ? "Move" : "Copy"} to ${folder.name}`}
        </small>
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
