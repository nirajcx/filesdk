import { useState } from "react";
import Dialog from "./Dialog.jsx";
import { ItemIcon } from "./Artwork.jsx";

function destinations(nodes, sourceId, folder = nodes.root, depth = 0) {
  const choices = [{ folder, depth }];
  for (const id of folder.children) {
    if (id === sourceId || nodes[id].type !== "folder") continue;
    choices.push(...destinations(nodes, sourceId, nodes[id], depth + 1));
  }
  return choices;
}

export default function MoveDialog({ nodes, item, onMove, onDismiss }) {
  const [destination, setDestination] = useState("");
  const choices = destinations(nodes, item.id);
  const hasTarget = choices.some(({ folder }) => folder.id !== item.parentId);

  return (
    <Dialog
      title="Move to…"
      description={`Choose a folder for “${item.name}”.`}
      submitLabel="Move"
      disabled={!destination}
      onDismiss={onDismiss}
      onSubmit={() => onMove(item.id, destination)}
    >
      <div className="destinations" role="radiogroup" aria-label="Destination folder">
        {choices.map(({ folder, depth }) => (
          <label key={folder.id} style={{ paddingLeft: 12 + depth * 16 }}>
            <input
              type="radio"
              name="destination"
              value={folder.id}
              disabled={item.parentId === folder.id}
              checked={destination === folder.id}
              onChange={() => setDestination(folder.id)}
            />
            <ItemIcon item={folder} />
            <span>{folder.name}</span>
            {item.parentId === folder.id && <small>Current</small>}
          </label>
        ))}
      </div>
      {!hasTarget && <p className="dialog-note">Create another folder to move this item.</p>}
    </Dialog>
  );
}
