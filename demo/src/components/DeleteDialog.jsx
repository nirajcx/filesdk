import Dialog from "./Dialog.jsx";
import { ItemIcon } from "./Artwork.jsx";

export default function DeleteDialog({ item, location, onDelete, onDismiss }) {
  const hasChildren = item.children?.length > 0;

  return (
    <Dialog
      title={`Delete ${item.type}?`}
      description={
        hasChildren
          ? "This will remove the folder and everything inside it. You can undo this change."
          : "You can undo this change."
      }
      submitLabel="Delete"
      destructive
      onSubmit={() => onDelete(item.id)}
      onDismiss={onDismiss}
    >
      <div className="delete-target">
        <ItemIcon item={item} size={22} />
        <div>
          <strong>{item.name}</strong>
          <small>{location}</small>
        </div>
      </div>
    </Dialog>
  );
}
