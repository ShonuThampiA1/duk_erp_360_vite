import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={programmeStructureId:"",semesterId:"",itemType:"COURSE",courseId:"",electiveGroupId:"",credits:"",displayOrder:"",isMandatory:true};

export default function ProgrammeStructureDetails(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[structures,setStructures]=useState([]);
  const[semesters,setSemesters]=useState([]);
  const[courses,setCourses]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/programme-structure-details").then(r=>setRows(r.data));
  useEffect(()=>{
    load().catch(()=>setError("Unable to load programme structure details"));
    API.get("/api/academic/programme-structures").then(r=>setStructures(r.data)).catch(()=>{});
    API.get("/api/academic/semesters").then(r=>setSemesters(r.data)).catch(()=>{});
    API.get("/api/academic/courses").then(r=>setCourses(r.data)).catch(()=>{});
  },[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.structure_detail_id);
    setForm({programmeStructureId:row.programme_structure_id||"",semesterId:row.semester_id||"",itemType:row.item_type||"COURSE",courseId:row.course_id||"",electiveGroupId:row.elective_group_id||"",credits:row.credits||"",displayOrder:row.display_order||"",isMandatory:row.is_mandatory!==false});
    setError("");
  }
  function structureLabel(s){
    return `${s.programme_code?`${s.programme_code} - `:""}${s.programme_name||"Programme"} v${s.curriculum_version}`;
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.programmeStructureId) return setError("Programme structure is required");
    if(!form.semesterId) return setError("Semester is required");
    if(!form.itemType.trim()) return setError("Item type is required");
    const credits=form.credits?Number(form.credits):null;
    const displayOrder=form.displayOrder?Number(form.displayOrder):null;
    const electiveGroupId=form.electiveGroupId?Number(form.electiveGroupId):null;
    if(credits!==null&&(Number.isNaN(credits)||credits<0)) return setError("Credits must be zero or more");
    if(displayOrder!==null&&(!Number.isInteger(displayOrder)||displayOrder<0)) return setError("Display order must be zero or more");
    if(electiveGroupId!==null&&(!Number.isInteger(electiveGroupId)||electiveGroupId<1)) return setError("Elective group ID must be positive");
    setLoading(true);setError("");
    try{
      const body={programmeStructureId:form.programmeStructureId,semesterId:form.semesterId,itemType:form.itemType.trim(),courseId:form.courseId||null,electiveGroupId,credits,displayOrder,isMandatory:form.isMandatory};
      if(editing) await API.put(`/api/academic/programme-structure-details/${editing}`,body);
      else await API.post("/api/academic/programme-structure-details",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save programme structure detail")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this programme structure detail?")) return;
    setError("");
    try{await API.delete(`/api/academic/programme-structure-details/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete programme structure detail")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Programme Structure Details</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Programme Structure</label><select name="programmeStructureId" value={form.programmeStructureId} onChange={change}><option value="">Select structure</option>{structures.map(s=><option key={s.programme_structure_id} value={s.programme_structure_id}>{structureLabel(s)}</option>)}</select></div><div><label>Semester</label><select name="semesterId" value={form.semesterId} onChange={change}><option value="">Select semester</option>{semesters.map(s=><option key={s.semester_id} value={s.semester_id}>{s.semester_no}{s.semester_name?` - ${s.semester_name}`:""}</option>)}</select></div><div><label>Item Type</label><select name="itemType" value={form.itemType} onChange={change}><option value="COURSE">Course</option><option value="ELECTIVE_GROUP">Elective Group</option></select></div><div><label>Course</label><select name="courseId" value={form.courseId} onChange={change}><option value="">Select course</option>{courses.map(c=><option key={c.course_id} value={c.course_id}>{c.course_code?`${c.course_code} - `:""}{c.course_name}</option>)}</select></div><div><label>Elective Group ID</label><input type="number" min="1" name="electiveGroupId" value={form.electiveGroupId} onChange={change}/></div><div><label>Credits</label><input type="number" min="0" step="0.5" name="credits" value={form.credits} onChange={change}/></div><div><label>Display Order</label><input type="number" min="0" name="displayOrder" value={form.displayOrder} onChange={change}/></div><label className="check"><input type="checkbox" name="isMandatory" checked={form.isMandatory} onChange={change}/> Mandatory</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Structure</th><th>Semester</th><th>Type</th><th>Course</th><th>Elective Group</th><th>Credits</th><th>Order</th><th>Mandatory</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.structure_detail_id}><td>{row.structure_detail_id}</td><td>{row.programme_code?`${row.programme_code} - `:""}{row.programme_name} v{row.curriculum_version}</td><td>{row.semester_no}{row.semester_name?` - ${row.semester_name}`:""}</td><td>{row.item_type}</td><td>{row.course_code?`${row.course_code} - `:""}{row.course_name}</td><td>{row.elective_group_id}</td><td>{row.credits}</td><td>{row.display_order}</td><td>{row.is_mandatory?"Yes":"No"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.structure_detail_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
