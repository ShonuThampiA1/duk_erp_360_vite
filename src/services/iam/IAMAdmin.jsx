import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { API } from "../../shared/api";
import { PermissionGuard } from "../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const resources = [
  { key: "users", label: "Users", id: "user_id", fields: ["username", "email", "mobile_no", "password", "user_type", "school_id", "is_active"], list: ["user_id", "username", "email", "mobile_no", "user_type", "school_id", "is_active"] },
  { key: "roles", label: "Roles", id: "role_id", fields: ["role_code", "role_name"], list: ["role_id", "role_code", "role_name"] },
  { key: "permissions", label: "Permissions", id: "permission_id", fields: ["permission_code", "permission_name", "module_name"], list: ["permission_id", "permission_code", "permission_name", "module_name"] },
  { key: "role-permissions", label: "Role Permissions", id: "role_permission_id", fields: ["role_id", "permission_id"], list: ["role_permission_id", "role_id", "permission_id"] },
  { key: "user-roles", label: "User Roles", id: "user_role_id", fields: ["user_id", "role_id"], list: ["user_role_id", "user_id", "role_id"] },
  { key: "pages-master", label: "Pages", id: "page_id", fields: ["page_name", "page_url", "is_active"], list: ["page_id", "page_name", "page_url", "is_active"] },
  { key: "menu-master", label: "Menu Master", id: "menu_id", fields: ["menu_name", "menu_path", "parent_id", "menu_category", "menu_type", "icon", "sort_order", "is_active", "is_implemented"], list: ["menu_id", "menu_name", "menu_path", "parent_id", "menu_category", "menu_type", "sort_order", "is_active", "is_implemented"] },
  { key: "action-master", label: "Actions", id: "action_id", fields: ["action_name", "color", "is_active"], list: ["action_id", "action_name", "color", "is_active"] },
  { key: "role-menus", label: "Role Menus", id: "role_id", fields: ["role_id", "menu_id"], list: ["role_id", "menu_id"] },
  { key: "user-menus", label: "User Menus", id: "user_id", fields: ["user_id", "menu_id", "access"], list: ["user_id", "menu_id", "access"] },
  { key: "role-page-permissions", label: "Role Page Permissions", id: "role_id", fields: ["role_id", "page_id", "action_id", "is_allowed"], list: ["role_id", "page_id", "action_id", "is_allowed"] },
  { key: "user-page-permissions", label: "User Page Permissions", id: "user_id", fields: ["user_id", "page_id", "action_id", "is_allowed"], list: ["user_id", "page_id", "action_id", "is_allowed"] }
];

