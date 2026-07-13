import React,{useEffect,useMemo,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const emptyForm={
  curriculumId:"",
  semesterId:"",
  specializationId:"",
  courseId:"",
  courseTypeId:"",
  structureTitle:"",
  isMandatory:true,
  credits:"",
  courseLevel:"",
  groupCode:"",
  displayOrder:"",
  active:true
};

export default function ProgrammeStructures(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[curriculums,setCurriculums]=useState([]);
  const[semesters,setSemesters]=useState([]);
  const[specializations,setSpecializations]=useState([]);
  const[courses,setCourses]=useState([]);
  const[courseTypes,setCourseTypes]=useState([]);
  const[form,setForm]=useState(emptyForm);
  const[editingId,setEditingId]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);

  const filteredSemesters=useMemo(()=>semesters.filter(s=>!form.curriculumId||String(s.curriculum_id)===String(form.curriculumId)),[semesters,form.curriculumId]);
  const selectedCurriculum=curriculums.find(c=>String(c.curriculum_id)===String(form.curriculumId));
  const filteredSpecializations=useMemo(()=>specializations.filter(s=>!selectedCurriculum||String(s.programme_id)===String(selectedCurriculum.programme_id)),[specializations,selectedCurriculum]);
  const totalCredits=rows.reduce((sum,row)=>sum+Number(row.credits||0),0);
  const activeCount=rows.filter(row=>row.active!==false).length;

  async function loadAll(){
    const[s,cu,sem,sp,c,ct]=await Promise.all([
      API.get("/api/academic/programme-structures"),
      API.get("/api/academic/curriculums"),
      API.get("/api/academic/programme-semesters"),
      API.get("/api/academic/programme-specializations"),
      API.get("/api/academic/courses"),
      API.get("/api/academic/course-types")
    ]);
    setRows(s.data);
    setCurriculums(cu.data);
    setSemesters(sem.data);
    setSpecializations(sp.data);
    setCourses(c.data);
    setCourseTypes(ct.data);
  }

  useEffect(()=>{loadAll().catch(()=>setError("Unable to load programme structures"))},[]);

  function change(e){
    const{name,value,type,checked}=e.target;
    setForm(current=>({
      ...current,
      [name]:type==="checkbox"?checked:value,
      ...(name==="curriculumId"?{semesterId:"",specializationId:""}:{})
    }));
  }

  function curriculumLabel(c){
    const programme=c.programme_code?`${c.programme_code} - ${c.programme_name}`:c.programme_name||"Programme";
    return `${programme} | ${c.regulation}${c.curriculum_name?` - ${c.curriculum_name}`:""}`;
  }
  function semesterLabel(s){return `${s.semester_no}${s.semester_name?` - ${s.semester_name}`:""}`;}
  function courseLabel(c){return `${c.course_code?`${c.course_code} - `:""}${c.course_name||c.course_title}`;}
  function specializationLabel(s){return `${s.specialization_code?`${s.specialization_code} - `:""}${s.specialization_name}`;}
  function reset(){setForm(emptyForm);setEditingId(null);setError("");}

  function edit(row){
    setEditingId(row.structure_id||row.programme_structure_id);
    setForm({
      curriculumId:row.curriculum_id||"",
      semesterId:row.semester_id||"",
      specializationId:row.specialization_id||"",
      courseId:row.course_id||"",
      courseTypeId:row.course_type_id||"",
      structureTitle:row.structure_title||"",
      isMandatory:row.is_mandatory!==false,
      credits:row.credits||"",
      courseLevel:row.course_level||"",
      groupCode:row.group_code||"",
      displayOrder:row.display_order||"",
      active:row.active!==false
    });
    setError("");
  }

  async function save(e){if(editingId?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setError("");
    if(!form.curriculumId) return setError("Curriculum is required");
    if(!form.semesterId) return setError("Programme semester is required");
    if(!form.courseTypeId) return setError("Course type is required");
    const credits=Number(form.credits);
    if(Number.isNaN(credits)||credits<0) return setError("Credits must be zero or more");
    const courseLevel=form.courseLevel===""?null:Number(form.courseLevel);
    const displayOrder=form.displayOrder===""?null:Number(form.displayOrder);
    if(courseLevel!==null&&(!Number.isInteger(courseLevel)||courseLevel<0)) return setError("Course level must be zero or more");
    if(displayOrder!==null&&(!Number.isInteger(displayOrder)||displayOrder<0)) return setError("Display order must be zero or more");
    setLoading(true);
    try{
      const body={
        curriculumId:form.curriculumId,
        semesterId:form.semesterId,
        specializationId:form.specializationId||null,
        courseId:form.courseId||null,
        courseTypeId:form.courseTypeId,
        structureTitle:form.structureTitle.trim()||null,
        isMandatory:form.isMandatory,
        credits,
        courseLevel,
        groupCode:form.groupCode.trim()||null,
        displayOrder,
        active:form.active
      };
      if(editingId) await API.put(`/api/academic/programme-structures/${editingId}`,body);
      else await API.post("/api/academic/programme-structures",body);
      reset();
      await loadAll();
    }catch(err){setError(err.response?.data?.message||"Unable to save programme structure")}
    finally{setLoading(false)}
  }

  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this programme structure row?")) return;
    setError("");
    try{
      await API.delete(`/api/academic/programme-structures/${id}`);
      if(String(editingId)===String(id)) reset();
      await loadAll();
    }catch(err){setError(err.response?.data?.message||"Unable to delete programme structure")}
  }

  return <PermissionGuard permission="ACADEMIC_VIEW"><section className="builder-page programme-structure-page"><div className="builder-hero"><div><p className="eyebrow">Academic planner</p><h2>Programme Structure</h2><p>Map curriculum semesters to course requirements, course types, credits, and optional specialization groups.</p></div><div className="builder-stats"><div><span>Rows</span><strong>{rows.length}</strong></div><div><span>Active</span><strong>{activeCount}</strong></div><div><span>Credits</span><strong>{totalCredits.toFixed(1)}</strong></div></div></div><div className="programme-structure-workspace"><form className="card builder-form" onSubmit={save}><div className="admin-card-title"><div><h3>{editingId?"Edit Structure Row":"New Structure Row"}</h3><p>Define one curriculum structure requirement.</p></div>{editingId&&<button type="button" className="secondary" onClick={reset}>Clear</button>}</div><div className="builder-fields"><div><label>Curriculum</label><select name="curriculumId" value={form.curriculumId} onChange={change}><option value="">Select curriculum</option>{curriculums.map(c=><option key={c.curriculum_id} value={c.curriculum_id}>{curriculumLabel(c)}</option>)}</select></div><div><label>Programme Semester</label><select name="semesterId" value={form.semesterId} onChange={change}><option value="">Select semester</option>{filteredSemesters.map(s=><option key={s.semester_id} value={s.semester_id}>{semesterLabel(s)}</option>)}</select></div><div><label>Specialization</label><select name="specializationId" value={form.specializationId} onChange={change}><option value="">No specialization</option>{filteredSpecializations.map(s=><option key={s.specialization_id} value={s.specialization_id}>{specializationLabel(s)}</option>)}</select></div><div><label>Course Type</label><select name="courseTypeId" value={form.courseTypeId} onChange={change}><option value="">Select type</option>{courseTypes.map(t=><option key={t.course_type_id} value={t.course_type_id}>{t.course_type_code} - {t.course_type_name}</option>)}</select></div><div><label>Course</label><select name="courseId" value={form.courseId} onChange={change}><option value="">No fixed course</option>{courses.map(c=><option key={c.course_id} value={c.course_id}>{courseLabel(c)}</option>)}</select></div><div><label>Structure Title</label><input name="structureTitle" value={form.structureTitle} onChange={change}/></div><div><label>Credits</label><input type="number" min="0" step="0.5" name="credits" value={form.credits} onChange={change}/></div><div><label>Course Level</label><input type="number" min="0" name="courseLevel" value={form.courseLevel} onChange={change}/></div><div><label>Group Code</label><input name="groupCode" value={form.groupCode} onChange={change}/></div><div><label>Display Order</label><input type="number" min="0" name="displayOrder" value={form.displayOrder} onChange={change}/></div><label className="check"><input type="checkbox" name="isMandatory" checked={form.isMandatory} onChange={change}/> Mandatory</label><label className="check"><input type="checkbox" name="active" checked={form.active} onChange={change}/> Active</label></div><div className="actions"><button disabled={loading}>{editingId?"Save Structure":"Create Structure"}</button>{editingId&&<button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(editingId)}>Delete</button>}</div>{error&&<p className="error">{error}</p>}</form><section className="card admin-table-card"><div className="admin-card-title"><div><h3>Structure Rows</h3><p>One row represents one programme structure requirement.</p></div></div><div className="table-wrap"><table className="admin-table programme-structure-table"><thead><tr><th>Curriculum</th><th>Semester</th><th>Course Type</th><th>Course / Title</th><th>Credits</th><th>Group</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=>{const id=row.structure_id||row.programme_structure_id;return <tr key={id}><td>{row.programme_code?`${row.programme_code} - `:""}{row.regulation||row.curriculum_name}</td><td>{row.semester_no?`Sem ${row.semester_no}`:""}{row.semester_name?` - ${row.semester_name}`:""}</td><td>{row.course_type_code?`${row.course_type_code} - `:""}{row.course_type_name}</td><td>{row.course_code?`${row.course_code} - `:""}{row.course_name||row.structure_title||"Open requirement"}</td><td>{row.credits}</td><td>{row.group_code||"-"}</td><td>{row.active===false?"Inactive":"Active"} / {row.is_mandatory===false?"Optional":"Mandatory"}</td><td><div className="actions table-actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(id)}>Delete</button></div></td></tr>})}{rows.length===0&&<tr><td colSpan="8">No programme structure rows found.</td></tr>}</tbody></table></div></section></div></section></PermissionGuard>;
}
