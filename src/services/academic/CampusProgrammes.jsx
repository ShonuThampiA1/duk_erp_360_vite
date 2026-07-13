import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={campusId:"",programmeId:"",intakeCapacity:"",isActive:true};

export default function CampusProgrammes(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[campuses,setCampuses]=useState([]);
  const[programmes,setProgrammes]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/campus-programmes").then(r=>setRows(r.data));
  useEffect(()=>{
    load().catch(()=>setError("Unable to load campus programmes"));
    API.get("/api/academic/campuses").then(r=>setCampuses(r.data)).catch(()=>{});
    API.get("/api/academic/programmes").then(r=>setProgrammes(r.data)).catch(()=>{});
  },[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.campus_programme_id);
    setForm({campusId:row.campus_id||"",programmeId:row.programme_id||"",intakeCapacity:row.intake_capacity||"",isActive:row.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.campusId) return setError("Campus is required");
    if(!form.programmeId) return setError("Programme is required");
    const intakeCapacity=form.intakeCapacity?Number(form.intakeCapacity):null;
    if(intakeCapacity!==null&&(!Number.isInteger(intakeCapacity)||intakeCapacity<0)) return setError("Intake capacity must be zero or more");
    setLoading(true);setError("");
    try{
      const body={campusId:form.campusId,programmeId:form.programmeId,intakeCapacity,isActive:form.isActive};
      if(editing) await API.put(`/api/academic/campus-programmes/${editing}`,body);
      else await API.post("/api/academic/campus-programmes",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save campus programme")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this campus programme mapping?")) return;
    setError("");
    try{await API.delete(`/api/academic/campus-programmes/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete campus programme")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Campus Programmes</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Campus</label><select name="campusId" value={form.campusId} onChange={change}><option value="">Select campus</option>{campuses.map(c=><option key={c.campus_id} value={c.campus_id}>{c.campus_code?`${c.campus_code} - `:""}{c.campus_name}</option>)}</select></div><div><label>Programme</label><select name="programmeId" value={form.programmeId} onChange={change}><option value="">Select programme</option>{programmes.map(p=><option key={p.programme_id} value={p.programme_id}>{p.programme_code?`${p.programme_code} - `:""}{p.programme_name}</option>)}</select></div><div><label>Intake Capacity</label><input type="number" min="0" name="intakeCapacity" value={form.intakeCapacity} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Campus</th><th>Programme</th><th>Intake Capacity</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.campus_programme_id}><td>{row.campus_programme_id}</td><td>{row.campus_code?`${row.campus_code} - `:""}{row.campus_name}</td><td>{row.programme_code?`${row.programme_code} - `:""}{row.programme_name}</td><td>{row.intake_capacity}</td><td>{row.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.campus_programme_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
