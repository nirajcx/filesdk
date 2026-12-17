import { useState } from "react";
import { Copy, Scissors, FolderInput, Trash2 } from "lucide-react";
import Dialog from "./Dialog.jsx";
import { ItemIcon } from "./Artwork.jsx";
import MoveDialog from "./MoveDialog.jsx";
import { selectedRoots } from "../selection.js";

function Confirmation({ nodes, selected, path, onDelete, onDismiss }) {
  const targets = selectedRoots(nodes, selected);
  const covered = selected.size - targets.length;
  const containsFolder = targets.some((id) => nodes[id].type === "folder");

  return (
    <Dialog
      title={`Delete ${selected.size} selected ${selected.size === 1 ? "item" : "items"}?`}
      description={
        containsFolder
          ? "Selected folders will be deleted with everything inside them, including unselected items."
          : "You can undo this in one step."
      }
      destructive
      submitLabel="Delete"
      disabled={!targets.length}
      onSubmit={() => onDelete(targets)}
      onDismiss={onDismiss}
    >
      <ul className="delete-list">
        {targets.map((id) => (
          <li key={id} className="delete-target">
            <ItemIcon item={nodes[id]} size={20} />
            <div>
              <strong>{nodes[id].name}</strong>
              <small>{path(nodes[id])}</small>
            </div>
          </li>
        ))}
      </ul>
      {covered > 0 && (
        <p className="dialog-note">
          {covered} selected {covered === 1 ? "item is" : "items are"} already
          inside the folders above.
        </p>
      )}
    </Dialog>
  );
}

export default function SelectionBar({
  groups,
  nodes,
  selected,
  setSelected,
  path,
  onDelete,
  onMove,
  remember,
  cancel,
}) {
  const [dialog, setDialog] = useState(null);
  const visible = groups.flatMap((group) => group.items.map((item) => item.id));
  const visibleCount = visible.filter((id) => selected.has(id)).length;
  const hidden = selected.size - visibleCount;
  const all = visible.length > 0 && visibleCount === visible.length;

  function toggleVisible() {
    const next = new Set(selected);
    for (const id of visible) {
      if (all) next.delete(id);
      else next.add(id);
    }
    setSelected(next);
  }

  return (
    <>
      <div className="selection-bar">
        <div role="status">
          <strong>{selected.size} selected</strong>
          {hidden > 0 && <small>{hidden} outside this view</small>}
        </div>
        <button onClick={toggleVisible} disabled={!visible.length}>
          {all ? "Deselect all visible" : "Select all visible"}
        </button>
        <button disabled={!selected.size} onClick={() => remember("copy")}>
          <Copy size={16} /> Copy
        </button>
        <button disabled={!selected.size} onClick={() => remember("cut")}>
          <Scissors size={16} /> Cut
        </button>
        <button disabled={!selected.size} onClick={() => setDialog("move")}>
          <FolderInput size={16} /> Move to…
        </button>
        <button
          className="danger"
          disabled={!selected.size}
          onClick={() => setDialog("delete")}
        >
          <Trash2 size={16} /> Delete selected
        </button>
        <button onClick={cancel}>Cancel</button>
      </div>
      {dialog === "move" && (
        <MoveDialog
          nodes={nodes}
          ids={selectedRoots(nodes, selected)}
          onMove={onMove}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog === "delete" && (
        <Confirmation
          nodes={nodes}
          selected={selected}
          path={path}
          onDelete={onDelete}
          onDismiss={() => setDialog(null)}
        />
      )}
    </>
  );
}
