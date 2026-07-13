import React from "react";
import { useParams } from "react-router-dom";
import { getUser, PermissionGuard } from "../shared/auth";

const dashboards = {
  ADMIN: {
    title: "Admin Dashboard",
    subtitle: "Institution operations, security, and system configuration.",
    stats: [
      ["IAM", "Users, roles, permissions"],
      ["Academic", "Programmes, schools, intakes"],
      ["Services", "Gateway and microservice status"]
    ],
    actions: [
      ["Manage IAM", "/iam"],
      ["Academic Setup", "/academic"],
      ["Students", "/students"]
    ],
    panels: [
      ["Access Control", "Review user roles, page permissions, and menu access from IAM Admin."],
      ["Academic Structure", "Maintain campuses, schools, departments, programmes, and semesters."],
      ["Operational Modules", "Monitor attendance, timetable, students, and payments from one place."]
    ]
  },
  REGISTRAR: {
    title: "Registrar Dashboard",
    subtitle: "Student records, academic setup, and enrollment workflows.",
    stats: [
      ["Records", "Student profiles and admissions"],
      ["Programmes", "Academic catalog maintenance"],
      ["Periods", "Intakes, years, and semesters"]
    ],
    actions: [
      ["Students", "/students"],
      ["Programmes", "/academic/programmes"],
      ["Academic Years", "/academic/academic-years"]
    ],
    panels: [
      ["Enrollment", "Keep student records aligned with programme and intake data."],
      ["Curriculum Setup", "Coordinate programme categories, course categories, and departments."],
      ["Academic Calendar", "Track active years, semesters, and intake windows."]
    ]
  },
  ACADEMIC: {
    title: "Academic Dashboard",
    subtitle: "Programmes, departments, courses, and teaching schedule setup.",
    stats: [
      ["Schools", "Schools and departments"],
      ["Courses", "Course categories and programmes"],
      ["Timetable", "Class planning"]
    ],
    actions: [
      ["Academic", "/academic"],
      ["Departments", "/academic/departments"]
    ],
    panels: [
      ["Department Oversight", "Review campus, school, and department structure."],
      ["Programme Planning", "Maintain programme catalogs and categories."],
      ["Teaching Schedule", "Use timetable tools to coordinate classes and rooms."]
    ]
  },
  ACADEMIC_OFFICER: null,
  TEACHER: {
    title: "Teacher Dashboard",
    subtitle: "Classes, attendance, timetable, and student activity.",
    stats: [
      ["Classes", "Today and upcoming sessions"],
      ["Attendance", "Capture and review attendance"],
      ["Students", "Learner lists and records"]
    ],
    actions: [
      ["Attendance", "/attendance"],
      ["Students", "/students"]
    ],
    panels: [
      ["Today", "Check scheduled classes and prepare attendance records."],
      ["Attendance Follow-up", "Review missing attendance and exceptions."],
      ["Student Support", "Open student records when follow-up is needed."]
    ]
  },
  FACULTY: null,
  STUDENT: {
    title: "Student Dashboard",
    subtitle: "Schedule, attendance, profile, and payments.",
    stats: [
      ["Timetable", "Upcoming classes"],
      ["Attendance", "Attendance status"],
      ["Payments", "Fees and balances"]
    ],
    actions: [
      ["Attendance", "/attendance"],
      ["Payments", "/payments"]
    ],
    panels: [
      ["My Schedule", "Track current and upcoming timetable entries."],
      ["My Attendance", "Review attendance records and recent updates."],
      ["My Payments", "Check payment status and outstanding items."]
    ]
  },
  FINANCE: {
    title: "Finance Dashboard",
    subtitle: "Payments, student balances, and fee operations.",
    stats: [
      ["Payments", "Payment records"],
      ["Students", "Student financial lookup"],
      ["Reports", "Collection overview"]
    ],
    actions: [
      ["Payments", "/payments"],
      ["Students", "/students"]
    ],
    panels: [
      ["Collections", "Review payment activity and outstanding balances."],
      ["Student Accounts", "Open student records while reconciling fees."],
      ["Operational Review", "Use payment data to support daily finance checks."]
    ]
  },
  FINANCE_OFFICER: {
    title: "Finance Officer Dashboard",
    subtitle: "Fee demands, invoice collection, student ledgers, and daily reconciliation.",
    stats: [
      ["Fee Demands", "Create and track student dues"],
      ["Invoices", "Post collections against pending invoices"],
      ["Ledgers", "Review student debit and credit movement"]
    ],
    actions: [
      ["Finance Management", "/finance"],
      ["Payments", "/payments"],
      ["Students", "/students"]
    ],
    panels: [
      ["Daily Collections", "Monitor pending demand, paid invoices, and payments received today."],
      ["Student Accounts", "Open ledger views to verify dues, collections, and adjustments."],
      ["Finance Controls", "Use role-based permissions for payment viewing and payment posting."]
    ]
  }
};

