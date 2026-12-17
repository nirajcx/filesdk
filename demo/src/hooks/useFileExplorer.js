import { useSyncExternalStore } from "react";
import { explorer } from "../explorer.js";

export function useFileExplorer() {
  const nodes = useSyncExternalStore(explorer.subscribe, explorer.getSnapshot);

  return nodes;
}
