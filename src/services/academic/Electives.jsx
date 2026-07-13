import React,{useEffect,useMemo,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const groupEmpty={curriculumId:"",specializationId:"",groupCode:"",groupName:"",minimumCreditRequired:"0",maximumCreditAllowed:"",electiveType:"ELECTIVE",active:true};
const courseEmpty={electiveGroupId:"",courseId:"",active:true};

export default function Electives(){const can=usePageActions();
  const[groups,setGroups]=useState([]);
  const[groupCourses,setGroupCourses]=useState([]);
  const[curriculums,setCurriculums]=useState([]);
  const[specializations,setSpecializations]=useState([]);
  const[courses,setCourses]=useState([]);
  const[selectedId,setSelectedId]=useState("");
  const[groupForm,setGroupForm]=useState(groupEmpty);
  const[courseForm,setCourseForm]=useState(courseEmpty);
  const[editingCourse,setEditingCourse]=useState(null);
  const[error,setError]=useState("");
  const[courseError,setCourseError]=useState("");
  const[loading,setLoading]=useState(false);
  const[courseLoading,setCourseLoading]=useState(false);

  const selected=groups.find(g=>String(g.elective_group_id)===String(selectedId));
  const selectedCourses=useMemo(()=>groupCourses.filter(c=>String(c.elective_group_id)===String(selectedId)),[groupCourses,selectedId]);
  const selectedCurriculum=curriculums.find(c=>String(c.curriculum_id)===String(groupForm.curriculumId));
  const filteredSpecializations=useMemo(()=>specializations.filter(s=>!selectedCurriculum||String(s.programme_id)===String(selectedCurriculum.programme_id)),[specializations,selectedCurriculum]);

  async function loadAll(preferredId=selectedId){
    const[g,gc,cu,sp,c]=await Promise.all([
      API.get("/api/academic/elective-groups"),
      API.get("/api/academic/elective-group-courses"),
      API.get("/api/academic/curriculums"),
      API.get("/api/academic/programme-specializations"),
      API.get("/api/academic/courses")
    ]);
    setGroups(g.data);
    setGroupCourses(gc.data);
    setCurriculums(cu.data);
    setSpecializations(sp.data);
    setCourses(c.data);
    const nextId=preferredId||g.data[0]?.elective_group_id||"";
    setSelectedId(nextId);
    const next=g.data.find(row=>String(row.elective_group_id)===String(nextId));
    if(next) fillGroup(next); else setGroupForm(groupEmpty);
    setCourseForm({...courseEmpty,electiveGroupId:nextId});
  }

  useEffect(()=>{loadAll().catch(()=>setError("Unable to load electives"))},[]);
  useEffect(()=>{if(selected){fillGroup(selected);setCourseForm(f=>({...f,electiveGroupId:selected.elective_group_id}))}},[selectedId]);

  function curriculumLabel(c){
    const programme=c.programme_code?`${c.programme_code} - ${c.programme_name}`:c.programme_name||"Programme";
    return `${programme} | ${c.regulation}${c.curriculum_name?` - ${c.curriculum_name}`:""}`;
  }
  function specializationLabel(s){return `${s.specialization_code?`${s.specialization_code} - `:""}${s.specialization_name}`;}
  function courseLabel(c){return `${c.course_code?`${c.course_code} - `:""}${c.course_name||c.course_title}`;}
  function groupLabel(g){return `${g.group_code?`${g.group_code} - `:""}${g.group_name||"Elective Group"}`;}
  function fillGroup(g){
    setGroupForm({
      curriculumId:g.curriculum_id||"",
      specializationId:g.specialization_id||"",
      groupCode:g.group_code||"",
      groupName:g.group_name||"",
      minimumCreditRequired:g.minimum_credit_required??"0",
      maximumCreditAllowed:g.maximum_credit_allowed??"",
      electiveType:g.elective_type||"ELECTIVE",
      active:g.active!==false&&g.is_active!==false
    });
  }
  function changeGroup(e){
    const{name,value,type,checked}=e.target;
    setGroupForm(current=>({...current,[name]:type==="checkbox"?checked:value,...(name==="curriculumId"?{specializationId:""}:{})}));
  }
  function changeCourse(e){const{name,value,type,checked}=e.target;setCourseForm({...courseForm,[name]:type==="checkbox"?checked:value});}
  function resetGroup(){setSelectedId("");setGroupForm(groupEmpty);setError("");setCourseForm(courseEmpty);setEditingCourse(null);}
  function resetCourse(){setCourseForm({...courseEmpty,electiveGroupId:selectedId});setEditingCourse(null);setCourseError("");}

  async function saveGroup(e){if(!can("CREATE")&&!can("EDIT")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setError("");
    if(!groupForm.curriculumId) return setError("Curriculum is required");
    if(!groupForm.groupCode.trim()) return setError("Group code is required");
    if(!groupForm.groupName.trim()) return setError("Group name is required");
    if(!groupForm.electiveType.trim()) return setError("Elective type is required");
    const minimumCreditRequired=Number(groupForm.minimumCreditRequired);
    const maximumCreditAllowed=groupForm.maximumCreditAllowed===""?null:Number(groupForm.maximumCreditAllowed);
    if(!Number.isInteger(minimumCreditRequired)||minimumCreditRequired<0) return setError("Minimum credit required must be zero or more");
    if(maximumCreditAllowed!==null&&(!Number.isInteger(maximumCreditAllowed)||maximumCreditAllowed<minimumCreditRequired)) return setError("Maximum credit allowed must be at least minimum credit");
    setLoading(true);
    try{
      const body={curriculumId:groupForm.curriculumId,specializationId:groupForm.specializationId||null,groupCode:groupForm.groupCode.trim(),groupName:groupForm.groupName.trim(),minimumCreditRequired,maximumCreditAllowed,electiveType:groupForm.electiveType.trim(),active:groupForm.active};
      let id=selectedId;
      if(selectedId) await API.put(`/api/academic/elective-groups/${selectedId}`,body);
      else id=(await API.post("/api/academic/elective-groups",body)).data.elective_group_id;
      await loadAll(id);
    }catch(err){setError(err.response?.data?.message||"Unable to save elective group")}
    finally{setLoading(false)}
  }
  async function removeGroup(){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!selectedId||!confirm("Delete this elective group?")) return;
    setError("");
    try{await API.delete(`/api/academic/elective-groups/${selectedId}`);resetGroup();await loadAll("")}
    catch(err){setError(err.response?.data?.message||"Unable to delete elective group")}
  }
  function editCourse(row){
    setEditingCourse(row.elective_group_course_id);
    setCourseForm({electiveGroupId:row.elective_group_id||selectedId,courseId:row.course_id||"",active:row.active!==false&&row.is_active!==false});
    setCourseError("");
  }
  async function saveCourse(e){if(!can("CREATE")&&!can("EDIT")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setCourseError("");
    if(!selectedId) return setCourseError("Save or select an elective group first");
    if(!courseForm.courseId) return setCourseError("Course is required");
    setCourseLoading(true);
    try{
      const body={electiveGroupId:selectedId,courseId:courseForm.courseId,active:courseForm.active};
      if(editingCourse) await API.put(`/api/academic/elective-group-courses/${editingCourse}`,body);
      else await API.post("/api/academic/elective-group-courses",body);
      resetCourse();
      await loadAll(selectedId);
    }catch(err){setCourseError(err.response?.data?.message||"Unable to save elective course")}
    finally{setCourseLoading(false)}
  }
  async function removeCourse(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this elective course?")) return;
    setCourseError("");
    try{await API.delete(`/api/academic/elective-group-courses/${id}`);await loadAll(selectedId)}
    catch(err){setCourseError(err.response?.data?.message||"Unable to delete elective course")}
  }

  return <PermissionGuard permission="ACADEMIC_VIEW"><section className="builder-page"><div className="builder-hero"><div><p className="eyebrow">Academic planner</p><h2>Elective Builder</h2><p>Create curriculum elective groups and attach available courses from one workspace.</p></div><div className="builder-stats"><div><span>Groups</span><strong>{groups.length}</strong></div><div><span>Selected Courses</span><strong>{selectedCourses.length}</strong></div><div><span>Credit Range</span><strong>{selected?`${selected.minimum_credit_required||0}-${selected.maximum_credit_allowed||"-"}`:"-"}</strong></div></div></div><div className="builder-layout"><aside className="structure-list card"><div className="admin-card-title"><div><h3>Elective Groups</h3><p>Select a group to manage its courses.</p></div><button type="button" onClick={resetGroup}>New</button></div>{groups.map(g=><button key={g.elective_group_id} type="button" className={String(selectedId)===String(g.elective_group_id)?"structure-item active":"structure-item"} onClick={()=>setSelectedId(g.elective_group_id)}><strong>{groupLabel(g)}</strong><span>{g.programme_code?`${g.programme_code} - `:""}{g.programme_name} {g.regulation?`| ${g.regulation}`:""}</span><small>{g.elective_type} | {g.active===false?"Inactive":"Active"} | {g.specialization_name||"All specializations"}</small></button>)}</aside><div className="builder-main"><form className="card builder-form" onSubmit={saveGroup}><div className="admin-card-title"><div><h3>{selectedId?"Elective Group Setup":"New Elective Group"}</h3><p>Define the curriculum, optional specialization, credit rules, and type.</p></div>{selectedId&&<button type="button" className="danger" disabled={!can("DELETE")} onClick={removeGroup}>Delete Group</button>}</div><div className="builder-fields"><div><label>Curriculum</label><select name="curriculumId" value={groupForm.curriculumId} onChange={changeGroup}><option value="">Select curriculum</option>{curriculums.map(c=><option key={c.curriculum_id} value={c.curriculum_id}>{curriculumLabel(c)}</option>)}</select></div><div><label>Specialization</label><select name="specializationId" value={groupForm.specializationId} onChange={changeGroup}><option value="">All specializations</option>{filteredSpecializations.map(s=><option key={s.specialization_id} value={s.specialization_id}>{specializationLabel(s)}</option>)}</select></div><div><label>Group Code</label><input name="groupCode" value={groupForm.groupCode} onChange={changeGroup}/></div><div><label>Group Name</label><input name="groupName" value={groupForm.groupName} onChange={changeGroup}/></div><div><label>Minimum Credit Required</label><input type="number" min="0" name="minimumCreditRequired" value={groupForm.minimumCreditRequired} onChange={changeGroup}/></div><div><label>Maximum Credit Allowed</label><input type="number" min="0" name="maximumCreditAllowed" value={groupForm.maximumCreditAllowed} onChange={changeGroup}/></div><div><label>Elective Type</label><input name="electiveType" value={groupForm.electiveType} onChange={changeGroup}/></div><label className="check"><input type="checkbox" name="active" checked={groupForm.active} onChange={changeGroup}/> Active</label></div><div className="actions"><button disabled={loading}>{selectedId?"Save Group":"Create Group"}</button>{selectedId&&<button type="button" className="secondary" onClick={resetGroup}>Clear</button>}</div>{error&&<p className="error">{error}</p>}</form><form className="card builder-form" onSubmit={saveCourse}><div className="admin-card-title"><div><h3>{editingCourse?"Edit Elective Course":"Add Elective Course"}</h3><p>Attach course options to the selected elective group.</p></div></div><div className="builder-fields"><div><label>Course</label><select name="courseId" value={courseForm.courseId} onChange={changeCourse} disabled={!selectedId}><option value="">Select course</option>{courses.map(c=><option key={c.course_id} value={c.course_id}>{courseLabel(c)}</option>)}</select></div><label className="check"><input type="checkbox" name="active" checked={courseForm.active} onChange={changeCourse} disabled={!selectedId}/> Active</label></div><div className="actions"><button disabled={!selectedId||courseLoading}>{editingCourse?"Update Course":"Add Course"}</button>{editingCourse&&<button type="button" className="secondary" onClick={resetCourse}>Cancel</button>}</div>{courseError&&<p className="error">{courseError}</p>}</form><div className="structure-board">{!selectedId&&<div className="card empty-state"><h3>Select an elective group</h3><p>Choose a group on the left or create a new one to start adding courses.</p></div>}{selectedId&&selectedCourses.length===0&&<div className="card empty-state"><h3>No courses in this group</h3><p>Add course options for students to choose from.</p></div>}{selectedId&&selectedCourses.length>0&&<section className="semester-board card"><div className="semester-head"><h3>{selected?groupLabel(selected):"Elective Courses"}</h3><span>{selectedCourses.length} courses</span></div><div className="line-list">{selectedCourses.map(row=><article className="structure-line" key={row.elective_group_course_id}><div><span className="line-type">Elective</span><h4>{courseLabel(row)}</h4><p>{row.active!==false&&row.is_active!==false?"Active":"Inactive"}</p></div><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>editCourse(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>removeCourse(row.elective_group_course_id)}>Delete</button></div></article>)}</div></section>}</div></div></div></section></PermissionGuard>;
}
