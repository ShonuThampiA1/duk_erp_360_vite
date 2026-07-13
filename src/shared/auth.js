import React from "react";
import { clearMenuAccessCache } from "./menuAccess";
import { clearPageAccessCache } from "./pageAccess";

export function getUser(){ return JSON.parse(localStorage.getItem("user") || "{}"); }
export function isAdmin(){ return getUser().roles?.includes("ADMIN"); }
export function hasPermission(p){ return isAdmin() || getUser().permissions?.includes(p); }
export function logout(){
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  clearMenuAccessCache();
  clearPageAccessCache();
}
export function PermissionGuard({permission,children}){ return hasPermission(permission) ? children : React.createElement("div", { className: "card error" }, "Access denied: ", permission); }
