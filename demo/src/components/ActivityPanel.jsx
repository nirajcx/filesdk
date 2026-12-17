import { memo, useState } from "react";
import {
  Copy,
  FilePlus,
  FolderInput,
  FolderPlus,
  History,
  Layers,
  Pencil,
  Redo2,
  Trash2,
  Undo2,
} from "lucide-react";

const events = {
  createFile: [FilePlus, "Created file"],
  createFolder: [FolderPlus, "Created folder"],
  rename: [Pencil, "Renamed to"],
  move: [FolderInput, "Moved"],
  copy: [Copy, "Copied"],
  delete: [Trash2, "Deleted"],
  undo: [Undo2, "Undid last change"],
  redo: [Redo2, "Redid last change"],
  transaction: [Layers, "Applied changes together"],
};

const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
const previewSize = 4;

function ActivityPanel({ activities = [] }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? activities : activities.slice(0, previewSize);

  return (
    <section className="activity" aria-labelledby="activity-title">
      <h2 id="activity-title">
        <History size={17} /> Recent activity
      </h2>
      {!activities.length && <p>Changes you make to files and folders will appear here.</p>}
      <ol id="activity-list" aria-live="polite" aria-relevant="additions">
        {visible.map(({ id, type, name, timestamp }) => {
          const [Icon, label] = events[type] ?? [History, "Updated"];
          const date = new Date(timestamp);
          return (
            <li key={id}>
              <span className={`event-icon ${type}`}>
                <Icon size={15} aria-hidden="true" />
              </span>
              <div>
                {label}
                {name && <strong title={name}>{name}</strong>}
              </div>
              <time dateTime={date.toISOString()} title={date.toLocaleString()}>
                {clock.format(date)}
              </time>
            </li>
          );
        })}
      </ol>
      {activities.length > previewSize && (
        <button
          aria-expanded={expanded}
          aria-controls="activity-list"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : `Show all ${activities.length}`}
        </button>
      )}
    </section>
  );
}

export default memo(ActivityPanel);
