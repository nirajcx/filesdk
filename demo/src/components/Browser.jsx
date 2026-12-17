import { memo } from "react";
import { Check, ChevronLeft, ChevronRight, FolderOpen } from "lucide-react";
import { Artwork, ItemIcon, format } from "./Artwork.jsx";

function Browser({
  groups,
  layout,
  cutIds,
  selected,
  selection,
  open,
  path,
  page,
  pages,
  turnPage,
}) {
  return (
    <>
      {!groups.some((group) => group.items.length) && (
        <div className="empty">
          <FolderOpen size={40} />
          No items to show
        </div>
      )}
      {groups.map(
        ({ label, items }) =>
          items.length > 0 && (
            <section key={label}>
              <h2>
                {label} <small>{items.length}</small>
              </h2>
              <div
                className={`${layout} ${items.every((item) => item.type === "folder") ? "folders" : ""}`}
              >
                {items.map((item) => (
                  <button
                    key={item.id}
                    className="card"
                    data-cut={cutIds?.has(item.id) ?? false}
                    role={selection ? "checkbox" : undefined}
                    aria-checked={
                      selection ? selection.has(item.id) : undefined
                    }
                    aria-pressed={selection ? undefined : selected === item.id}
                    onClick={() => open(item)}
                  >
                    {selection && (
                      <span aria-hidden="true" className="checkmark">
                        {selection.has(item.id) && (
                          <Check size={14} strokeWidth={3} />
                        )}
                      </span>
                    )}
                    <span className={`art ${format(item)}`}>
                      <Artwork item={item} />
                    </span>
                    <span className="caption">
                      <ItemIcon item={item} />
                      <span>
                        <strong>{item.name}</strong>
                        <small>
                          {item.path ||
                            (item.children
                              ? `${item.children.length} items`
                              : path(item))}
                        </small>
                      </span>
                    </span>
                    <ChevronRight className="enter" size={16} />
                  </button>
                ))}
              </div>
            </section>
          ),
      )}
      {pages > 1 && (
        <div className="pagination">
          <button
            disabled={page === 1}
            onClick={() => turnPage(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </button>
          {page} / {pages}
          <button
            disabled={page === pages}
            onClick={() => turnPage(page + 1)}
            aria-label="Next page"
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </>
  );
}

export default memo(Browser);
