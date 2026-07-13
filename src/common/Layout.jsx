import React, { Suspense, useEffect, useState } from "react";
import { Navigate, NavLink, useLocation, useNavigate } from "react-router-dom";
import { getUser, logout } from "../shared/auth";
import { useMenuAccess, hasMenuPath } from "../shared/menuAccess";
import { useMyPagePermissions, hasPageAction } from "../shared/pageAccess";
import NotificationBell from "./NotificationBell.jsx";

function Protected({ children }) {
  return localStorage.getItem("token") ? children : <Navigate to="/login" />;
}

function dashboardLabel(role) {
  return `${String(role).replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase())} Dashboard`;
}

function normalizeRole(role) {
  return String(role || "").trim().toUpperCase();
}

function MenuLink({ to, icon, children, end, favorite = false, onToggleFavorite }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
      <span className="nav-link-main">
        <span className="nav-icon">{icon}</span>
        <span>{children}</span>
      </span>
      <button
        type="button"
        className={`favorite-toggle${favorite ? " active" : ""}`}
        aria-label={favorite ? `Remove ${children} from favorites` : `Add ${children} to favorites`}
        title={favorite ? "Remove from favorites" : "Add to favorites"}
        onClick={event => {
          event.preventDefault();
          event.stopPropagation();
          onToggleFavorite?.(to);
        }}
      >
        {favorite ? "★" : "☆"}
      </button>
    </NavLink>
  );
}

function MenuGroup({ title, count, children, defaultOpen = true, forceOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);

  return (
    <div className={`menu-group${open ? " open" : ""}`}>
      <button type="button" className="menu-group-head" onClick={() => setOpen(value => !value)}>
        <span>{title}</span>
        <span className="menu-meta">
          {typeof count === "number" && <span className="menu-count">{count}</span>}
          <span className="menu-caret">›</span>
        </span>
      </button>
      {open && <div className="menu-group-body">{children}</div>}
    </div>
  );
}

function MenuSection({ title, count, children, defaultOpen = false, forceOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);

  return (
    <div className={`menu-section${open ? " open" : ""}`}>
      <button type="button" className="menu-section-head" onClick={() => setOpen(value => !value)}>
        <span>{title}</span>
        <span className="menu-meta">
          <span className="menu-count soft">{count}</span>
          <span className="menu-caret">›</span>
        </span>
      </button>
      {open && <div className="menu-section-body">{children}</div>}
    </div>
  );
}

