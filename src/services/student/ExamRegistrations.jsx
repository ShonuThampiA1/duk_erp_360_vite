import React,{useEffect,useMemo,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const EXAM_TYPES=["REGULAR","SUPPLEMENTARY","IMPROVEMENT"];
const emptyForm={studentId:"",curriculumId:"",semesterId:"",courseId:"",academicYearId:"",examType:"REGULAR",registrationStatus:"REGISTERED",remarks:""};

export default function ExamRegistrations(){const can=usePageActions();
  const[students,setStudents]=useState([]);
  const[curriculums,setCurriculums]=useState([]);
  const[semesters,setSemesters]=useState([]);
  const[structures,setStructures]=useState([]);
  const[academicYears,setAcademicYears]=useState([]);
  const[registrations,setRegistrations]=useState([]);
  const[form,setForm]=useState(emptyForm);
  const[editingId,setEditingId]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);

  async function loadAll(){
    const[st,cu,sem,ps,ay,reg]=await Promise.all([
      API.get("/api/students"),
      API.get("/api/academic/curriculums"),
      API.get("/api/academic/programme-semesters"),
      API.get("/api/academic/programme-structures"),
      API.get("/api/academic/academic-years"),
      API.get("/api/students/exam-registrations")
    ]);
    setStudents(st.data);setCurriculums(cu.data);setSemesters(sem.data);setStructures(ps.data);setAcademicYears(ay.data);setRegistrations(reg.data);
  }
  useEffect(()=>{loadAll().catch(()=>setError("Unable to load exam registrations"))},[]);

  const filteredSemesters=useMemo(()=>semesters.filter(s=>!form.curriculumId||String(s.curriculum_id)===String(form.curriculumId)),[semesters,form.curriculumId]);
  const eligibleCourses=useMemo(()=>structures.filter(s=>String(s.curriculum_id)===String(form.curriculumId)&&String(s.semester_id)===String(form.semesterId)),[structures,form.curriculumId,form.semesterId]);

  function studentLabel(s){return `${s.enrollment_no?`${s.enrollment_no} - `:""}${s.student_name}`;}
  function curriculumLabel(c){
    const programme=c.programme_code?`${c.programme_code} - ${c.programme_name}`:c.programme_name||"Programme";
    return `${programme} | ${c.regulation}${c.curriculum_name?` - ${c.curriculum_name}`:""}`;
  }
  function termLabel(s){return `Sem ${s.semester_no}${s.semester_name?` - ${s.semester_name}`:""}`;}
  function courseLabel(row){return `${row.course_code?`${row.course_code} - `:""}${row.course_name||row.structure_title||"Course"}`;}

  function change(e){
    const{name,value}=e.target;
    setForm(current=>({
      ...current,
      [name]:value,
      ...(name==="curriculumId"?{semesterId:"",courseId:""}:{}),
      ...(name==="semesterId"?{courseId:""}:{})
    }));
  }
  function reset(){setForm(emptyForm);setEditingId(null);setError("");}
  function edit(row){
    setEditingId(row.exam_registration_id);
    setForm({
      studentId:row.student_id||"",
      curriculumId:row.curriculum_id||"",
      semesterId:row.semester_id||"",
      courseId:row.course_id||"",
      academicYearId:row.academic_year_id||"",
      examType:row.exam_type||"REGULAR",
      registrationStatus:row.registration_status||"REGISTERED",
      remarks:row.remarks||""
    });
    setError("");
  }

  async function save(e){if(editingId?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setError("");
    if(!editingId){
      if(!form.studentId)return setError("Student is required");
      if(!form.curriculumId)return setError("Curriculum is required");
      if(!form.semesterId)return setError("Term is required");
      if(!form.courseId)return setError("Course is required");
      if(!form.academicYearId)return setError("Academic year is required");
    }
    setLoading(true);
    try{
      if(editingId){
        await API.put(`/api/students/exam-registrations/${editingId}`,{examType:form.examType,registrationStatus:form.registrationStatus,remarks:form.remarks.trim()||null});
      }else{
        await API.post("/api/students/exam-registrations",{studentId:form.studentId,curriculumId:form.curriculumId,semesterId:form.semesterId,courseId:form.courseId,academicYearId:form.academicYearId,examType:form.examType,remarks:form.remarks.trim()||null});
      }
      reset();
      await loadAll();
    }catch(err){setError(err.response?.data?.message||"Unable to save exam registration")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this exam registration?"))return;
    setError("");
    try{
      await API.delete(`/api/students/exam-registrations/${id}`);
      if(String(editingId)===String(id))reset();
      await loadAll();
    }catch(err){setError(err.response?.data?.message||"Unable to delete exam registration")}
  }

  const activeCount=registrations.filter(r=>r.registration_status!=="CANCELLED").length;

  return <PermissionGuard permission="STUDENT_VIEW"><section className="builder-page"><div className="builder-hero"><div><p className="eyebrow">Examinations</p><h2>Exam Registrations</h2><p>Register students for exams in courses that are part of their curriculum's term structure.</p></div><div className="builder-stats"><div><span>Registrations</span><strong>{registrations.length}</strong></div><div><span>Active</span><strong>{activeCount}</strong></div><div><span>Cancelled</span><strong>{registrations.length-activeCount}</strong></div></div></div><div className="programme-structure-workspace"><form className="card builder-form" onSubmit={save}><div className="admin-card-title"><div><h3>{editingId?"Edit Registration":"New Registration"}</h3><p>{editingId?"Update exam type, status, or remarks for this registration.":"Pick a student, curriculum, term, and course to register for an exam."}</p></div>{editingId&&<button type="button" className="secondary" onClick={reset}>Clear</button>}</div><div className="builder-fields"><div><label>Student</label><select name="studentId" value={form.studentId} onChange={change} disabled={!!editingId}><option value="">Select student</option>{students.map(s=><option key={s.student_id} value={s.student_id}>{studentLabel(s)}</option>)}</select></div><div><label>Curriculum</label><select name="curriculumId" value={form.curriculumId} onChange={change} disabled={!!editingId}><option value="">Select curriculum</option>{curriculums.map(c=><option key={c.curriculum_id} value={c.curriculum_id}>{curriculumLabel(c)}</option>)}</select></div><div><label>Term</label><select name="semesterId" value={form.semesterId} onChange={change} disabled={!!editingId}><option value="">Select term</option>{filteredSemesters.map(s=><option key={s.semester_id} value={s.semester_id}>{termLabel(s)}</option>)}</select></div><div><label>Course</label><select name="courseId" value={form.courseId} onChange={change} disabled={!!editingId}><option value="">Select course</option>{eligibleCourses.map(row=><option key={row.structure_id} value={row.course_id}>{courseLabel(row)}</option>)}</select></div><div><label>Academic Year</label><select name="academicYearId" value={form.academicYearId} onChange={change} disabled={!!editingId}><option value="">Select academic year</option>{academicYears.map(y=><option key={y.academic_year_id} value={y.academic_year_id}>{y.academic_year}</option>)}</select></div><div><label>Exam Type</label><select name="examType" value={form.examType} onChange={change}>{EXAM_TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select></div>{editingId&&<div><label>Status</label><select name="registrationStatus" value={form.registrationStatus} onChange={change}><option value="REGISTERED">Registered</option><option value="CANCELLED">Cancelled</option></select></div>}<div><label>Remarks</label><input name="remarks" value={form.remarks} onChange={e=>setForm({...form,remarks:e.target.value})}/></div></div><div className="actions"><button disabled={loading}>{editingId?"Save Registration":"Register"}</button></div>{error&&<p className="error">{error}</p>}</form><section className="card admin-table-card"><div className="admin-card-title"><div><h3>Registrations</h3><p>All exam registrations across students and terms.</p></div></div><div className="table-wrap"><table className="admin-table"><thead><tr><th>Student</th><th>Curriculum</th><th>Term</th><th>Course</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead><tbody>{registrations.map(row=><tr key={row.exam_registration_id}><td>{row.enrollment_no?`${row.enrollment_no} - `:""}{row.student_name}</td><td>{row.programme_code?`${row.programme_code} - `:""}{row.regulation||row.curriculum_name}</td><td>{row.semester_no?`Sem ${row.semester_no}`:""}{row.semester_name?` - ${row.semester_name}`:""}</td><td>{row.course_code?`${row.course_code} - `:""}{row.course_name}</td><td>{row.exam_type}</td><td>{row.registration_status}</td><td><div className="actions table-actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.exam_registration_id)}>Delete</button></div></td></tr>)}{registrations.length===0&&<tr><td colSpan="7">No exam registrations found.</td></tr>}</tbody></table></div></section></div></section></PermissionGuard>;
}
