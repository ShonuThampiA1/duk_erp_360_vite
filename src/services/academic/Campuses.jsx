import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={campusCode:"",campusName:"",address:"",district:"",state:"",isActive:true};

export default function Campuses(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/campuses").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load campuses"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(c){
    setEditing(c.campus_id);
    setForm({campusCode:c.campus_code||"",campusName:c.campus_name||"",address:c.address||"",district:c.district||"",state:c.state||"",isActive:c.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.campusCode.trim()) return setError("Campus code is required");
    if(!form.campusName.trim()) return setError("Campus name is required");
    setLoading(true);setError("");
    try{
      const body={...form,campusCode:form.campusCode.trim(),campusName:form.campusName.trim(),address:form.address.trim(),district:form.district.trim(),state:form.state.trim()};
      if(editing) await API.put(`/api/academic/campuses/${editing}`,body);
      else await API.post("/api/academic/campuses",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save campus")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this campus?")) return;
    setError("");
    try{await API.delete(`/api/academic/campuses/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete campus")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Campuses</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Code</label><input name="campusCode" value={form.campusCode} onChange={change}/></div><div><label>Name</label><input name="campusName" value={form.campusName} onChange={change}/></div><div><label>District</label><input name="district" value={form.district} onChange={change}/></div><div><label>State</label><input name="state" value={form.state} onChange={change}/></div><div className="wide"><label>Address</label><input name="address" value={form.address} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>District</th><th>State</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(c=><tr key={c.campus_id}><td>{c.campus_id}</td><td>{c.campus_code}</td><td>{c.campus_name}</td><td>{c.district}</td><td>{c.state}</td><td>{c.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(c)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(c.campus_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
