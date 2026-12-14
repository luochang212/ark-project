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
      // 重复点击当前标签页不会触发 hashchange，需要自己回到顶部。
      if (location.hash === "#" + routes[index]) window.scrollTo(0, 0);
      location.hash = routes[index];
    },
  ] as const;
}
export function useOffline() {
  const [status, set] = useState("");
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
      .then((registration) => {
        // Only a worker that becomes redundant before completing installation failed.
        // A previously installed worker also becomes redundant on a normal upgrade.
        const watchInstallation = () => {
          const worker = registration.installing;
          if (!worker) return;
          const check = () => {
            if (worker.state === "installing") return;
            worker.removeEventListener("statechange", check);
            set(worker.state === "redundant" ? "离线缓存失败" : "");
          };
          worker.addEventListener("statechange", check);
          check();
        };
        registration.addEventListener("updatefound", watchInstallation);
        watchInstallation();
      })
      .catch(() => set("离线缓存失败"));
  }, []);
  return status;
}