dashboards.FACULTY = dashboards.TEACHER;
dashboards.ACADEMIC_OFFICER = dashboards.ACADEMIC;

const rolePriority = ["ADMIN", "REGISTRAR", "ACADEMIC_OFFICER", "ACADEMIC", "TEACHER", "FACULTY", "FINANCE_OFFICER", "FINANCE", "STUDENT"];

function normalizeRole(role) {
  return String(role || "").trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
}

function labelFromRole(role) {
  return normalizeRole(role).replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

function chooseRole(userRoles, requestedRole) {
  const roles = userRoles.map(normalizeRole);
  const requested = normalizeRole(requestedRole);
  if (requested && (roles.includes(requested) || roles.includes("ADMIN")) && dashboards[requested]) return requested;
  return rolePriority.find(role => roles.includes(role) && dashboards[role]) || roles.find(role => dashboards[role]) || "DEFAULT";
}

const defaultDashboard = {
  title: "Dashboard",
  subtitle: "Your available ERP modules.",
  stats: [
    ["Academic", "Programmes and setup"],
    ["Students", "Student records"],
    ["Operations", "Timetable, attendance, payments"]
  ],
  actions: [
    ["Academic", "/academic"],
    ["Students", "/students"]
  ],
  panels: [
    ["Getting Started", "Use the side navigation to open the modules available to your account."],
    ["Access", "Your permissions decide which records and actions are available."],
    ["Profile", "Contact an administrator if your dashboard or modules do not match your role."]
  ]
};

export default function Dashboard() {
  const { dashboardRole } = useParams();
  const user = getUser();
  const userRoles = Array.isArray(user.roles) ? user.roles : [];
  const selectedRole = chooseRole(userRoles, dashboardRole);
  const dashboard = dashboards[selectedRole] || defaultDashboard;

  if (selectedRole === "STUDENT") {
    return (
      <PermissionGuard permission="DASHBOARD_VIEW">
        <div className="mb-8 p-8 bg-gradient-to-r from-primary-600 to-secondary-500 rounded-2xl shadow-xl text-white">
          <p className="text-primary-100 font-semibold tracking-wider uppercase text-sm mb-2">{labelFromRole(selectedRole)}</p>
          <h2 className="text-4xl font-extrabold mb-3">{dashboard.title}</h2>
          <p className="text-lg text-primary-50 opacity-90">{dashboard.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {dashboard.stats.map(([title, value]) => (
            <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-6 flex flex-col justify-between hover:shadow-lg transition-shadow duration-300" key={title}>
              <span className="text-neutral-500 text-sm font-semibold uppercase tracking-wider mb-2">{title}</span>
              <strong className="text-3xl font-bold text-primary-600">{value}</strong>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {dashboard.panels.map(([title, body]) => (
            <div className="bg-white rounded-xl shadow-md border border-neutral-100 p-6 hover:border-primary-200 transition-colors duration-300" key={title}>
              <h3 className="text-xl font-bold text-neutral-800 mb-3">{title}</h3>
              <p className="text-neutral-600 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </PermissionGuard>
    );
  }

  return (
    <PermissionGuard permission="DASHBOARD_VIEW">
      <div className="dashboard-head">
        <div>
          <p className="eyebrow">{selectedRole === "DEFAULT" ? "Overview" : labelFromRole(selectedRole)}</p>
          <h2>{dashboard.title}</h2>
          <p>{dashboard.subtitle}</p>
        </div>
      </div>

      <div className="grid grid3">
        {dashboard.stats.map(([title, value]) => (
          <div className="card metric" key={title}>
            <span>{title}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="grid grid3">
        {dashboard.panels.map(([title, body]) => (
          <div className="card" key={title}>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        ))}
      </div>
    </PermissionGuard>
  );
}
