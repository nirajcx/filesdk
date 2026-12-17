import { useEffect, useState } from "react";
import { explorer } from "../explorer.js";

export function useActivity() {
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const unsubscribe = explorer.subscribe((event) => {
      const activity = {
        id: crypto.randomUUID(),
        type: event.type,
        name: event.item?.name,
        timestamp: Date.now(),
      };

      setActivities((previous) => {
        return [activity, ...previous].slice(0, 10);
      });
    });

    return unsubscribe;
  }, []);

  return activities;
}
