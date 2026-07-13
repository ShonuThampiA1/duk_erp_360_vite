import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={programmeId:"",regulation:"",curriculumName:"",effectiveFromYear:"",effectiveToYear:"",versionNo:"1",active:true};

export default function Curriculums(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[programmes,setProgrammes]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/curriculums").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load curriculums"));API.get("/api/academic/programmes").then(r=>setProgrammes(r.data)).catch(()=>{})},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.curriculum_id);
    setForm({programmeId:row.programme_id||"",regulation:row.regulation||"",curriculumName:row.curriculum_name||"",effectiveFromYear:row.effective_from_year||"",effectiveToYear:row.effective_to_year||"",versionNo:row.version_no||"1",active:row.active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.programmeId) return setError("Programme is required");
    if(!form.regulation.trim()) return setError("Regulation is required");
    const effectiveFromYear=Number(form.effectiveFromYear);
    const effectiveToYear=form.effectiveToYear?Number(form.effectiveToYear):null;
    const versionNo=form.versionNo?Number(form.versionNo):1;
    if(!Number.isInteger(effectiveFromYear)||effectiveFromYear<1900) return setError("Effective from year must be valid");
    if(effectiveToYear!==null&&(!Number.isInteger(effectiveToYear)||effectiveToYear<effectiveFromYear)) return setError("Effective to year must be empty or after effective from year");
    if(!Number.isInteger(versionNo)||versionNo<1) return setError("Version number must be a positive integer");
    setLoading(true);setError("");
    try{
      const body={programmeId:form.programmeId,regulation:form.regulation.trim(),curriculumName:form.curriculumName.trim()||null,effectiveFromYear,effectiveToYear,versionNo,active:form.active};
      if(editing) await API.put(`/api/academic/curriculums/${editing}`,body);
      else await API.post("/api/academic/curriculums",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save curriculum")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this curriculum?")) return;
    setError("");
    try{await API.delete(`/api/academic/curriculums/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete curriculum")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Curriculums</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Programme</label><select name="programmeId" value={form.programmeId} onChange={change}><option value="">Select programme</option>{programmes.map(p=><option key={p.programme_id} value={p.programme_id}>{p.programme_code?`${p.programme_code} - `:""}{p.programme_name}</option>)}</select></div><div><label>Regulation</label><input name="regulation" value={form.regulation} onChange={change}/></div><div><label>Curriculum Name</label><input name="curriculumName" value={form.curriculumName} onChange={change}/></div><div><label>From Year</label><input type="number" min="1900" name="effectiveFromYear" value={form.effectiveFromYear} onChange={change}/></div><div><label>To Year</label><input type="number" min="1900" name="effectiveToYear" value={form.effectiveToYear} onChange={change}/></div><div><label>Version No</label><input type="number" min="1" name="versionNo" value={form.versionNo} onChange={change}/></div><label className="check"><input type="checkbox" name="active" checked={form.active} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Programme</th><th>Regulation</th><th>Name</th><th>Effective Years</th><th>Version</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.curriculum_id}><td>{row.curriculum_id}</td><td>{row.programme_code?`${row.programme_code} - `:""}{row.programme_name}</td><td>{row.regulation}</td><td>{row.curriculum_name}</td><td>{row.effective_from_year}{row.effective_to_year?` - ${row.effective_to_year}`:""}</td><td>{row.version_no}</td><td>{row.active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.curriculum_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
