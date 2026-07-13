import React,{useEffect,useMemo,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const empty={curriculumId:"",semesterId:"",batchId:"",termName:"",startDate:"",endDate:"",active:true};
const fmt=d=>d?String(d).slice(0,10):"";

function curriculumLabel(c){
  const programme=c.programme_code?`${c.programme_code} - ${c.programme_name}`:c.programme_name||"Programme";
  return `${programme} | ${c.regulation} | ${c.effective_from_year}`;
}
function semesterLabel(s){return `${s.semester_no}${s.semester_name?` - ${s.semester_name}`:""}`;}
function batchLabel(b){return `${b.batch_year?`${b.batch_year} - `:""}${b.batch_name}${b.academic_year?` | ${b.academic_year}`:""}`;}

export default function AcademicTerms(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[curriculums,setCurriculums]=useState([]);
  const[semesters,setSemesters]=useState([]);
  const[batches,setBatches]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const filteredSemesters=useMemo(()=>semesters.filter(s=>!form.curriculumId||String(s.curriculum_id)===String(form.curriculumId)),[semesters,form.curriculumId]);
  const load=()=>API.get("/api/academic/academic-terms").then(r=>setRows(r.data));

  useEffect(()=>{
    load().catch(()=>setError("Unable to load academic terms"));
    API.get("/api/academic/curriculums").then(r=>setCurriculums(r.data)).catch(()=>{});
    API.get("/api/academic/programme-semesters").then(r=>setSemesters(r.data)).catch(()=>{});
    API.get("/api/academic/batches").then(r=>setBatches(r.data)).catch(()=>{});
  },[]);

  function change(e){
    const{name,value,type,checked}=e.target;
    setForm(current=>({...current,[name]:type==="checkbox"?checked:value,...(name==="curriculumId"?{semesterId:""}:{})}));
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.term_id);
    setForm({curriculumId:row.curriculum_id||"",semesterId:row.semester_id||"",batchId:row.batch_id||"",termName:row.term_name||"",startDate:fmt(row.start_date),endDate:fmt(row.end_date),active:row.active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setError("");
    if(!form.curriculumId) return setError("Curriculum is required");
    if(!form.semesterId) return setError("Programme semester is required");
    if(!form.batchId) return setError("Batch is required");
    if(!form.startDate) return setError("Start date is required");
    if(!form.endDate) return setError("End date is required");
    if(form.startDate>form.endDate) return setError("End date must be after start date");
    setLoading(true);
    try{
      const body={curriculumId:form.curriculumId,semesterId:form.semesterId,batchId:form.batchId,termName:form.termName.trim()||null,startDate:form.startDate,endDate:form.endDate,active:form.active};
      if(editing) await API.put(`/api/academic/academic-terms/${editing}`,body);
      else await API.post("/api/academic/academic-terms",body);
      reset();
      await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save academic term")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this academic term?")) return;
    setError("");
    try{await API.delete(`/api/academic/academic-terms/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete academic term")}
  }

  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Academic Terms</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Curriculum</label><select name="curriculumId" value={form.curriculumId} onChange={change}><option value="">Select curriculum</option>{curriculums.map(c=><option key={c.curriculum_id} value={c.curriculum_id}>{curriculumLabel(c)}</option>)}</select></div><div><label>Programme Semester</label><select name="semesterId" value={form.semesterId} onChange={change}><option value="">Select semester</option>{filteredSemesters.map(s=><option key={s.semester_id} value={s.semester_id}>{semesterLabel(s)}</option>)}</select></div><div><label>Batch</label><select name="batchId" value={form.batchId} onChange={change}><option value="">Select batch</option>{batches.map(b=><option key={b.batch_id} value={b.batch_id}>{batchLabel(b)}</option>)}</select></div><div><label>Term Name</label><input name="termName" value={form.termName} onChange={change}/></div><div><label>Start Date</label><input type="date" name="startDate" value={form.startDate} onChange={change}/></div><div><label>End Date</label><input type="date" name="endDate" value={form.endDate} onChange={change}/></div><label className="check"><input type="checkbox" name="active" checked={form.active} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Term</th><th>Curriculum</th><th>Semester</th><th>Batch</th><th>Dates</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.term_id}><td>{row.term_id}</td><td>{row.term_name||"-"}</td><td>{row.programme_code?`${row.programme_code} - `:""}{row.programme_name} | {row.regulation}</td><td>{row.semester_no?`Sem ${row.semester_no}`:""}{row.semester_name?` - ${row.semester_name}`:""}</td><td>{row.batch_year?`${row.batch_year} - `:""}{row.batch_name}</td><td>{fmt(row.start_date)} - {fmt(row.end_date)}</td><td>{row.active===false?"Inactive":"Active"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.term_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>;
}
