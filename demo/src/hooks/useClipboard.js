import { useEffect, useEffectEvent, useState } from "react";

export function useClipboard({ nodes, item, folder, actions, reveal }) {
  const [entry, setEntry] = useState(null);
  const [error, setError] = useState("");
  const source = entry && nodes[entry.id];
  const cutting = entry?.mode === "cut";
  const transfer = cutting ? actions.move : actions.copy;

  function clear() {
    setEntry(null);
    setError("");
  }

  function remember(mode) {
    if (item.id === "root") return;
    setEntry({ id: item.id, mode });
    setError("");
  }

  // Removing the source or a parent invalidates the clipboard, even after undo.
  useEffect(() => {
    if (entry && !source) clear();
  }, [entry, source]);

  // A paste error belongs to the destination and snapshot that produced it.
  useEffect(() => {
    setError("");
  }, [folder.id, nodes]);

  let reason = "";
  if (source) {
    for (let parent = folder; parent; parent = nodes[parent.parentId]) {
      if (parent.id === source.id) {
        reason = "Choose a folder outside this folder.";
        break;
      }
    }
    if (cutting && source.parentId === folder.id) reason = "Choose a different folder.";
  }

  function paste() {
    if (!source || reason) return;
    try {
      const result = transfer(source.id, folder.id);
      reveal(result);
      setError("");
      if (cutting) clear();
    } catch (err) {
      setError(err.message);
    }
  }

  const shortcut = useEffectEvent((event) => {
    if (
      event.defaultPrevented ||
      event.target.closest("input, textarea, select, [contenteditable], dialog") ||
      document.querySelector("dialog[open]") ||
      !window.getSelection()?.isCollapsed
    )
      return;
    if (event.key === "Escape" && !document.querySelector(".menu")) clear();
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.repeat)
      return;
    const key = event.key.toLowerCase();
    if (key === "v" && source) {
      event.preventDefault();
      paste();
    } else if (item.id !== "root" && (key === "c" || key === "x")) {
      event.preventDefault();
      remember(key === "x" ? "cut" : "copy");
    }
  });

  useEffect(() => {
    const onKeyDown = (event) => shortcut(event);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return { source, cutting, reason, remember, paste, clear, error };
}
