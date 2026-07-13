import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={organisationCode:"",organisationName:"",organisationType:"",contactPerson:"",email:"",phone:"",address:"",isActive:true};

export default function Organisations(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/organisations").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load organisations"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.organisation_id);
    setForm({
      organisationCode:row.organisation_code||"",
      organisationName:row.organisation_name||"",
      organisationType:row.organisation_type||"",
      contactPerson:row.contact_person||"",
      email:row.email||"",
      phone:row.phone||"",
      address:row.address||"",
      isActive:row.is_active!==false
    });
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.organisationCode.trim()) return setError("Organisation code is required");
    if(!form.organisationName.trim()) return setError("Organisation name is required");
    setLoading(true);setError("");
    try{
      const body={
        organisationCode:form.organisationCode.trim(),
        organisationName:form.organisationName.trim(),
        organisationType:form.organisationType.trim(),
        contactPerson:form.contactPerson.trim(),
        email:form.email.trim(),
        phone:form.phone.trim(),
        address:form.address.trim(),
        isActive:form.isActive
      };
      if(editing) await API.put(`/api/academic/organisations/${editing}`,body);
      else await API.post("/api/academic/organisations",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save organisation")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this organisation?")) return;
    setError("");
    try{await API.delete(`/api/academic/organisations/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete organisation")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Organisations</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Code</label><input name="organisationCode" value={form.organisationCode} onChange={change}/></div><div><label>Name</label><input name="organisationName" value={form.organisationName} onChange={change}/></div><div><label>Type</label><input name="organisationType" value={form.organisationType} onChange={change}/></div><div><label>Contact Person</label><input name="contactPerson" value={form.contactPerson} onChange={change}/></div><div><label>Email</label><input type="email" name="email" value={form.email} onChange={change}/></div><div><label>Phone</label><input name="phone" value={form.phone} onChange={change}/></div><div className="wide"><label>Address</label><input name="address" value={form.address} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Type</th><th>Contact</th><th>Email</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.organisation_id}><td>{row.organisation_id}</td><td>{row.organisation_code}</td><td>{row.organisation_name}</td><td>{row.organisation_type}</td><td>{row.contact_person}</td><td>{row.email}</td><td>{row.phone}</td><td>{row.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.organisation_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
