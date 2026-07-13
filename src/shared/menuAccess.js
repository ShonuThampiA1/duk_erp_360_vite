import { useEffect, useState } from "react";
import { API } from "./api";

let cache = null;
let inflight = null;

export function loadMyMenus() {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = API.get("/api/iam/my-menus")
      .then(r => { cache = r.data; return cache; })
      .catch(() => { cache = { menus: [], allPaths: [] }; return cache; })
      .finally(() => { inflight = null; });
  }
  return inflight;
}

export function clearMenuAccessCache() {
  cache = null;
  inflight = null;
}

export function useMenuAccess() {
  const [data, setData] = useState(cache);

  useEffect(() => {
    let active = true;
    loadMyMenus().then(result => { if (active) setData(result); });
    return () => { active = false; };
  }, []);

  return data;
}

export function hasMenuPath(data, path) {
  if (!data) return true;
  if (!path) return true;
  if (!data.allPaths.includes(path)) return true;
  return data.menus.some(m => m.menu_path === path);
}
