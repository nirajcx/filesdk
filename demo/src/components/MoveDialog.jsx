import { useState } from "react";
import Dialog from "./Dialog.jsx";
import { ItemIcon } from "./Artwork.jsx";

function destinations(nodes, excluded, folder = nodes.root, depth = 0) {
  const choices = [{ folder, depth }];
  for (const id of folder.children) {
    if (excluded.has(id) || nodes[id].type !== "folder") continue;
    choices.push(...destinations(nodes, excluded, nodes[id], depth + 1));
  }
  return choices;
}

export default function MoveDialog({ nodes, ids, onMove, onDismiss }) {
  const [destination, setDestination] = useState("");
  const choices = destinations(nodes, new Set(ids));
  const first = nodes[ids[0]];
  const commonParent = ids.every((id) => nodes[id].parentId === first.parentId)
    ? first.parentId
    : null;
  const hasTarget = choices.some(({ folder }) => folder.id !== commonParent);
  const subject = ids.length === 1 ? `“${first.name}”` : `${ids.length} items`;

  return (
    <Dialog
      title="Move to…"
      description={`Choose a folder for ${subject}.`}
      submitLabel="Move"
      disabled={!destination}
      onDismiss={onDismiss}
      onSubmit={() => onMove(ids, destination)}
    >
      <div
        className="destinations"
        role="radiogroup"
        aria-label="Destination folder"
      >
        {choices.map(({ folder, depth }) => (
          <label key={folder.id} style={{ paddingLeft: 12 + depth * 16 }}>
            <input
              type="radio"
              name="destination"
              value={folder.id}
              disabled={commonParent === folder.id}
              checked={destination === folder.id}
              onChange={() => setDestination(folder.id)}
            />
            <ItemIcon item={folder} />
            <span>{folder.name}</span>
            {commonParent === folder.id && <small>Current</small>}
          </label>
        ))}
      </div>
      {!hasTarget && (
        <p className="dialog-note">Create another folder to move this item.</p>
      )}
    </Dialog>
  );
}
