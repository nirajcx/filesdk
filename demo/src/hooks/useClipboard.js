import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { selectedRoots } from "../selection.js";

export function useClipboard({
  nodes,
  item,
  folder,
  actions,
  reveal,
  selection,
  onRemember,
}) {
  const [entry, setEntry] = useState(null);
  const [error, setError] = useState("");
  const cutting = entry?.mode === "cut";

  // A deleted source invalidates the whole batch. Never silently paste a subset.
  const sources = useMemo(() => {
    if (!entry || entry.ids.some((id) => !nodes[id])) return [];
    return selectedRoots(nodes, new Set(entry.ids)).map((id) => nodes[id]);
  }, [entry, nodes]);

  function clear() {
    setEntry(null);
    setError("");
  }

  function remember(mode) {
    const ids = selection ? selectedRoots(nodes, selection) : [item.id];
    if (!ids.length || ids.includes("root")) return;
    setEntry({ ids, mode });
    setError("");
    onRemember();
  }

  useEffect(() => {
    if (entry && !sources.length) clear();
  }, [entry, sources]);

  useEffect(() => {
    setError("");
  }, [folder.id, nodes]);

  const sourceIds = useMemo(
    () => new Set(sources.map((source) => source.id)),
    [sources],
  );
  let reason = "";
  if (sources.length) {
    for (let parent = folder; parent; parent = nodes[parent.parentId]) {
      if (sourceIds.has(parent.id)) {
        reason = "Choose a destination outside the selected folders.";
        break;
      }
    }
    if (cutting && sources.every((source) => source.parentId === folder.id)) {
      reason = "Choose a different folder.";
    }
  }

  function paste() {
    if (!sources.length || reason || selection) return;
    try {
      const ids = [...sourceIds];
      if (ids.length === 1) {
        const transfer = cutting ? actions.move : actions.copy;
        reveal(transfer(ids[0], folder.id));
      } else {
        const transfer = cutting ? actions.bulkMove : actions.bulkCopy;
        const results = transfer(ids, folder.id);
        reveal(results[0]);
      }
      setError("");
      if (cutting) clear();
    } catch (err) {
      setError(err.message);
    }
  }

  const shortcut = useEffectEvent((event) => {
    if (
      event.defaultPrevented ||
      event.target.closest?.(
        "input, textarea, select, [contenteditable], dialog",
      ) ||
      document.querySelector("dialog[open]") ||
      !window.getSelection()?.isCollapsed
    )
      return;

    if (
      event.key === "Escape" &&
      !selection &&
      !document.querySelector(".menu")
    )
      clear();
    if (
      !(event.ctrlKey || event.metaKey) ||
      event.altKey ||
      event.shiftKey ||
      event.repeat
    )
      return;
    const key = event.key.toLowerCase();
    if (key === "v" && sources.length && !selection) {
      event.preventDefault();
      paste();
    } else if (
      (selection ? selection.size > 0 : item.id !== "root") &&
      (key === "c" || key === "x")
    ) {
      event.preventDefault();
      remember(key === "x" ? "cut" : "copy");
    }
  });

  useEffect(() => {
    const onKeyDown = (event) => shortcut(event);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return {
    sources,
    cutting,
    cutIds: cutting ? sourceIds : null,
    reason,
    remember,
    paste,
    clear,
    error,
  };
}
