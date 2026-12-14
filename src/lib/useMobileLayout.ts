import { useSyncExternalStore } from "react";

const query = window.matchMedia("(max-width: 640px)");
const subscribe = (notify: () => void) => {
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};
export const useMobileLayout = () => useSyncExternalStore(subscribe, () => query.matches);
