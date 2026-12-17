import { useLayoutEffect, useRef, useState } from "react";
import Dialog from "./Dialog.jsx";

export default function NameDialog({
  title,
  location,
  type,
  initialName = "",
  submitLabel,
  onSubmit,
  onDismiss,
}) {
  const input = useRef(null);
  const [name, setName] = useState(initialName);

  useLayoutEffect(() => {
    const field = input.current;
    field.focus();
    // Select just the stem of a filename so typing preserves its extension.
    const dot = initialName.lastIndexOf(".");
    const end = type === "file" && dot > 0 ? dot : initialName.length;
    field.setSelectionRange(0, end);
  }, [initialName, type]);

  return (
    <Dialog
      title={title}
      description={`In ${location}`}
      submitLabel={submitLabel}
      disabled={!name.trim() || name.trim() === initialName}
      onSubmit={() => onSubmit(name.trim())}
      onDismiss={onDismiss}
    >
      <label htmlFor="item-name">{type === "file" ? "File name" : "Folder name"}</label>
      <input
        id="item-name"
        ref={input}
        autoComplete="off"
        spellCheck={false}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
    </Dialog>
  );
}
