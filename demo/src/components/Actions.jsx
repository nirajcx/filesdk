import { useRef, useState } from "react";
import {
  Plus,
  Copy,
  Scissors,
  FolderInput,
  Trash2,
  Pencil,
  FilePlus,
  FolderPlus,
  Ellipsis,
} from "lucide-react";
import MoveDialog from "./MoveDialog.jsx";
import DeleteDialog from "./DeleteDialog.jsx";
import NameDialog from "./NameDialog.jsx";

const create = [
  ["createFile", "New file", FilePlus],
  ["createFolder", "New folder", FolderPlus],
];
const edit = [
  ["rename", "Rename", Pencil],
  ["copy", "Copy", Copy],
  ["cut", "Cut", Scissors],
  ["move", "Move to…", FolderInput],
  ["delete", "Delete", Trash2],
];

export default function Actions({
  actions,
  nodes,
  clipboard,
  item,
  folder,
  location,
  itemLocation,
  onReveal,
  onDeleted,
}) {
  const [menu, setMenu] = useState(null);
  const [dialog, setDialog] = useState(null);
  const newButton = useRef(null);
  const editButton = useRef(null);

  function closeMenu() {
    const trigger = menu === create ? newButton : editButton;
    trigger.current?.focus();
    setMenu(null);
  }

  function choose(key) {
    closeMenu();
    if (key === "copy" || key === "cut") clipboard.remember(key);
    else setDialog(key);
  }

  const dismiss = () => setDialog(null);
  const file = dialog === "createFile";

  function move([id], destinationId) {
    const moved = actions.move(id, destinationId);
    if (clipboard.cutIds?.has(id)) clipboard.clear();
    onReveal(moved);
  }

  function remove(id) {
    actions.delete(id);
    onDeleted(item);
  }

  return (
    <>
      <div
        className="actions"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null);
        }}
        onKeyDown={(event) => {
          if (menu && event.key === "Escape") closeMenu();
        }}
      >
        {item.id !== "root" && (
          <button
            ref={editButton}
            aria-label="Item actions"
            title={`Actions for ${item.name}`}
            aria-expanded={menu === edit}
            onClick={() => setMenu(menu === edit ? null : edit)}
          >
            <Ellipsis size={19} />
          </button>
        )}
        <button
          ref={newButton}
          className="primary"
          aria-expanded={menu === create}
          onClick={() => setMenu(menu === create ? null : create)}
        >
          <Plus size={17} /> New
        </button>
        {menu && (
          <div className="menu">
            {menu === edit && <small>{item.name}</small>}
            {menu.map(([key, label, Icon]) => (
              <button
                key={key}
                className={key === "delete" ? "danger" : undefined}
                onClick={() => choose(key)}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
        )}
      </div>
      {dialog === "move" && (
        <MoveDialog
          nodes={nodes}
          ids={[item.id]}
          onDismiss={dismiss}
          onMove={move}
        />
      )}
      {dialog === "delete" && (
        <DeleteDialog
          item={item}
          location={itemLocation}
          onDismiss={dismiss}
          onDelete={remove}
        />
      )}
      {dialog === "rename" && (
        <NameDialog
          title={`Rename ${item.type}`}
          type={item.type}
          initialName={item.name}
          location={itemLocation}
          submitLabel="Rename"
          onDismiss={dismiss}
          onSubmit={(name) => actions.rename(item.id, name)}
        />
      )}
      {(file || dialog === "createFolder") && (
        <NameDialog
          title={file ? "New file" : "New folder"}
          type={file ? "file" : "folder"}
          location={location}
          submitLabel="Create"
          onDismiss={dismiss}
          onSubmit={(name) => onReveal(actions[dialog](folder.id, name))}
        />
      )}
    </>
  );
}
