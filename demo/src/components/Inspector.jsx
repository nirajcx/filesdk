import { memo } from "react";
import { X } from "lucide-react";
import ActivityPanel from "./ActivityPanel.jsx";
import { Artwork, format } from "./Artwork.jsx";

function Inspector({ item, path, close, activities }) {
  const folder = item.type === "folder";
  const type = format(item);
  return (
    <aside className="inspector" aria-label="Details">
      <div className="row">
        <h2>Details</h2>
        <button onClick={close} aria-label="Close details">
          <X size={18} />
        </button>
      </div>
      <div className={`art large ${format(item)}`}>
        <Artwork item={item} />
      </div>
      <h3>{item.name}</h3>
      <dl>
        <dt>Type</dt>
        <dd>
          {folder
            ? "Folder"
            : type === "file"
              ? "File"
              : type.toUpperCase() + " file"}
        </dd>
        <dt>Location</dt>
        <dd>{path || "Root"}</dd>
        {folder && (
          <>
            <dt>Contains</dt>
            <dd>
              {item.children.length}{" "}
              {item.children.length === 1 ? "item" : "items"}
            </dd>
          </>
        )}
      </dl>
      <ActivityPanel activities={activities} />
    </aside>
  );
}

export default memo(Inspector);
