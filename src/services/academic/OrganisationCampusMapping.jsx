import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={organisationId:"",campusId:"",isActive:true};

export default function OrganisationCampusMapping(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[organisations,setOrganisations]=useState([]);
  const[campuses,setCampuses]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/organisation-campuses").then(r=>setRows(r.data));
  useEffect(()=>{
    load().catch(()=>setError("Unable to load organisation campus mappings"));
    API.get("/api/academic/organisations").then(r=>setOrganisations(r.data)).catch(()=>{});
    API.get("/api/academic/campuses").then(r=>setCampuses(r.data)).catch(()=>{});
  },[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.campus_id);
    setForm({organisationId:row.organisation_id||"",campusId:row.campus_id||"",isActive:row.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.organisationId) return setError("Organisation is required");
    if(!form.campusId) return setError("Campus is required");
    setLoading(true);setError("");
    try{
      const body={organisationId:form.organisationId,campusId:form.campusId,isActive:form.isActive};
      if(editing) await API.put(`/api/academic/organisation-campuses/${editing}`,body);
      else await API.post("/api/academic/organisation-campuses",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save organisation campus mapping")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this organisation campus mapping?")) return;
    setError("");
    try{await API.delete(`/api/academic/organisation-campuses/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete organisation campus mapping")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Organisation Campus Mapping</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Organisation</label><select name="organisationId" value={form.organisationId} onChange={change}><option value="">Select organisation</option>{organisations.map(o=><option key={o.organisation_id} value={o.organisation_id}>{o.organisation_code?`${o.organisation_code} - `:""}{o.organisation_name}</option>)}</select></div><div><label>Campus</label><select name="campusId" value={form.campusId} onChange={change}><option value="">Select campus</option>{campuses.map(c=><option key={c.campus_id} value={c.campus_id}>{c.campus_code?`${c.campus_code} - `:""}{c.campus_name}</option>)}</select></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>Campus ID</th><th>Organisation</th><th>Campus</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.campus_id}><td>{row.campus_id}</td><td>{row.organisation_code?`${row.organisation_code} - `:""}{row.organisation_name}</td><td>{row.campus_code?`${row.campus_code} - `:""}{row.campus_name}</td><td>{row.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.campus_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
