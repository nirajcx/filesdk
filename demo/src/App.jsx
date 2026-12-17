import Explorer from "./Explorer.jsx";
import { explorer } from "./explorer.js";
import { useFileExplorer } from "./hooks/useFileExplorer.js";
import { useActivity } from "./hooks/useActivity.js";

function handleSearch(query, options) {
  return explorer.search(query, options);
}

export default function App() {
  const nodes = useFileExplorer();
  const activities = useActivity();

  const actions = {
    createFile: (parentId, name) => explorer.createFile(parentId, name),
    createFolder: (parentId, name) => explorer.createFolder(parentId, name),
    rename: (id, name) => explorer.rename(id, name),
    delete: (id) => explorer.delete(id),
    move: (id, destinationId) => explorer.move(id, destinationId),
    copy: (id, destinationId) => explorer.copy(id, destinationId),
    bulkDelete: (ids) =>
      explorer.transaction((tx) => {
        for (const id of ids) tx.delete(id);
      }),
    bulkCopy: (ids, destinationId) =>
      explorer.transaction((tx) => ids.map((id) => tx.copy(id, destinationId))),
    bulkMove: (ids, destinationId) =>
      explorer.transaction((tx) => ids.map((id) => tx.move(id, destinationId))),
    undo: explorer.canUndo() ? () => explorer.undo() : undefined,
    redo: explorer.canRedo() ? () => explorer.redo() : undefined,
  };

  return (
    <Explorer
      nodes={nodes}
      search={handleSearch}
      actions={actions}
      activities={activities}
    />
  );
}
