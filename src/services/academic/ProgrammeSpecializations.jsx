import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={programmeId:"",specializationName:"",specializationCode:"",isActive:true};

export default function ProgrammeSpecializations(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[programmes,setProgrammes]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/programme-specializations").then(r=>setRows(r.data));
  useEffect(()=>{
    load().catch(()=>setError("Unable to load programme specializations"));
    API.get("/api/academic/programmes").then(r=>setProgrammes(r.data)).catch(()=>{});
  },[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.specialization_id);
    setForm({programmeId:row.programme_id||"",specializationName:row.specialization_name||"",specializationCode:row.specialization_code||"",isActive:row.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.programmeId) return setError("Programme is required");
    if(!form.specializationName.trim()) return setError("Specialization name is required");
    setLoading(true);setError("");
    try{
      const body={programmeId:form.programmeId,specializationName:form.specializationName.trim(),specializationCode:form.specializationCode.trim(),isActive:form.isActive};
      if(editing) await API.put(`/api/academic/programme-specializations/${editing}`,body);
      else await API.post("/api/academic/programme-specializations",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save programme specialization")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this programme specialization?")) return;
    setError("");
    try{await API.delete(`/api/academic/programme-specializations/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete programme specialization")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Programme Specializations</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Programme</label><select name="programmeId" value={form.programmeId} onChange={change}><option value="">Select programme</option>{programmes.map(p=><option key={p.programme_id} value={p.programme_id}>{p.programme_code?`${p.programme_code} - `:""}{p.programme_name}</option>)}</select></div><div><label>Name</label><input name="specializationName" value={form.specializationName} onChange={change}/></div><div><label>Code</label><input name="specializationCode" value={form.specializationCode} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Programme</th><th>Code</th><th>Name</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.specialization_id}><td>{row.specialization_id}</td><td>{row.programme_code?`${row.programme_code} - `:""}{row.programme_name}</td><td>{row.specialization_code}</td><td>{row.specialization_name}</td><td>{row.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.specialization_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
