import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  ChevronRight,
  FolderOpen,
  LayoutGrid,
  List,
  Menu,
  PanelRight,
  Redo2,
  Search,
  ListChecks,
  Undo2,
  X,
} from "lucide-react";
import { useClipboard } from "./hooks/useClipboard.js";
import ClipboardBar from "./components/ClipboardBar.jsx";
import Actions from "./components/Actions.jsx";
import Browser from "./components/Browser.jsx";
import FileTree from "./components/FileTree.jsx";
import SelectionBar from "./components/SelectionBar.jsx";
import Inspector from "./components/Inspector.jsx";

function ancestors(nodes, item) {
  const path = [];
  for (
    let parent = nodes[item.parentId];
    parent;
    parent = nodes[parent.parentId]
  ) {
    path.unshift(parent);
  }
  return path;
}

function folderGroups(nodes, folder) {
  const children = folder.children.map((id) => nodes[id]);
  const overview = folder.id === "root";
  const files = overview ? Object.values(nodes) : children;
  return [
    {
      label: "Folders",
      items: children.filter((item) => item.type === "folder"),
    },
    {
      label: overview ? "All files" : "Files",
      items: files.filter((item) => item.type === "file"),
    },
  ];
}

export default function Explorer({
  nodes,
  search,
  initialSelection = "root",
  actions = {},
  activities,
}) {
  const [folderId, setFolderId] = useState("root");
  const [selectedId, setSelectedId] = useState(initialSelection);
  const [expanded, setExpanded] = useState(
    () =>
      new Set([
        "root",
        ...nodes.root.children.filter((id) => nodes[id].type === "folder"),
      ]),
  );
  // null means normal browsing. An empty Set keeps selection mode active.
  const [selection, setSelection] = useState(null);
  const [details, setDetails] = useState(() => window.innerWidth > 1050);
  const [sidebar, setSidebar] = useState(false);
  const [layout, setLayout] = useState("grid");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(1);
  const input = useRef(null);

  useEffect(() => {
    function focusSearch(event) {
      if (event.target.closest?.("dialog")) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current.focus();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const selecting = selection !== null;
  useEffect(() => {
    if (!selecting) return;
    function cancelSelection(event) {
      if (
        event.key === "Escape" &&
        !event.target.closest?.("dialog, input, select")
      ) {
        setSelection(null);
      }
    }
    window.addEventListener("keydown", cancelSelection);
    return () => window.removeEventListener("keydown", cancelSelection);
  }, [selecting]);

  const folder = nodes[folderId] || nodes.root;
  const selected = nodes[selectedId] || folder;
  const path = useCallback(
    (item) =>
      ancestors(nodes, item)
        .map((parent) => parent.name)
        .join(" / "),
    [nodes],
  );
  const overview = folder.id === "root";
  const searching = Boolean(query.trim()) || type !== "all" || Boolean(sort);

  // Search reads the SDK directly. A new snapshot invalidates cached results.
  const { groups, pages } = useMemo(() => {
    if (!searching) return { groups: folderGroups(nodes, folder) };
    const [sortBy, order] = (sort || "name-asc").split("-");
    const result = search(query, { type, sortBy, order, page, pageSize: 6 });
    return {
      groups: [{ label: "Results", items: result.items }],
      pages: result.totalPages,
    };
  }, [nodes, folder, searching, search, query, type, sort, page]);

  // An edit can remove the last page. Correct it before painting empty results.
  if (pages !== undefined && page > Math.max(1, pages)) {
    setPage(Math.max(1, pages));
  }

  const clearSearch = useCallback(() => {
    setQuery("");
    setType("all");
    setSort("");
    setPage(1);
  }, []);

  const clipboard = useClipboard({
    nodes,
    item: selected,
    folder,
    actions,
    reveal,
    selection,
    onRemember: () => setSelection(null),
  });

  // History changes can remove selected items while the toolbar is open.
  if (selection && [...selection].some((id) => !nodes[id])) {
    setSelection(new Set([...selection].filter((id) => nodes[id])));
  }

  const toggleSelection = useCallback((item) => {
    setSelection((ids) => {
      const next = new Set(ids);
      if (next.has(item.id)) next.delete(item.id);
      else next.add(item.id);
      return next;
    });
  }, []);

  function moveSelection(ids, destinationId) {
    const moved = actions.bulkMove(ids, destinationId);
    if (ids.some((id) => clipboard.cutIds?.has(id))) clipboard.clear();
    setSelection(null);
    reveal(moved[0]);
  }

  function deleteSelection(ids) {
    actions.bulkDelete(ids);
    setSelection(null);
    const removed = [...ancestors(nodes, folder), folder].find((item) =>
      ids.includes(item.id),
    );
    const nextFolder = removed ? removed.parentId : folder.id;
    setFolderId(nextFolder);
    setSelectedId(nextFolder);
  }

  function reveal(item) {
    setFolderId(item.parentId);
    clearSearch();
    setSelectedId(item.id);
    setExpanded(
      (ids) =>
        new Set([...ids, ...ancestors(nodes, item).map((parent) => parent.id)]),
    );
  }

  function showAfterDelete(item) {
    const nextFolder = folder.id === item.id ? item.parentId : folder.id;
    setFolderId(nextFolder);
    setSelectedId(nextFolder);
  }

  // A visible tree row already has all its parents expanded.
  const open = useCallback(
    (item) => {
      setSelectedId(item.id);
      setSidebar(false);
      if (item.type === "folder") {
        setFolderId(item.id);
        setExpanded((ids) =>
          ids.has(item.id) ? ids : new Set(ids).add(item.id),
        );
        clearSearch();
      } else {
        setDetails(true);
      }
    },
    [clearSearch],
  );

  const openResult = useCallback(
    (item) => {
      const parents = ancestors(nodes, item).map((parent) => parent.id);
      setExpanded((ids) =>
        parents.every((id) => ids.has(id))
          ? ids
          : new Set([...ids, ...parents]),
      );
      open(item);
    },
    [nodes, open],
  );

  const toggle = useCallback((id) => {
    setExpanded((ids) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const closeDetails = useCallback(() => setDetails(false), []);

  return (
    <div
      className={`app ${details ? "show-details" : ""} ${sidebar ? "show-tree" : ""}`}
    >
      <header>
        <button
          className="mobile"
          aria-label="Toggle folders"
          onClick={() => setSidebar(!sidebar)}
        >
          <Menu size={20} />
        </button>
        <div className="brand">
          <span>
            <FolderOpen size={22} />
          </span>
          File Explorer
        </div>
        <label className="search">
          <Search size={18} />
          <input
            type="search"
            ref={input}
            placeholder="Search files and folders"
            aria-label="Search files and folders"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <kbd>⌘ K</kbd>
        </label>
        <div className="history">
          <button
            aria-label="Undo"
            title="Undo"
            disabled={!actions.undo}
            onClick={actions.undo}
          >
            <Undo2 size={18} />
          </button>
          <button
            aria-label="Redo"
            title="Redo"
            disabled={!actions.redo}
            onClick={actions.redo}
          >
            <Redo2 size={18} />
          </button>
          <button
            aria-label="Toggle details"
            aria-pressed={details}
            onClick={() => {
              setSidebar(false);
              setDetails(!details);
            }}
          >
            <PanelRight size={19} />
          </button>
        </div>
      </header>
      <nav aria-label="File tree">
        <div className="row">
          <h2>Browse</h2>
          <button
            className="mobile"
            aria-label="Close folders"
            onClick={() => setSidebar(false)}
          >
            <X size={16} />
          </button>
        </div>
        <ul>
          <FileTree
            nodes={nodes}
            expanded={expanded}
            toggle={toggle}
            cutIds={selection ? null : clipboard.cutIds}
            selected={selected.id}
            current={folder.id}
            open={open}
          />
        </ul>
      </nav>
      <main>
        {(!overview || searching) && (
          <div className="crumbs">
            {[...ancestors(nodes, folder), folder].map((item) => (
              <button key={item.id} onClick={() => openResult(item)}>
                {item.name}
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
        )}
        <div className="row">
          <h1>{searching ? "Search results" : folder.name}</h1>
          {!selection && (
            <div className="file-tools">
              <button
                className="select-mode"
                onClick={() => setSelection(new Set())}
              >
                <ListChecks size={17} /> Select
              </button>
              <Actions
                actions={actions}
                item={selected}
                folder={folder}
                location={[path(folder), folder.name]
                  .filter(Boolean)
                  .join(" / ")}
                itemLocation={path(selected)}
                nodes={nodes}
                clipboard={clipboard}
                onReveal={reveal}
                onDeleted={showAfterDelete}
              />
            </div>
          )}
        </div>
        <div className="tools">
          <select
            aria-label="Filter by type"
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All types</option>
            <option value="file">Files</option>
            <option value="folder">Folders</option>
          </select>
          <label className="sort">
            <ArrowDownUp size={15} />
            <select
              aria-label="Sort results"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Sort by</option>
              <option value="name-asc">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
              <option value="type-asc">Type A–Z</option>
              <option value="type-desc">Type Z–A</option>
            </select>
          </label>
          {searching && <button onClick={clearSearch}>Clear</button>}
          <div className="views">
            <button
              aria-label="Grid view"
              aria-pressed={layout === "grid"}
              onClick={() => setLayout("grid")}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              aria-label="List view"
              aria-pressed={layout === "list"}
              onClick={() => setLayout("list")}
            >
              <List size={18} />
            </button>
          </div>
        </div>
        {selection ? (
          <SelectionBar
            groups={groups}
            nodes={nodes}
            selected={selection}
            setSelected={setSelection}
            path={path}
            onDelete={deleteSelection}
            onMove={moveSelection}
            remember={clipboard.remember}
            cancel={() => setSelection(null)}
          />
        ) : (
          <ClipboardBar clipboard={clipboard} folder={folder} />
        )}
        {!selection && clipboard.error && <p role="alert">{clipboard.error}</p>}
        <Browser
          groups={groups}
          layout={layout}
          cutIds={selection ? null : clipboard.cutIds}
          selected={selected.id}
          selection={selection}
          open={selection ? toggleSelection : openResult}
          path={path}
          page={page}
          pages={pages}
          turnPage={setPage}
        />
      </main>
      {details && (
        <Inspector
          item={selected}
          path={path(selected)}
          close={closeDetails}
          activities={activities}
        />
      )}
    </div>
  );
}
