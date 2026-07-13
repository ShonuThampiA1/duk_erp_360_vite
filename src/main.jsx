import React, { lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./style.css";
import Login from "./common/Login.jsx";
import PL from "./common/Layout.jsx";
import NotFound from "./common/NotFound.jsx";

const Dashboard = lazy(() => import("./common/Dashboard.jsx"));
const IAMAdmin = lazy(() => import("./services/iam/IAMAdmin.jsx"));
const Academic = lazy(() => import("./services/academic/Academic.jsx"));
const Programmes = lazy(() => import("./services/academic/Programmes.jsx"));
const DegreeMaster = lazy(() => import("./services/academic/DegreeMaster.jsx"));
const AcademicYears = lazy(() => import("./services/academic/AcademicYears.jsx"));
const Intakes = lazy(() => import("./services/academic/Intakes.jsx"));
const Semesters = lazy(() => import("./services/academic/Semesters.jsx"));
const ProgrammeCategories = lazy(() => import("./services/academic/ProgrammeCategories.jsx"));
const ProgrammeSpecializations = lazy(() => import("./services/academic/ProgrammeSpecializations.jsx"));
const ProgrammeStructures = lazy(() => import("./services/academic/ProgrammeStructures.jsx"));
const ProgrammeBuilder = lazy(() => import("./services/academic/ProgrammeBuilder.jsx"));
const CourseCategories = lazy(() => import("./services/academic/CourseCategories.jsx"));
const Curriculums = lazy(() => import("./services/academic/Curriculums.jsx"));
const ProgrammeSemesters = lazy(() => import("./services/academic/ProgrammeSemesters.jsx"));
const ProgrammeCreditRules = lazy(() => import("./services/academic/ProgrammeCreditRules.jsx"));
const Electives = lazy(() => import("./services/academic/Electives.jsx"));
const Batches = lazy(() => import("./services/academic/Batches.jsx"));
const AcademicTerms = lazy(() => import("./services/academic/AcademicTerms.jsx"));
const AcademicCalendar = lazy(() => import("./services/academic/AcademicCalendar.jsx"));
const Organisations = lazy(() => import("./services/academic/Organisations.jsx"));
const Campuses = lazy(() => import("./services/academic/Campuses.jsx"));
const Schools = lazy(() => import("./services/academic/Schools.jsx"));
const Departments = lazy(() => import("./services/academic/Departments.jsx"));
const OrganisationCampusMapping = lazy(() => import("./services/academic/OrganisationCampusMapping.jsx"));
const CampusDepartments = lazy(() => import("./services/academic/CampusDepartments.jsx"));
const CampusProgrammes = lazy(() => import("./services/academic/CampusProgrammes.jsx"));
const TimeSlots = lazy(() => import("./services/academic/TimeSlots.jsx"));
const WeekDays = lazy(() => import("./services/academic/WeekDays.jsx"));
const Faculty = lazy(() => import("./services/academic/Faculty.jsx"));
const CourseFacultyMapping = lazy(() => import("./services/academic/CourseFacultyMapping.jsx"));
const Students = lazy(() => import("./services/student/Students.jsx"));
const ExamRegistrations = lazy(() => import("./services/student/ExamRegistrations.jsx"));
const Attendance = lazy(() => import("./services/attendance/Attendance.jsx"));
const Payments = lazy(() => import("./services/payment/Payments.jsx"));
const Notifications = lazy(() => import("./services/notification/Notifications.jsx"));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<PL><Dashboard /></PL>} />
        <Route path="/dashboard/:dashboardRole" element={<PL><Dashboard /></PL>} />
        <Route path="/iam" element={<Navigate to="/iam/users" />} />
        <Route path="/iam/:iamSection" element={<PL><IAMAdmin /></PL>} />
        <Route path="/academic" element={<PL><Academic /></PL>} />
        <Route path="/academic/programmes" element={<PL><Programmes /></PL>} />
        <Route path="/academic/degree-master" element={<PL><DegreeMaster /></PL>} />
        <Route path="/academic/academic-years" element={<PL><AcademicYears /></PL>} />
        <Route path="/academic/intakes" element={<PL><Intakes /></PL>} />
        <Route path="/academic/semesters" element={<PL><Semesters /></PL>} />
        <Route path="/academic/programme-categories" element={<PL><ProgrammeCategories /></PL>} />
        <Route path="/academic/programme-specializations" element={<PL><ProgrammeSpecializations /></PL>} />
        <Route path="/academic/programme-builder" element={<PL><ProgrammeBuilder /></PL>} />
        <Route path="/academic/programme-structures" element={<PL><ProgrammeStructures /></PL>} />
        <Route path="/academic/programme-structure-details" element={<PL><ProgrammeStructures /></PL>} />
        <Route path="/academic/course-types" element={<PL><CourseCategories /></PL>} />
        <Route path="/academic/course-categories" element={<PL><CourseCategories /></PL>} />
        <Route path="/academic/curriculums" element={<PL><Curriculums /></PL>} />
        <Route path="/academic/programme-semesters" element={<PL><ProgrammeSemesters /></PL>} />
        <Route path="/academic/programme-credit-rules" element={<PL><ProgrammeCreditRules /></PL>} />
        <Route path="/academic/electives" element={<PL><Electives /></PL>} />
        <Route path="/academic/batches" element={<PL><Batches /></PL>} />
        <Route path="/academic/academic-terms" element={<PL><AcademicTerms /></PL>} />
        <Route path="/academic/calendar" element={<PL><AcademicCalendar /></PL>} />
        <Route path="/academic/organisations" element={<PL><Organisations /></PL>} />
        <Route path="/academic/campuses" element={<PL><Campuses /></PL>} />
        <Route path="/academic/schools" element={<PL><Schools /></PL>} />
        <Route path="/academic/departments" element={<PL><Departments /></PL>} />
        <Route path="/academic/organisation-campus-mapping" element={<PL><OrganisationCampusMapping /></PL>} />
        <Route path="/academic/campus-departments" element={<PL><CampusDepartments /></PL>} />
        <Route path="/academic/campus-programmes" element={<PL><CampusProgrammes /></PL>} />
        <Route path="/academic/week-days" element={<PL><WeekDays /></PL>} />
        <Route path="/academic/time-slots" element={<PL><TimeSlots /></PL>} />
        <Route path="/academic/faculty" element={<PL><Faculty /></PL>} />
        <Route path="/academic/course-faculty-mapping" element={<PL><CourseFacultyMapping /></PL>} />
        <Route path="/students" element={<PL><Students /></PL>} />
        <Route path="/exam-registrations" element={<PL><ExamRegistrations /></PL>} />
        <Route path="/attendance" element={<PL><Attendance /></PL>} />
        <Route path="/finance" element={<Navigate to="/finance/overview" />} />
        <Route path="/finance/:financeSection" element={<PL><Payments /></PL>} />
        <Route path="/payments" element={<PL><Payments /></PL>} />
        <Route path="/notifications" element={<Navigate to="/notifications/overview" />} />
        <Route path="/notifications/:notifSection" element={<PL><Notifications /></PL>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById("root")).render(<App />);
