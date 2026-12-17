// A folder operation already includes every descendant, regardless of selection order.
export function selectedRoots(nodes, selected) {
  return [...selected].filter((id) => {
    let parentId = nodes[id].parentId;
    while (parentId) {
      if (selected.has(parentId)) return false;
      parentId = nodes[parentId].parentId;
    }
    return true;
  });
}