function pageGroupLabel(pageUrl) {
  const segment = (pageUrl || "").split("/").filter(Boolean)[0] || "general";
  if (segment === "iam") return "IAM";
  return segment.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

const bools = new Set(["is_active", "is_allowed", "is_implemented"]);
const refs = {
  user_id: { resource: "users", id: "user_id", label: r => `${r.username}${r.email ? ` (${r.email})` : ""}` },
  role_id: { resource: "roles", id: "role_id", label: r => `${r.role_code}${r.role_name ? ` - ${r.role_name}` : ""}` },
  permission_id: { resource: "permissions", id: "permission_id", label: r => `${r.permission_code}${r.permission_name ? ` - ${r.permission_name}` : ""}` },
  school_id: { resource: "schools", id: "school_id", label: r => `${r.school_code ? `${r.school_code} - ` : ""}${r.school_name}` },
  parent_id: { resource: "menu-master", id: "menu_id", label: r => r.menu_name }
};

function fieldLabel(field) {
  return field.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function statusValue(value) {
  if (value === true) return <span className="status-badge active">Active</span>;
  if (value === false) return <span className="status-badge inactive">Inactive</span>;
  return null;
}

function PermissionMatrix({ roles, permissions, grants, busyKey, onToggle, can }) {
  const grouped = {};
  permissions.forEach(p => {
    const mod = p.module_name || "General";
    if (!grouped[mod]) grouped[mod] = [];
    grouped[mod].push(p);
  });
  function grantRow(roleId, permId) {
    return grants.find(g => String(g.role_id) === String(roleId) && String(g.permission_id) === String(permId));
  }
  return (
    <div className="table-wrap">
      <table className="permission-matrix">
        <thead>
          <tr>
            <th className="matrix-perm-col">Permission</th>
            {roles.map(r => <th key={r.role_id}>{r.role_code}</th>)}
          </tr>
        </thead>
        <tbody>
          {Object.entries(grouped).map(([mod, perms]) => (
            <React.Fragment key={mod}>
              <tr className="matrix-group-row"><td colSpan={roles.length + 1}>{mod}</td></tr>
              {perms.map(p => (
                <tr key={p.permission_id}>
                  <td className="matrix-perm-col">{p.permission_code}{p.permission_name ? <span className="matrix-perm-name"> - {p.permission_name}</span> : null}</td>
                  {roles.map(r => {
                    const key = `${r.role_id}-${p.permission_id}`;
                    const grant = grantRow(r.role_id, p.permission_id);
                    return (
                      <td key={r.role_id} className="matrix-cell">
                        <input
                          type="checkbox"
                          checked={Boolean(grant)}
                          disabled={busyKey === key || !(grant ? can("DELETE") : can("CREATE"))}
                          onChange={() => onToggle(r.role_id, p.permission_id, grant?.role_permission_id)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </React.Fragment>
          ))}
          {permissions.length === 0 && <tr><td colSpan={roles.length + 1}>No permissions defined yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function PagePermissionMatrix({ pages, actions, grants, isChecked, isOverridden, busyKey, onToggle, can }) {
  const grouped = {};
  pages.forEach(p => {
    const group = pageGroupLabel(p.page_url);
    if (!grouped[group]) grouped[group] = [];
    grouped[group].push(p);
  });
  function grantCell(pageId, actionId) {
    return grants.find(g => String(g.page_id) === String(pageId) && String(g.action_id) === String(actionId));
  }
  const checkedFn = isChecked || ((pageId, actionId) => Boolean(grantCell(pageId, actionId)));
  const overriddenFn = isOverridden || (() => false);
  return (
    <div className="table-wrap">
      <table className="permission-matrix">
        <thead>
          <tr>
            <th className="matrix-perm-col">Page</th>
            {actions.map(a => <th key={a.action_id}>{a.action_name}</th>)}
          </tr>
        </thead>
        <tbody>
          {Object.entries(grouped).map(([group, groupPages]) => (
            <React.Fragment key={group}>
              <tr className="matrix-group-row"><td colSpan={actions.length + 1}>{group}</td></tr>
              {groupPages.map(page => (
                <tr key={page.page_id}>
                  <td className="matrix-perm-col">{page.page_name}<span className="matrix-perm-name"> {page.page_url}</span></td>
                  {actions.map(action => {
                    const key = `${page.page_id}-${action.action_id}`;
                    const checked = checkedFn(page.page_id, action.action_id);
                    const overridden = overriddenFn(page.page_id, action.action_id);
                    return (
                      <td key={action.action_id} className={`matrix-cell${overridden ? " matrix-cell-override" : ""}`} title={overridden ? "Explicit override for this user" : "Inherited from role"}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={busyKey === key || !(checked ? can("DELETE") : can("CREATE"))}
                          onChange={() => onToggle(page.page_id, action.action_id)}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </React.Fragment>
          ))}
          {pages.length === 0 && <tr><td colSpan={actions.length + 1}>No pages defined yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function buildMenuTree(rows) {
  const byId = new Map();
  rows.forEach(row => byId.set(row.menu_id, { ...row, children: [] }));
  const roots = [];
  byId.forEach(node => {
    if (node.parent_id && byId.has(node.parent_id)) byId.get(node.parent_id).children.push(node);
    else roots.push(node);
  });
  function sortTree(list) {
    list.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    list.forEach(node => sortTree(node.children));
  }
  sortTree(roots);
  return roots;
}

function MenuTreeRow({ node, depth, expanded, onToggle, onEdit, onDelete, can }) {
  const hasChildren = node.children.length > 0;
  const isOpen = expanded.has(node.menu_id);
  return (
    <>
      <div className="menu-tree-row" style={{ paddingLeft: `${depth * 22 + 12}px` }}>
        {hasChildren ? (
          <button type="button" className="menu-tree-toggle" onClick={() => onToggle(node.menu_id)} aria-label={isOpen ? "Collapse" : "Expand"}>
            {isOpen ? "−" : "+"}
          </button>
        ) : <span className="menu-tree-toggle-spacer" />}
        <span className="menu-tree-icon">{node.icon || "•"}</span>
        <span className="menu-tree-name">{node.menu_name}</span>
        <span className={`menu-tree-type type-${String(node.menu_type || "link").toLowerCase()}`}>{node.menu_type}</span>
        {node.menu_path && <code className="menu-tree-path">{node.menu_path}</code>}
        <span className={`status-badge ${node.is_active !== false ? "active" : "inactive"}`}>{node.is_active !== false ? "Active" : "Inactive"}</span>
        {node.is_implemented === false && <span className="status-badge inactive">Not Implemented</span>}
        <div className="actions">
          <button type="button" className="secondary" disabled={!can("EDIT")} onClick={() => onEdit(node)}>Edit</button>
          <button type="button" className="danger" disabled={!can("DELETE")} onClick={() => onDelete(node.menu_id)}>Delete</button>
        </div>
      </div>
      {hasChildren && isOpen && node.children.map(child => (
        <MenuTreeRow key={child.menu_id} node={child} depth={depth + 1} expanded={expanded} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} can={can} />
      ))}
    </>
  );
}

function RoleMenuTreeRow({ node, depth, expanded, onToggleExpand, checkedIds, onToggleCheck, busy, can }) {
  const hasChildren = node.children.length > 0;
  const isOpen = expanded.has(node.menu_id);
  const isChecked = checkedIds.has(node.menu_id);
  return (
    <>
      <div className={`menu-tree-row role-menu-row${isChecked ? " checked" : ""}`} style={{ paddingLeft: `${depth * 22 + 12}px` }}>
        {hasChildren ? (
          <button type="button" className="menu-tree-toggle" onClick={() => onToggleExpand(node.menu_id)} aria-label={isOpen ? "Collapse" : "Expand"}>
            {isOpen ? "−" : "+"}
          </button>
        ) : <span className="menu-tree-toggle-spacer" />}
        <label className="role-menu-check">
          <input type="checkbox" checked={isChecked} disabled={busy || !(isChecked ? can("DELETE") : can("CREATE"))} onChange={() => onToggleCheck(node.menu_id)} />
        </label>
        <span className="menu-tree-icon">{node.icon || "•"}</span>
        <span className="menu-tree-name">{node.menu_name}</span>
        <span className={`menu-tree-type type-${String(node.menu_type || "link").toLowerCase()}`}>{node.menu_type}</span>
        {node.menu_path && <code className="menu-tree-path">{node.menu_path}</code>}
      </div>
      {hasChildren && isOpen && node.children.map(child => (
        <RoleMenuTreeRow key={child.menu_id} node={child} depth={depth + 1} expanded={expanded} onToggleExpand={onToggleExpand} checkedIds={checkedIds} onToggleCheck={onToggleCheck} busy={busy} can={can} />
      ))}
    </>
  );
}

function UserMenuTreeRow({ node, depth, expanded, onToggleExpand, overrides, roleGrantedIds, onSetState, busy, can }) {
  const hasChildren = node.children.length > 0;
  const isOpen = expanded.has(node.menu_id);
  const state = overrides.has(node.menu_id) ? (overrides.get(node.menu_id) ? "grant" : "deny") : "inherit";
  const effective = state === "inherit" ? roleGrantedIds.has(node.menu_id) : state === "grant";
  return (
    <>
      <div className={`menu-tree-row role-menu-row${effective ? " checked" : ""}`} style={{ paddingLeft: `${depth * 22 + 12}px` }}>
        {hasChildren ? (
          <button type="button" className="menu-tree-toggle" onClick={() => onToggleExpand(node.menu_id)} aria-label={isOpen ? "Collapse" : "Expand"}>
            {isOpen ? "−" : "+"}
          </button>
        ) : <span className="menu-tree-toggle-spacer" />}
        <span className="menu-tree-icon">{node.icon || "•"}</span>
        <span className="menu-tree-name">{node.menu_name}</span>
        <span className={`menu-tree-type type-${String(node.menu_type || "link").toLowerCase()}`}>{node.menu_type}</span>
        {node.menu_path && <code className="menu-tree-path">{node.menu_path}</code>}
        <div className="user-menu-state-group">
          <button type="button" className={state === "inherit" ? "" : "secondary"} disabled={busy || !can("DELETE")} onClick={() => onSetState(node.menu_id, "inherit")}>Inherit</button>
          <button type="button" className={state === "grant" ? "" : "secondary"} disabled={busy || !can("CREATE")} onClick={() => onSetState(node.menu_id, "grant")}>Grant</button>
          <button type="button" className={state === "deny" ? "danger" : "secondary"} disabled={busy || !can("CREATE")} onClick={() => onSetState(node.menu_id, "deny")}>Deny</button>
        </div>
      </div>
      {hasChildren && isOpen && node.children.map(child => (
        <UserMenuTreeRow key={child.menu_id} node={child} depth={depth + 1} expanded={expanded} onToggleExpand={onToggleExpand} overrides={overrides} roleGrantedIds={roleGrantedIds} onSetState={onSetState} busy={busy} can={can} />
      ))}
    </>
  );
}

export default function IAMAdmin() {
  const nav = useNavigate();
  const can = usePageActions();
  const { iamSection } = useParams();
  const active = resources.find(resource => resource.key === iamSection) || resources[0];
  const [rows, setRows] = useState([]);
  const [lookups, setLookups] = useState({});
  const [form, setForm] = useState({});
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyKey, setBusyKey] = useState(null);
  const [expandedMenus, setExpandedMenus] = useState(() => new Set());
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const isMatrix = active.key === "role-permissions";
  const isMenuTree = active.key === "menu-master";
  const isRoleMenu = active.key === "role-menus";
  const isUserMenu = active.key === "user-menus";
  const isRolePagePermission = active.key === "role-page-permissions";
  const isUserPagePermission = active.key === "user-page-permissions";
  const menuSourceRows = (isRoleMenu || isUserMenu) ? (lookups["menu-master"] || []) : rows;
  const menuTree = useMemo(
    () => ((isMenuTree || isRoleMenu || isUserMenu) ? buildMenuTree(menuSourceRows) : []),
    [menuSourceRows, isMenuTree, isRoleMenu, isUserMenu]
  );
  const checkedMenuIds = useMemo(
    () => new Set(rows.filter(r => String(r.role_id) === String(selectedRoleId)).map(r => r.menu_id)),
    [rows, selectedRoleId]
  );
  const userMenuOverrides = useMemo(
    () => new Map(rows.filter(r => String(r.user_id) === String(selectedUserId)).map(r => [r.menu_id, r.access])),
    [rows, selectedUserId]
  );
  const roleGrantedIdsForUser = useMemo(() => {
    const userRoleIds = new Set(
      (lookups["user-roles"] || []).filter(ur => String(ur.user_id) === String(selectedUserId)).map(ur => String(ur.role_id))
    );
    return new Set(
      (lookups["role-menus"] || []).filter(rm => userRoleIds.has(String(rm.role_id))).map(rm => rm.menu_id)
    );
  }, [lookups, selectedUserId]);
  const rolePagePermissionGrants = useMemo(
    () => rows.filter(r => String(r.role_id) === String(selectedRoleId)),
    [rows, selectedRoleId]
  );
  const userPagePermissionGrants = useMemo(
    () => rows.filter(r => String(r.user_id) === String(selectedUserId)),
    [rows, selectedUserId]
  );
  const assignablePages = useMemo(
    () => (lookups["pages-master"] || []).filter(p => p.page_url !== "/login"),
    [lookups]
  );
  const rolePagePermissionsForUser = useMemo(() => {
    const userRoleIds = new Set(
      (lookups["user-roles"] || []).filter(ur => String(ur.user_id) === String(selectedUserId)).map(ur => String(ur.role_id))
    );
    return (lookups["role-page-permissions"] || []).filter(rp => userRoleIds.has(String(rp.role_id)));
  }, [lookups, selectedUserId]);
  const roleManagedForUser = rolePagePermissionsForUser.length > 0;
  const roleAllowedMapForUser = useMemo(() => {
    const map = new Map();
    rolePagePermissionsForUser.forEach(rp => {
      const k = `${rp.page_id}:${rp.action_id}`;
      map.set(k, Boolean(map.get(k)) || Boolean(rp.is_allowed));
    });
    return map;
  }, [rolePagePermissionsForUser]);

  function inheritedAllowedForUser(pageId, actionId) {
    if (!roleManagedForUser) return true;
    return roleAllowedMapForUser.get(`${pageId}:${actionId}`) || false;
  }

  function userPageOverride(pageId, actionId) {
    return userPagePermissionGrants.find(g => String(g.page_id) === String(pageId) && String(g.action_id) === String(actionId));
  }

  function userPageEffective(pageId, actionId) {
    const override = userPageOverride(pageId, actionId);
    return override ? Boolean(override.is_allowed) : inheritedAllowedForUser(pageId, actionId);
  }

  const load = () => API.get(`/api/iam/${active.key}`).then(r => setRows(r.data));

  function toggleMenuNode(id) {
    setExpandedMenus(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function expandAllMenus() {
    setExpandedMenus(new Set(menuSourceRows.filter(row => row.parent_id).map(row => row.parent_id)));
  }

  function collapseAllMenus() {
    setExpandedMenus(new Set());
  }

  async function toggleGrant(roleId, permissionId, existingId) {
    if (!(existingId ? can("DELETE") : can("CREATE"))) return setError("You do not have permission to do this.");
    const key = `${roleId}-${permissionId}`;
    setBusyKey(key);
    setError("");
    try {
      if (existingId) await API.delete(`/api/iam/role-permissions/${existingId}`);
      else await API.post("/api/iam/role-permissions", { role_id: roleId, permission_id: permissionId });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update permission grant");
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleRoleMenu(menuId) {
    if (!selectedRoleId) return;
    if (!(checkedMenuIds.has(menuId) ? can("DELETE") : can("CREATE"))) return setError("You do not have permission to do this.");
    setBusyKey(`${selectedRoleId}-${menuId}`);
    setError("");
    try {
      if (checkedMenuIds.has(menuId)) await API.delete(`/api/iam/role-menus/${selectedRoleId}/${menuId}`);
      else await API.post("/api/iam/role-menus", { role_id: selectedRoleId, menu_id: menuId });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update menu grant");
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleRolePagePermission(pageId, actionId) {
    if (!selectedRoleId) return;
    const existingBefore = rolePagePermissionGrants.find(g => String(g.page_id) === String(pageId) && String(g.action_id) === String(actionId));
    if (!(existingBefore ? can("DELETE") : can("CREATE"))) return setError("You do not have permission to do this.");
    const key = `${pageId}-${actionId}`;
    setBusyKey(key);
    setError("");
    try {
      const existing = rolePagePermissionGrants.find(g => String(g.page_id) === String(pageId) && String(g.action_id) === String(actionId));
      if (existing) await API.delete(`/api/iam/role-page-permissions/${selectedRoleId}/${pageId}/${actionId}`);
      else await API.post("/api/iam/role-page-permissions", { role_id: selectedRoleId, page_id: pageId, action_id: actionId, is_allowed: true });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update page permission");
    } finally {
      setBusyKey(null);
    }
  }

  async function toggleUserPagePermission(pageId, actionId) {
    if (!selectedUserId) return;
    const currentEffective = userPageEffective(pageId, actionId);
    if (!(currentEffective ? can("DELETE") : can("CREATE"))) return setError("You do not have permission to do this.");
    const key = `${pageId}-${actionId}`;
    setBusyKey(key);
    setError("");
    try {
      await API.post("/api/iam/user-page-permissions", { user_id: selectedUserId, page_id: pageId, action_id: actionId, is_allowed: !currentEffective });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update page permission");
    } finally {
      setBusyKey(null);
    }
  }

  async function resetUserPagePermissionOverrides() {
    if (!selectedUserId || !can("DELETE")) return;
    if (!userPagePermissionGrants.length) return;
    setLoading(true);
    setError("");
    try {
      await Promise.all(userPagePermissionGrants.map(g => API.delete(`/api/iam/user-page-permissions/${selectedUserId}/${g.page_id}/${g.action_id}`)));
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reset overrides");
    } finally {
      setLoading(false);
    }
  }

  async function grantAllMenusForRole() {
    if (!selectedRoleId || !can("CREATE")) return;
    const missing = menuSourceRows.map(row => row.menu_id).filter(id => !checkedMenuIds.has(id));
    if (!missing.length) return;
    setLoading(true);
    setError("");
    try {
      await Promise.all(missing.map(id => API.post("/api/iam/role-menus", { role_id: selectedRoleId, menu_id: id })));
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to grant all menus");
    } finally {
      setLoading(false);
    }
  }

  async function revokeAllMenusForRole() {
    if (!selectedRoleId || !can("DELETE")) return;
    const granted = [...checkedMenuIds];
    if (!granted.length) return;
    setLoading(true);
    setError("");
    try {
      await Promise.all(granted.map(id => API.delete(`/api/iam/role-menus/${selectedRoleId}/${id}`)));
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to revoke all menus");
    } finally {
      setLoading(false);
    }
  }

  async function setUserMenuState(menuId, nextState) {
    if (!selectedUserId) return;
    if (!(nextState === "inherit" ? can("DELETE") : can("CREATE"))) return setError("You do not have permission to do this.");
    setBusyKey(`${selectedUserId}-${menuId}`);
    setError("");
    try {
      if (nextState === "inherit") await API.delete(`/api/iam/user-menus/${selectedUserId}/${menuId}`);
      else await API.post("/api/iam/user-menus", { user_id: selectedUserId, menu_id: menuId, access: nextState === "grant" });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update menu override");
    } finally {
      setBusyKey(null);
    }
  }

  async function resetUserMenuOverrides() {
    if (!selectedUserId || !can("DELETE")) return;
    const overriddenIds = [...userMenuOverrides.keys()];
    if (!overriddenIds.length) return;
    setLoading(true);
    setError("");
    try {
      await Promise.all(overriddenIds.map(id => API.delete(`/api/iam/user-menus/${selectedUserId}/${id}`)));
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to reset overrides");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    reset();
    load().catch(() => setError("Unable to load IAM records"));
  }, [active.key]);

  useEffect(() => {
    if (isMenuTree || isRoleMenu || isUserMenu) expandAllMenus();
  }, [menuSourceRows, isMenuTree, isRoleMenu, isUserMenu]);

  useEffect(() => {
    if ((isRoleMenu || isRolePagePermission) && !selectedRoleId && (lookups.roles || []).length) {
      setSelectedRoleId(lookups.roles[0].role_id);
    }
  }, [isRoleMenu, isRolePagePermission, lookups.roles, selectedRoleId]);

  useEffect(() => {
    if ((isUserMenu || isUserPagePermission) && !selectedUserId && (lookups.users || []).length) {
      setSelectedUserId(lookups.users[0].user_id);
    }
  }, [isUserMenu, isUserPagePermission, lookups.users, selectedUserId]);

  useEffect(() => {
    if (!resources.some(resource => resource.key === iamSection)) {
      nav(`/iam/${resources[0].key}`, { replace: true });
    }
  }, [iamSection, nav]);

  useEffect(() => {
    Promise.all([
      ...["users", "roles", "permissions", "menu-master", "role-menus", "user-roles", "pages-master", "action-master", "role-page-permissions"].map(k => API.get(`/api/iam/${k}`).then(r => [k, r.data])),
      API.get("/api/academic/schools").then(r => ["schools", r.data]).catch(() => ["schools", []])
    ])
      .then(entries => setLookups(Object.fromEntries(entries)))
      .catch(() => {});
  }, []);

  function reset() {
    setForm({});
    setEditing(null);
    setError("");
  }

  function change(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  }

  function edit(row) {
    const next = {};
    active.fields.forEach(f => {
      next[f] = bools.has(f) ? row[f] !== false : (row[f] ?? "");
    });
    if (active.key === "users") next.password = "";
    setForm(next);
    setEditing(row[active.id]);
    setError("");
  }

  async function save(e) {
    e.preventDefault();
    if (editing ? !can("EDIT") : !can("CREATE")) return setError("You do not have permission to do this.");
    setLoading(true);
    setError("");
    try {
      const body = {};
      active.fields.forEach(f => {
        if (form[f] !== undefined && !(f === "password" && !form[f])) body[f] = form[f];
      });
      if (editing) await API.put(`/api/iam/${active.key}/${editing}`, body);
      else await API.post(`/api/iam/${active.key}`, body);
      reset();
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save IAM record");
    } finally {
      setLoading(false);
    }
  }

  async function remove(id) {
    if (!can("DELETE")) return setError("You do not have permission to do this.");
    if (!confirm("Delete this IAM record?")) return;
    try {
      await API.delete(`/api/iam/${active.key}/${id}`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete IAM record");
    }
  }

  function display(col, value) {
    if (value === null || value === undefined) return "";
    if (col === "color") return <span className="color-swatch"><span className="color-dot" style={{ background: value }} />{value}</span>;
    const status = statusValue(value);
    if (status) return status;
    const ref = refs[col];
    if (!ref) return String(value);
    const row = (lookups[ref.resource] || []).find(r => String(r[ref.id]) === String(value));
    return row ? ref.label(row) : String(value);
  }

  function inputFor(f) {
    if (bools.has(f)) {
      return (
        <label className="toggle-field">
          <input type="checkbox" name={f} checked={form[f] !== false} onChange={change} />
          <span>{form[f] !== false ? "Enabled" : "Disabled"}</span>
        </label>
      );
    }
    const ref = refs[f];
    if (ref) {
      return (
        <select name={f} value={form[f] ?? ""} onChange={change}>
          <option value="">Select {fieldLabel(f)}</option>
          {(lookups[ref.resource] || []).map(r => (
            <option key={r[ref.id]} value={r[ref.id]}>{ref.label(r)}</option>
          ))}
        </select>
      );
    }
    return <input type={f === "password" ? "password" : "text"} name={f} value={form[f] ?? ""} onChange={change} />;
  }

  return (
    <PermissionGuard permission="IAM_ADMIN">
      <section className="admin-page">
        <div className="admin-hero">
          <div>
            <p className="eyebrow">Administration</p>
            <h2>IAM Admin</h2>
            <p>Manage users, roles, and permission grants.</p>
          </div>
          <div className="admin-summary">
            <div>
              <span>Current Section</span>
              <strong>{active.label}</strong>
            </div>
            <div>
              <span>Records</span>
              <strong>{rows.length}</strong>
            </div>
          </div>
        </div>

        <div className="admin-workspace iam-workspace">
          <div className="admin-content">
            {isMatrix ? (
              <div className="card table-card">
                <div className="admin-card-title">
                  <div>
                    <h3>Role Permissions</h3>
                    <p>Check a box to grant a role that permission; uncheck to revoke it. Changes save immediately.</p>
                  </div>
                </div>
                {error && <p className="error">{error}</p>}
                <PermissionMatrix
                  roles={lookups.roles || []}
                  permissions={lookups.permissions || []}
                  grants={rows}
                  busyKey={busyKey}
                  onToggle={toggleGrant}
                  can={can}
                />
              </div>
            ) : isRoleMenu ? (
              <div className="card table-card menu-tree-card role-menu-card">
                <div className="admin-card-title">
                  <div>
                    <h3>Role Menu Mapping</h3>
                    <p>Pick a role, then check which menu items it can access. Changes save immediately.</p>
                  </div>
                </div>
                <div className="role-menu-toolbar">
                  <div className="role-menu-role-picker">
                    {(lookups.roles || []).map(role => (
                      <button
                        key={role.role_id}
                        type="button"
                        className={String(role.role_id) === String(selectedRoleId) ? "" : "secondary"}
                        onClick={() => setSelectedRoleId(role.role_id)}
                      >
                        {role.role_code}
                      </button>
                    ))}
                  </div>
                  <div className="actions">
                    <button type="button" className="secondary" onClick={expandAllMenus}>Expand All</button>
                    <button type="button" className="secondary" onClick={collapseAllMenus}>Collapse All</button>
                    <button type="button" className="secondary" disabled={loading || !selectedRoleId || !can("CREATE")} onClick={grantAllMenusForRole}>Grant All</button>
                    <button type="button" className="danger" disabled={loading || !selectedRoleId || !can("DELETE")} onClick={revokeAllMenusForRole}>Revoke All</button>
                  </div>
                </div>
                {error && <p className="error">{error}</p>}
                <div className="menu-tree">
                  {menuTree.map(node => (
                    <RoleMenuTreeRow
                      key={node.menu_id}
                      node={node}
                      depth={0}
                      expanded={expandedMenus}
                      onToggleExpand={toggleMenuNode}
                      checkedIds={checkedMenuIds}
                      onToggleCheck={toggleRoleMenu}
                      busy={Boolean(busyKey)}
                      can={can}
                    />
                  ))}
                  {menuTree.length === 0 && <p className="menu-tree-empty">No menu items yet. Add some in Menu Master first.</p>}
                </div>
              </div>
            ) : isUserMenu ? (
              <div className="card table-card menu-tree-card role-menu-card">
                <div className="admin-card-title">
                  <div>
                    <h3>User Menu Mapping</h3>
                    <p>Pick a user, then set Grant or Deny to override their role-based access for a menu item; Inherit removes the override. A highlighted row means the user currently has access, same as the Role Menus tab.</p>
                  </div>
                </div>
                <div className="role-menu-toolbar">
                  <div className="role-menu-role-picker">
                    <select value={selectedUserId ?? ""} onChange={e => setSelectedUserId(e.target.value ? Number(e.target.value) : null)}>
                      <option value="">Select a user</option>
                      {(lookups.users || []).map(user => (
                        <option key={user.user_id} value={user.user_id}>{user.username}{user.email ? ` (${user.email})` : ""}</option>
                      ))}
                    </select>
                  </div>
                  <div className="actions">
                    <button type="button" className="secondary" onClick={expandAllMenus}>Expand All</button>
                    <button type="button" className="secondary" onClick={collapseAllMenus}>Collapse All</button>
                    <button type="button" className="danger" disabled={loading || !selectedUserId || !can("DELETE")} onClick={resetUserMenuOverrides}>Reset All to Inherit</button>
                  </div>
                </div>
                {error && <p className="error">{error}</p>}
                <div className="menu-tree">
                  {menuTree.map(node => (
                    <UserMenuTreeRow
                      key={node.menu_id}
                      node={node}
                      depth={0}
                      expanded={expandedMenus}
                      onToggleExpand={toggleMenuNode}
                      overrides={userMenuOverrides}
                      roleGrantedIds={roleGrantedIdsForUser}
                      onSetState={setUserMenuState}
                      busy={Boolean(busyKey)}
                      can={can}
                    />
                  ))}
                  {menuTree.length === 0 && <p className="menu-tree-empty">No menu items yet. Add some in Menu Master first.</p>}
                </div>
              </div>
            ) : isRolePagePermission ? (
              <div className="card table-card">
                <div className="admin-card-title">
                  <div>
                    <h3>Role Page Permissions</h3>
                    <p>Pick a role, then check which action is allowed on each page. Changes save immediately. Pages with no boxes checked are unrestricted for this role; the moment you check one box on a page, every other action on that page becomes denied unless you check it too.</p>
                  </div>
                </div>
                <div className="role-menu-toolbar">
                  <div className="role-menu-role-picker">
                    {(lookups.roles || []).map(role => (
                      <button
                        key={role.role_id}
                        type="button"
                        className={String(role.role_id) === String(selectedRoleId) ? "" : "secondary"}
                        onClick={() => setSelectedRoleId(role.role_id)}
                      >
                        {role.role_code}
                      </button>
                    ))}
                  </div>
                </div>
                {error && <p className="error">{error}</p>}
                <PagePermissionMatrix
                  pages={assignablePages}
                  actions={lookups["action-master"] || []}
                  grants={rolePagePermissionGrants}
                  busyKey={busyKey}
                  onToggle={toggleRolePagePermission}
                  can={can}
                />
              </div>
            ) : isUserPagePermission ? (
              <div className="card table-card">
                <div className="admin-card-title">
                  <div>
                    <h3>User Page Permissions</h3>
                    <p>Boxes show what this user can do right now, inherited from their role. Highlighted cells are explicit overrides you've set for this user; plain checked or unchecked cells reflect the role's permission as configured on the Role Page Permissions tab. Click a box to override it; use Reset to remove overrides and go back to inheriting from the role.</p>
                  </div>
                </div>
                <div className="role-menu-toolbar">
                  <div className="role-menu-role-picker">
                    <select value={selectedUserId ?? ""} onChange={e => setSelectedUserId(e.target.value ? Number(e.target.value) : null)}>
                      <option value="">Select a user</option>
                      {(lookups.users || []).map(user => (
                        <option key={user.user_id} value={user.user_id}>{user.username}{user.email ? ` (${user.email})` : ""}</option>
                      ))}
                    </select>
                  </div>
                  <div className="actions">
                    <button type="button" className="danger" disabled={loading || !selectedUserId || !userPagePermissionGrants.length || !can("DELETE")} onClick={resetUserPagePermissionOverrides}>Reset All Overrides</button>
                  </div>
                </div>
                {selectedUserId && (
                  <p className="matrix-inherit-note">
                    {roleManagedForUser
                      ? "This user's role has explicit page permissions configured — unchecked, non-highlighted boxes are denied by the role."
                      : "This user's role has no page permissions configured yet — unchecked, non-highlighted boxes are open by default."}
                  </p>
                )}
                {error && <p className="error">{error}</p>}
                <PagePermissionMatrix
                  pages={assignablePages}
                  actions={lookups["action-master"] || []}
                  isChecked={userPageEffective}
                  isOverridden={(pageId, actionId) => Boolean(userPageOverride(pageId, actionId))}
                  busyKey={busyKey}
                  onToggle={toggleUserPagePermission}
                  can={can}
                />
              </div>
            ) : (
              <>
                <form className="card admin-form iam-form" onSubmit={save}>
                  <div className="admin-card-title">
                    <div>
                      <h3>{editing ? `Edit ${active.label}` : `Create ${active.label}`}</h3>
                      <p>{editing ? `Record ID ${editing}` : "Fill the fields below and save the record."}</p>
                    </div>
                  </div>
                  <div className="admin-fields">
                    {active.fields.map(f => (
                      <div key={f}>
                        <label>{fieldLabel(f)}</label>
                        {inputFor(f)}
                      </div>
                    ))}
                  </div>
                  <div className="admin-form-actions">
                    <button disabled={loading || (editing ? !can("EDIT") : !can("CREATE"))}>{editing ? "Update" : "Create"}</button>
                    {editing && <button type="button" className="secondary" onClick={reset}>Cancel</button>}
                  </div>
                  {error && <p className="error">{error}</p>}
                </form>

                {isMenuTree ? (
                  <div className="card table-card menu-tree-card">
                    <div className="admin-card-title">
                      <div>
                        <h3>{active.label}</h3>
                        <p>{rows.length} menu record{rows.length === 1 ? "" : "s"} across {menuTree.length} top-level group{menuTree.length === 1 ? "" : "s"}</p>
                      </div>
                      <div className="actions">
                        <button type="button" className="secondary" onClick={expandAllMenus}>Expand All</button>
                        <button type="button" className="secondary" onClick={collapseAllMenus}>Collapse All</button>
                      </div>
                    </div>
                    <div className="menu-tree">
                      {menuTree.map(node => (
                        <MenuTreeRow key={node.menu_id} node={node} depth={0} expanded={expandedMenus} onToggle={toggleMenuNode} onEdit={edit} onDelete={remove} can={can} />
                      ))}
                      {menuTree.length === 0 && <p className="menu-tree-empty">No menu items yet.</p>}
                    </div>
                  </div>
                ) : (
                  <div className="card table-card">
                    <div className="admin-card-title">
                      <div>
                        <h3>{active.label}</h3>
                        <p>{rows.length} record{rows.length === 1 ? "" : "s"} available</p>
                      </div>
                    </div>
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            {active.list.map(c => <th key={c}>{fieldLabel(c)}</th>)}
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map(row => (
                            <tr key={row[active.id]}>
                              {active.list.map(c => <td key={c}>{display(c, row[c])}</td>)}
                              <td>
                                <div className="actions">
                                  <button type="button" className="secondary" disabled={!can("EDIT")} onClick={() => edit(row)}>Edit</button>
                                  <button type="button" className="danger" disabled={!can("DELETE")} onClick={() => remove(row[active.id])}>Delete</button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </PermissionGuard>
  );
}