function Layout({ children }) {
  const nav = useNavigate();
  const location = useLocation();
  const u = getUser();
  const menuAccess = useMenuAccess();
  const pagePermissions = useMyPagePermissions();
  const [menuFilter, setMenuFilter] = useState("");
  const preferenceKey = `duk360.preferences.${u.email || u.username || "user"}`;
  const [preferences, setPreferences] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(preferenceKey) || "{}");
    } catch {
      return {};
    }
  });
  const favorites = Array.isArray(preferences.favorites) ? preferences.favorites : [];
  const language = preferences.language || "en-IN";
  const roles = Array.isArray(u.roles) ? u.roles : [];
  const dashboardRoles = [...new Set(roles.map(normalizeRole).filter(Boolean))];
  const isAdmin = dashboardRoles.includes("ADMIN");
  const academicRoleCodes = ["ACADEMIC", "ACADEMIC_OFFICER", "REGISTRAR", "TEACHER", "FACULTY"];
  const hasAcademicAccess = isAdmin || dashboardRoles.some(role => academicRoleCodes.includes(role));
  const hasOperationsAccess = isAdmin || dashboardRoles.some(role => [...academicRoleCodes, "STUDENT"].includes(role));
  const hasFinanceAccess = isAdmin || dashboardRoles.some(role => ["FINANCE", "FINANCE_OFFICER", "STUDENT"].includes(role));
  const hasSchoolAssistantAccess = isAdmin || dashboardRoles.includes("SCHOOL_ASSISTANT");
  const normalizedFilter = menuFilter.trim().toLowerCase();
  const dashboardItems = [
    { to: "/dashboard", icon: "DB", label: "Overview", end: true },
    ...dashboardRoles.map(role => ({
      to: `/dashboard/${role.toLowerCase()}`,
      icon: role.slice(0, 2),
      label: dashboardLabel(role)
    }))
  ];
  const academicSections = [
    {
      title: "Campus Structure",
      items: [
        { to: "/academic/organisations", icon: "OG", label: "Organisations" },
        { to: "/academic/campuses", icon: "CP", label: "Campuses" },
        { to: "/academic/organisation-campus-mapping", icon: "OC", label: "Organisation Campus Mapping" },
        { to: "/academic/schools", icon: "SC", label: "Schools" },
        { to: "/academic/departments", icon: "DP", label: "Departments" },
        { to: "/academic/campus-departments", icon: "CD", label: "Campus Departments" },
        { to: "/academic/campus-programmes", icon: "CG", label: "Campus Programmes" }
      ]
    },
    {
      title: "Course Setup",
      items: [
        { to: "/academic", icon: "AC", label: "Courses", end: true },
        { to: "/academic/course-types", icon: "CT", label: "Course Types" },
        { to: "/academic/week-days", icon: "WD", label: "Week Days" },
        { to: "/academic/time-slots", icon: "TS", label: "Time Slots" }
      ]
    },
    {
      title: "Programme Design",
      items: [
        { to: "/academic/programmes", icon: "PR", label: "Programmes" },
        { to: "/academic/degree-master", icon: "DG", label: "Degree Master" },
        { to: "/academic/programme-categories", icon: "PC", label: "Programme Categories" },
        { to: "/academic/programme-specializations", icon: "PS", label: "Programme Specializations" },
        { to: "/academic/curriculums", icon: "CU", label: "Curriculums" },
        { to: "/academic/programme-semesters", icon: "PM", label: "Programme Semesters" },
        { to: "/academic/programme-builder", icon: "PB", label: "Programme Builder" },
        { to: "/academic/programme-structures", icon: "ST", label: "Programme Structures" },
        { to: "/academic/programme-credit-rules", icon: "RC", label: "Programme Credit Rules" },
        { to: "/academic/electives", icon: "EL", label: "Electives" }
      ]
    },
    {
      title: "Academic Calendar",
      items: [
        { to: "/academic/academic-years", icon: "YR", label: "Academic Years" },
        { to: "/academic/intakes", icon: "IN", label: "Intakes" },
        { to: "/academic/semesters", icon: "SM", label: "Semesters" },
        { to: "/academic/batches", icon: "BT", label: "Batches" },
        { to: "/academic/academic-terms", icon: "TM", label: "Academic Terms" },
        { to: "/academic/calendar", icon: "CL", label: "Academic Calendar" }
      ]
    }
  ].map(section => ({ ...section, items: section.items.filter(item => hasMenuPath(menuAccess, item.to)) }));
  const adminSections = (isAdmin ? [
    {
      title: "IAM Admin",
      items: [
        { to: "/iam/roles", icon: "RL", label: "Roles" },
        { to: "/iam/permissions", icon: "PM", label: "Permissions" },
        { to: "/iam/role-permissions", icon: "RP", label: "Role Permissions" },
        { to: "/iam/users", icon: "US", label: "Users" },
        { to: "/iam/user-roles", icon: "UR", label: "User Roles" },
        { to: "/iam/pages-master", icon: "PG", label: "Pages" },
        { to: "/iam/menu-master", icon: "MN", label: "Menu Master" },
        { to: "/iam/action-master", icon: "AM", label: "Actions" },
        { to: "/iam/role-menus", icon: "RM", label: "Role Menus" },
        { to: "/iam/user-menus", icon: "UM", label: "User Menus" },
        { to: "/iam/role-page-permissions", icon: "RG", label: "Role Page Permissions" },
        { to: "/iam/user-page-permissions", icon: "UG", label: "User Page Permissions" }
      ]
    },
    {
      title: "Notifications Admin",
      items: [
        { to: "/notifications/overview", icon: "OV", label: "Overview" },
        { to: "/notifications/channels", icon: "CH", label: "Channels" },
        { to: "/notifications/send", icon: "SN", label: "Send Notification" },
        { to: "/notifications/logs", icon: "LG", label: "Delivery Logs" }
      ]
    }
  ] : []).map(section => ({ ...section, items: section.items.filter(item => hasMenuPath(menuAccess, item.to)) }));
  const operationItems = (hasOperationsAccess ? [
    { to: "/students", icon: "ST", label: "Students" },
    { to: "/attendance", icon: "AT", label: "Attendance" },
    { to: "/exam-registrations", icon: "ER", label: "Exam Registrations" }
  ] : []).filter(item => hasMenuPath(menuAccess, item.to));
  const financeItems = (hasFinanceAccess ? [
    { to: "/finance/overview", icon: "OV", label: "Overview" },
    { to: "/finance/categories", icon: "FC", label: "Fee Categories" },
    { to: "/finance/fine-categories", icon: "FN", label: "Fine Categories" },
    { to: "/finance/gateways", icon: "PG", label: "Payment Gateways" },
    { to: "/finance/demo-payment", icon: "DP", label: "Demo Payment" },
    { to: "/finance/demands", icon: "FD", label: "Fee Demands" },
    { to: "/finance/invoices", icon: "IV", label: "Invoices" },
    { to: "/finance/transactions", icon: "TX", label: "Transactions" },
    { to: "/finance/ledger", icon: "LG", label: "Student Ledger" }
  ] : []).filter(item => hasMenuPath(menuAccess, item.to));
  const schoolItems = (hasSchoolAssistantAccess ? [
    { to: "/academic/faculty", icon: "FA", label: "Faculty" },
    { to: "/academic/course-faculty-mapping", icon: "CF", label: "Course & Faculty Mapping" }
  ] : []).filter(item => hasMenuPath(menuAccess, item.to));

  function savePreferences(nextPreferences) {
    setPreferences(nextPreferences);
    localStorage.setItem(preferenceKey, JSON.stringify(nextPreferences));
  }

  function toggleFavorite(to) {
    const nextFavorites = favorites.includes(to)
      ? favorites.filter(item => item !== to)
      : [...favorites, to];
    savePreferences({ ...preferences, favorites: nextFavorites });
  }

  function changeLanguage(nextLanguage) {
    savePreferences({ ...preferences, language: nextLanguage });
  }

  function filterItems(items) {
    return normalizedFilter
      ? items.filter(item => item.label.toLowerCase().includes(normalizedFilter))
      : items;
  }

  function renderLinks(items) {
    return filterItems(items).map(item => (
      <MenuLink
        key={item.to}
        to={item.to}
        icon={item.icon}
        end={item.end}
        favorite={favorites.includes(item.to)}
        onToggleFavorite={toggleFavorite}
      >
        {item.label}
      </MenuLink>
    ));
  }

  function isActiveItem(item) {
    return item.end ? location.pathname === item.to : location.pathname.startsWith(item.to);
  }

  function hasActive(items) {
    return items.some(isActiveItem);
  }

  const visibleDashboards = filterItems(dashboardItems);
  const visibleAdminSections = adminSections
    .map(section => ({ ...section, items: filterItems(section.items) }))
    .filter(section => section.items.length);
  const visibleOperations = filterItems(operationItems);
  const visibleFinance = filterItems(financeItems);
  const visibleSchool = filterItems(schoolItems);
  const visibleAcademicSections = hasAcademicAccess ? academicSections
    .map(section => ({ ...section, items: filterItems(section.items) }))
    .filter(section => section.items.length) : [];
  const visibleAdminCount = visibleAdminSections.reduce((total, section) => total + section.items.length, 0);
  const visibleCount = visibleDashboards.length + visibleAdminCount + visibleOperations.length
    + visibleFinance.length + visibleSchool.length + visibleAcademicSections.reduce((total, section) => total + section.items.length, 0);
  const openWhenSearching = Boolean(normalizedFilter);
  const allMenuItems = [
    ...dashboardItems,
    ...adminSections.flatMap(section => section.items),
    ...(hasAcademicAccess ? academicSections.flatMap(section => section.items) : []),
    ...operationItems,
    ...financeItems,
    ...schoolItems
  ];
  const favoriteItems = favorites
    .map(path => allMenuItems.find(item => item.to === path))
    .filter(Boolean);
  const visibleFavorites = filterItems(favoriteItems);

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">D360</div>
          <div>
            <h2>Duk360</h2>
            <span>Campus ERP</span>
          </div>
        </div>

        <div className="menu-search">
          <span>SR</span>
          <input
            value={menuFilter}
            onChange={e => setMenuFilter(e.target.value)}
            placeholder="Search menu"
            aria-label="Search menu"
          />
        </div>

        <nav className="sidebar-nav">
          {!visibleCount && <div className="menu-empty">No matching menu items</div>}

          {visibleFavorites.length > 0 && (
            <MenuGroup title="Favorites" count={visibleFavorites.length} defaultOpen forceOpen={hasActive(favoriteItems)}>
              {renderLinks(favoriteItems)}
            </MenuGroup>
          )}

          {visibleDashboards.length > 0 && (
            <MenuGroup title="Dashboards" count={visibleDashboards.length} defaultOpen forceOpen={hasActive(dashboardItems)}>
              {renderLinks(dashboardItems)}
            </MenuGroup>
          )}

          {visibleAcademicSections.length > 0 && (
            <MenuGroup
              title="Academics"
              count={visibleAcademicSections.reduce((total, section) => total + section.items.length, 0)}
              defaultOpen
              forceOpen={academicSections.some(section => hasActive(section.items))}
            >
              {visibleAcademicSections.map((section, index) => (
                <MenuSection
                  key={section.title}
                  title={section.title}
                  count={section.items.length}
                  defaultOpen={openWhenSearching || index === 0}
                  forceOpen={hasActive(section.items)}
                >
                  {section.items.map(item => (
                    <MenuLink
                      key={item.to}
                      to={item.to}
                      icon={item.icon}
                      end={item.end}
                      favorite={favorites.includes(item.to)}
                      onToggleFavorite={toggleFavorite}
                    >
                      {item.label}
                    </MenuLink>
                  ))}
                </MenuSection>
              ))}
            </MenuGroup>
          )}

          {visibleOperations.length > 0 && (
            <MenuGroup title="Operations" count={visibleOperations.length} defaultOpen forceOpen={hasActive(operationItems)}>
              {renderLinks(operationItems)}
            </MenuGroup>
          )}

          {visibleSchool.length > 0 && (
            <MenuGroup title="School Operations" count={visibleSchool.length} defaultOpen forceOpen={hasActive(schoolItems)}>
              {renderLinks(schoolItems)}
            </MenuGroup>
          )}

          {visibleFinance.length > 0 && (
            <MenuGroup title="Finance" count={visibleFinance.length} defaultOpen={openWhenSearching} forceOpen={hasActive(financeItems)}>
              <MenuSection
                title="Finance Management"
                count={visibleFinance.length}
                defaultOpen
                forceOpen={hasActive(financeItems)}
              >
                {renderLinks(financeItems)}
              </MenuSection>
            </MenuGroup>
          )}

          {visibleAdminSections.length > 0 && (
            <MenuGroup
              title="Administration"
              count={visibleAdminCount}
              defaultOpen={openWhenSearching}
              forceOpen={adminSections.some(section => hasActive(section.items))}
            >
              {visibleAdminSections.map(section => (
                <MenuSection
                  key={section.title}
                  title={section.title}
                  count={section.items.length}
                  defaultOpen={openWhenSearching || location.pathname.startsWith("/iam")}
                  forceOpen={hasActive(section.items)}
                >
                  {section.items.map(item => (
                    <MenuLink
                      key={item.to}
                      to={item.to}
                      icon={item.icon}
                      end={item.end}
                      favorite={favorites.includes(item.to)}
                      onToggleFavorite={toggleFavorite}
                    >
                      {item.label}
                    </MenuLink>
                  ))}
                </MenuSection>
              ))}
            </MenuGroup>
          )}
        </nav>

        <div className="sidebar-account">
          <span>Signed in</span>
          <strong>{u.email || u.username || "User"}</strong>
          <em>{roles.join(", ") || "No role"}</em>
          <button className="secondary" onClick={() => { logout(); nav("/login"); }}>Logout</button>
        </div>
      </aside>

      <section className="main">
        <header className="topbar">
          <div>
            <span className="topbar-label">Signed in as</span>
            <b>{u.email || u.username || "User"}</b>
          </div>
          <div className="topbar-actions">
            <NotificationBell />
            <label className="language-select">
              <span>Language</span>
              <select value={language} onChange={event => changeLanguage(event.target.value)}>
                <option value="en-IN">English</option>
                <option value="hi-IN">Hindi</option>
                <option value="ml-IN">Malayalam</option>
              </select>
            </label>
          </div>
        </header>
        <main>
          <Suspense fallback={<div className="card">Loading...</div>}>
            {hasMenuPath(menuAccess, location.pathname) && hasPageAction(pagePermissions, location.pathname, "VIEW") ? children : (
              <div className="card error access-restricted">
                <h3>Access restricted</h3>
                <p>Your role does not have access to this page. Contact an administrator if you believe this is a mistake.</p>
              </div>
            )}
          </Suspense>
        </main>
      </section>
    </div>
  );
}

export default function PL({ children }) {
  return <Protected><Layout>{children}</Layout></Protected>;
}
