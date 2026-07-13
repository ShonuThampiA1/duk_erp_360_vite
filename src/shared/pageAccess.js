import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { API } from "./api";

let cache = null;
let inflight = null;

export function loadMyPagePermissions() {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = API.get("/api/iam/my-page-permissions")
      .then(r => { cache = r.data; return cache; })
      .catch(() => { cache = { permissions: [] }; return cache; })
      .finally(() => { inflight = null; });
  }
  return inflight;
}

export function clearPageAccessCache() {
  cache = null;
  inflight = null;
}

export function useMyPagePermissions() {
  const [data, setData] = useState(cache);

  useEffect(() => {
    let active = true;
    loadMyPagePermissions().then(result => { if (active) setData(result); });
    return () => { active = false; };
  }, []);

  return data;
}

export function hasPageAction(data, pageUrl, actionName) {
  if (!data) return true;
  const match = data.permissions.find(p => p.page_url === pageUrl && p.action_name === actionName);
  if (!match) return true;
  return match.allowed;
}

export function usePageActions() {
  const location = useLocation();
  const data = useMyPagePermissions();
  return actionName => hasPageAction(data, location.pathname, actionName);
}
