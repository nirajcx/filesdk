import { createContext, memo, useContext } from "react";
import { ChevronRight, HardDrive } from "lucide-react";
import { ItemIcon } from "./Artwork.jsx";

const TreeContext = createContext(null);

// Expanded lists read the latest snapshot even when their parent row is unchanged.
function Rows({ ids }) {
  const { nodes, expanded, toggle, cutIds, selected, current, open } =
    useContext(TreeContext);

  return ids.map((id) => (
    <TreeNode
      key={id}
      item={nodes[id]}
      expanded={expanded.has(id)}
      cut={cutIds?.has(id) ?? false}
      selected={selected === id}
      current={current === id}
      open={open}
      toggle={toggle}
    />
  ));
}

const TreeNode = memo(function TreeNode({
  item,
  expanded,
  cut,
  selected,
  current,
  open,
  toggle,
}) {
  const { id, name, type } = item;
  const folder = type === "folder";

  if (import.meta.env.DEV && import.meta.env.MODE !== "test")
    console.log("[tree]", item.name);

  return (
    <li>
      <div className={`branch ${current ? "current" : ""}`}>
        {folder && (
          <button
            className="twist"
            onClick={() => toggle(id)}
            aria-expanded={expanded}
            aria-label={`${expanded ? "Collapse" : "Expand"} ${name}`}
          >
            <ChevronRight size={15} />
          </button>
        )}
        <button
          className="tree-label"
          data-cut={cut}
          onClick={() => open(item)}
          aria-current={selected}
        >
          {id === "root" ? <HardDrive size={18} /> : <ItemIcon item={item} />}
          <span>{name}</span>
        </button>
      </div>
      {folder && expanded && (
        <ul>
          <Rows ids={item.children} />
        </ul>
      )}
    </li>
  );
});

export default memo(function FileTree(props) {
  return (
    <TreeContext.Provider value={props}>
      <Rows ids={["root"]} />
    </TreeContext.Provider>
  );
});
