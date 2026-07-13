import React,{useEffect,useMemo,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const emptyOffering={programmeId:"",specializationId:"",semesterId:"",courseId:"",courseTypeId:"",sectionName:"A",maxStrength:"",active:true};
const emptyAllocation={facultyId:"",facultyRole:"COURSE_INSTRUCTOR",isPrimary:true};
const FACULTY_ROLES=["COURSE_INSTRUCTOR","CO_INSTRUCTOR","LAB_INSTRUCTOR","GUEST_FACULTY"];

export default function CourseFacultyMapping(){const can=usePageActions();
  const[terms,setTerms]=useState([]);
  const[courseOfferings,setCourseOfferings]=useState([]);
  const[facultyAllocations,setFacultyAllocations]=useState([]);
  const[programmes,setProgrammes]=useState([]);
  const[specializations,setSpecializations]=useState([]);
  const[semesters,setSemesters]=useState([]);
  const[courses,setCourses]=useState([]);
  const[courseTypes,setCourseTypes]=useState([]);
  const[facultyList,setFacultyList]=useState([]);
  const[selectedTermId,setSelectedTermId]=useState("");
  const[selectedOfferingId,setSelectedOfferingId]=useState("");
  const[offeringForm,setOfferingForm]=useState(emptyOffering);
  const[editingOfferingId,setEditingOfferingId]=useState(null);
  const[offeringError,setOfferingError]=useState("");
  const[offeringLoading,setOfferingLoading]=useState(false);
  const[allocationForm,setAllocationForm]=useState(emptyAllocation);
  const[editingAllocationId,setEditingAllocationId]=useState(null);
  const[allocationError,setAllocationError]=useState("");
  const[allocationLoading,setAllocationLoading]=useState(false);
  const[error,setError]=useState("");

  async function loadAll(){
    const[t,co,fa,p,sp,sem,c,ct,f]=await Promise.all([
      API.get("/api/academic/academic-terms"),
      API.get("/api/academic/course-offerings"),
      API.get("/api/academic/course-faculty-allocations"),
      API.get("/api/academic/programmes"),
      API.get("/api/academic/programme-specializations"),
      API.get("/api/academic/programme-semesters"),
      API.get("/api/academic/courses"),
      API.get("/api/academic/course-types"),
      API.get("/api/academic/faculty")
    ]);
    setTerms(t.data);setCourseOfferings(co.data);setFacultyAllocations(fa.data);setProgrammes(p.data);setSpecializations(sp.data);setSemesters(sem.data);setCourses(c.data);setCourseTypes(ct.data);setFacultyList(f.data);
  }
  useEffect(()=>{loadAll().catch(()=>setError("Unable to load course and faculty mapping data"))},[]);

  const selectedTerm=terms.find(t=>String(t.term_id)===String(selectedTermId));
  const termOfferings=useMemo(()=>courseOfferings.filter(o=>String(o.term_id)===String(selectedTermId)),[courseOfferings,selectedTermId]);
  const selectedOffering=termOfferings.find(o=>String(o.offering_id)===String(selectedOfferingId));
  const offeringAllocations=useMemo(()=>facultyAllocations.filter(a=>String(a.offering_id)===String(selectedOfferingId)),[facultyAllocations,selectedOfferingId]);
  const filteredSpecializations=useMemo(()=>specializations.filter(s=>!offeringForm.programmeId||String(s.programme_id)===String(offeringForm.programmeId)),[specializations,offeringForm.programmeId]);

  function termLabel(t){return `${t.term_name||`Sem ${t.semester_no}`}${t.programme_code?` — ${t.programme_code}`:""}${t.batch_year?` (${t.batch_year})`:""}`;}
  function courseLabel(c){return `${c.course_code?`${c.course_code} - `:""}${c.course_name||c.course_title}`;}
  function facultyLabel(f){return `${f.faculty_code?`${f.faculty_code} - `:""}${f.faculty_name}`;}

  function selectTerm(id){
    setSelectedTermId(id);
    setSelectedOfferingId("");
    resetOffering();
    resetAllocation();
  }
  function selectOffering(id){
    setSelectedOfferingId(id);
    resetAllocation();
  }

  function changeOffering(e){
    const{name,value,type,checked}=e.target;
    setOfferingForm(current=>({...current,[name]:type==="checkbox"?checked:value,...(name==="programmeId"?{specializationId:""}:{})}));
  }
  function resetOffering(){setOfferingForm(emptyOffering);setEditingOfferingId(null);setOfferingError("");}
  function editOffering(row){
    setEditingOfferingId(row.offering_id);
    setOfferingForm({
      programmeId:row.programme_id||"",
      specializationId:row.specialization_id||"",
      semesterId:row.semester_id||"",
      courseId:row.course_id||"",
      courseTypeId:row.course_type_id||"",
      sectionName:row.section_name||"A",
      maxStrength:row.max_strength??"",
      active:row.active!==false
    });
    setOfferingError("");
  }
  async function saveOffering(e){if(!can("CREATE")&&!can("EDIT")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setOfferingError("");
    if(!selectedTermId)return setOfferingError("Select a term first");
    if(!offeringForm.programmeId)return setOfferingError("Programme is required");
    if(!offeringForm.semesterId)return setOfferingError("Semester is required");
    if(!offeringForm.courseId)return setOfferingError("Course is required");
    const maxStrength=offeringForm.maxStrength===""?null:Number(offeringForm.maxStrength);
    if(maxStrength!==null&&(!Number.isInteger(maxStrength)||maxStrength<0))return setOfferingError("Max strength must be zero or more");
    setOfferingLoading(true);
    try{
      const body={
        termId:selectedTermId,
        programmeId:offeringForm.programmeId,
        specializationId:offeringForm.specializationId||null,
        semesterId:offeringForm.semesterId,
        courseId:offeringForm.courseId,
        courseTypeId:offeringForm.courseTypeId||null,
        sectionName:offeringForm.sectionName.trim()||"A",
        maxStrength,
        active:offeringForm.active
      };
      if(editingOfferingId)await API.put(`/api/academic/course-offerings/${editingOfferingId}`,body);
      else await API.post("/api/academic/course-offerings",body);
      resetOffering();
      await loadAll();
    }catch(err){setOfferingError(err.response?.data?.message||"Unable to save course offering")}
    finally{setOfferingLoading(false)}
  }
  async function removeOffering(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this course offering? Its faculty allocations will also be removed."))return;
    setOfferingError("");
    try{
      await API.delete(`/api/academic/course-offerings/${id}`);
      if(String(selectedOfferingId)===String(id))setSelectedOfferingId("");
      if(String(editingOfferingId)===String(id))resetOffering();
      await loadAll();
    }catch(err){setOfferingError(err.response?.data?.message||"Unable to delete course offering")}
  }

  function changeAllocation(e){
    const{name,value,type,checked}=e.target;
    setAllocationForm(current=>({...current,[name]:type==="checkbox"?checked:value}));
  }
  function resetAllocation(){setAllocationForm(emptyAllocation);setEditingAllocationId(null);setAllocationError("");}
  function editAllocation(row){
    setEditingAllocationId(row.allocation_id);
    setAllocationForm({facultyId:row.faculty_id||"",facultyRole:row.faculty_role||"COURSE_INSTRUCTOR",isPrimary:row.is_primary!==false});
    setAllocationError("");
  }
  async function saveAllocation(e){if(!can("CREATE")&&!can("EDIT")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setAllocationError("");
    if(!selectedOfferingId)return setAllocationError("Select a course offering first");
    if(!editingAllocationId&&!allocationForm.facultyId)return setAllocationError("Faculty is required");
    setAllocationLoading(true);
    try{
      if(editingAllocationId){
        await API.put(`/api/academic/course-faculty-allocations/${editingAllocationId}`,{facultyRole:allocationForm.facultyRole,isPrimary:allocationForm.isPrimary});
      }else{
        await API.post("/api/academic/course-faculty-allocations",{offeringId:selectedOfferingId,facultyId:allocationForm.facultyId,facultyRole:allocationForm.facultyRole,isPrimary:allocationForm.isPrimary});
      }
      resetAllocation();
      await loadAll();
    }catch(err){setAllocationError(err.response?.data?.message||"Unable to save faculty allocation")}
    finally{setAllocationLoading(false)}
  }
  async function removeAllocation(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Remove this faculty allocation?"))return;
    setAllocationError("");
    try{
      await API.delete(`/api/academic/course-faculty-allocations/${id}`);
      if(String(editingAllocationId)===String(id))resetAllocation();
      await loadAll();
    }catch(err){setAllocationError(err.response?.data?.message||"Unable to remove faculty allocation")}
  }

  const sidePanel=<aside className="structure-list card"><div className="admin-card-title"><div><h3>Terms</h3><p>Pick a term to manage its course offerings. Create new terms under Academic Terms.</p></div></div>{terms.map(t=><button key={t.term_id} type="button" className={String(selectedTermId)===String(t.term_id)?"structure-item active":"structure-item"} onClick={()=>selectTerm(t.term_id)}><strong>{termLabel(t)}</strong><span>{t.start_date?String(t.start_date).slice(0,10):""}{t.end_date?` – ${String(t.end_date).slice(0,10)}`:""}</span><small>{t.active===false?"Inactive":"Active"}</small></button>)}{terms.length===0&&<p>No academic terms yet. Create one under Academic Calendar &gt; Academic Terms.</p>}</aside>;

  const mainPanel=<div className="builder-main">{!selectedTermId&&<div className="card empty-state"><h3>Select a term</h3><p>Choose a term on the left to manage its course offerings and faculty.</p></div>}{selectedTermId&&<><section className="card builder-form"><div className="admin-card-title"><div><h3>{editingOfferingId?"Edit Course Offering":"New Course Offering"}</h3><p>Offer a course under {selectedTerm?termLabel(selectedTerm):"this term"}.</p></div>{editingOfferingId&&<button type="button" className="secondary" onClick={resetOffering}>Clear</button>}</div><form onSubmit={saveOffering}><div className="builder-fields"><div><label>Programme</label><select name="programmeId" value={offeringForm.programmeId} onChange={changeOffering}><option value="">Select programme</option>{programmes.map(p=><option key={p.programme_id} value={p.programme_id}>{p.programme_code?`${p.programme_code} - `:""}{p.programme_name}</option>)}</select></div><div><label>Specialization</label><select name="specializationId" value={offeringForm.specializationId} onChange={changeOffering}><option value="">No specialization</option>{filteredSpecializations.map(s=><option key={s.specialization_id} value={s.specialization_id}>{s.specialization_code?`${s.specialization_code} - `:""}{s.specialization_name}</option>)}</select></div><div><label>Semester</label><select name="semesterId" value={offeringForm.semesterId} onChange={changeOffering}><option value="">Select semester</option>{semesters.map(s=><option key={s.semester_id} value={s.semester_id}>{s.semester_no}{s.semester_name?` - ${s.semester_name}`:""}</option>)}</select></div><div><label>Course</label><select name="courseId" value={offeringForm.courseId} onChange={changeOffering}><option value="">Select course</option>{courses.map(c=><option key={c.course_id} value={c.course_id}>{courseLabel(c)}</option>)}</select></div><div><label>Course Type</label><select name="courseTypeId" value={offeringForm.courseTypeId} onChange={changeOffering}><option value="">No fixed type</option>{courseTypes.map(t=><option key={t.course_type_id} value={t.course_type_id}>{t.course_type_code} - {t.course_type_name}</option>)}</select></div><div><label>Section</label><input name="sectionName" value={offeringForm.sectionName} onChange={changeOffering}/></div><div><label>Max Strength</label><input type="number" min="0" name="maxStrength" value={offeringForm.maxStrength} onChange={changeOffering}/></div><label className="check"><input type="checkbox" name="active" checked={offeringForm.active} onChange={changeOffering}/> Active</label></div><div className="actions"><button disabled={offeringLoading}>{editingOfferingId?"Save Offering":"Create Offering"}</button></div>{offeringError&&<p className="error">{offeringError}</p>}</form></section><section className="card admin-table-card"><div className="admin-card-title"><div><h3>Course Offerings</h3><p>Click a row to manage its faculty allocations.</p></div></div><div className="table-wrap"><table className="admin-table"><thead><tr><th>Course</th><th>Programme</th><th>Specialization</th><th>Sem</th><th>Section</th><th>Max</th><th>Status</th><th>Actions</th></tr></thead><tbody>{termOfferings.map(row=><tr key={row.offering_id} className={String(selectedOfferingId)===String(row.offering_id)?"active-row":""}><td><button type="button" className="link-cell" onClick={()=>selectOffering(row.offering_id)}>{row.course_code?`${row.course_code} - `:""}{row.course_name}</button></td><td>{row.programme_code}</td><td>{row.specialization_code||"-"}</td><td>{row.semester_no}</td><td>{row.section_name}</td><td>{row.max_strength??"-"}</td><td>{row.active===false?"Inactive":"Active"}</td><td><div className="actions table-actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>editOffering(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>removeOffering(row.offering_id)}>Delete</button></div></td></tr>)}{termOfferings.length===0&&<tr><td colSpan="8">No course offerings for this term yet.</td></tr>}</tbody></table></div></section><section className="card builder-form"><div className="admin-card-title"><div><h3>{editingAllocationId?"Edit Faculty Allocation":"Assign Faculty"}</h3><p>{selectedOffering?`Assign faculty to ${courseLabel(selectedOffering)} (Section ${selectedOffering.section_name}).`:"Select a course offering above to assign faculty."}</p></div>{editingAllocationId&&<button type="button" className="secondary" onClick={resetAllocation}>Clear</button>}</div><form onSubmit={saveAllocation}><div className="builder-fields"><div><label>Faculty</label><select name="facultyId" value={allocationForm.facultyId} onChange={changeAllocation} disabled={!selectedOfferingId||!!editingAllocationId}><option value="">Select faculty</option>{facultyList.map(f=><option key={f.faculty_id} value={f.faculty_id}>{facultyLabel(f)}</option>)}</select></div><div><label>Role</label><select name="facultyRole" value={allocationForm.facultyRole} onChange={changeAllocation} disabled={!selectedOfferingId}>{FACULTY_ROLES.map(r=><option key={r} value={r}>{r.replace(/_/g," ")}</option>)}</select></div><label className="check"><input type="checkbox" name="isPrimary" checked={allocationForm.isPrimary} onChange={changeAllocation} disabled={!selectedOfferingId}/> Primary Instructor</label></div><div className="actions"><button disabled={!selectedOfferingId||allocationLoading}>{editingAllocationId?"Save Allocation":"Assign Faculty"}</button></div>{allocationError&&<p className="error">{allocationError}</p>}</form></section><div className="structure-board">{!selectedOfferingId&&<div className="card empty-state"><h3>Select a course offering</h3><p>Choose an offering above to see and manage its assigned faculty.</p></div>}{selectedOfferingId&&offeringAllocations.length===0&&<div className="card empty-state"><h3>No faculty assigned</h3><p>Assign the first faculty member above.</p></div>}{selectedOfferingId&&offeringAllocations.length>0&&<section className="semester-board card"><div className="semester-head"><h3>{selectedOffering?courseLabel(selectedOffering):"Assigned Faculty"}</h3><span>{offeringAllocations.length} faculty</span></div><div className="line-list">{offeringAllocations.map(row=><article className="structure-line" key={row.allocation_id}><div><span className="line-type">{row.faculty_role?.replace(/_/g," ")}</span><h4>{facultyLabel(row)}</h4><p>{row.is_primary===false?"Secondary":"Primary"}</p></div><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>editAllocation(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>removeAllocation(row.allocation_id)}>Delete</button></div></article>)}</div></section>}</div></>}</div>;

  return <PermissionGuard permission="COURSE_FACULTY_MANAGE"><section className="builder-page"><div className="builder-hero"><div><p className="eyebrow">School operations</p><h2>Course &amp; Faculty Mapping</h2><p>Offer courses for a term and assign the faculty who teach them.</p></div><div className="builder-stats"><div><span>Terms</span><strong>{terms.length}</strong></div><div><span>Offerings This Term</span><strong>{termOfferings.length}</strong></div><div><span>Faculty Assigned</span><strong>{offeringAllocations.length}</strong></div></div></div>{error&&<p className="error">{error}</p>}<div className="builder-layout">{sidePanel}{mainPanel}</div></section></PermissionGuard>;
}
