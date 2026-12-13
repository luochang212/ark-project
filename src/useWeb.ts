import { useEffect, useState } from "react";
const routes = ["list", "nutrition", "guide", "home", "meals"];
const current = () => Math.max(0, routes.indexOf(location.hash.slice(1)));
export function useRoute() {
  const [tab, set] = useState(current);
  useEffect(() => {
    const change = () => {
      set(current());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  return [
    tab,
    (index: number) => {
      location.hash = routes[index];
    },
  ] as const;
}
export function useOffline() {
  const [status, set] = useState(location.protocol === "file:" ? "离线文件" : "本地自动保存");
  useEffect(() => {
    if (!import.meta.env.PROD || location.protocol === "file:") return;
    const manifest = document.createElement("link");
    manifest.rel = "manifest";
    manifest.href = "./manifest.webmanifest";
    document.head.append(manifest);
    if (!("serviceWorker" in navigator)) {
      set("仅在线访问");
      return;
    }
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => set("离线就绪"))
      .catch(() => set("离线缓存失败"));
  }, []);
  return status;
}
