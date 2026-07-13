import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={schoolName:"",schoolCode:"",isActive:true};

export default function Schools(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/schools").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load schools"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(s){
    setEditing(s.school_id);
    setForm({schoolName:s.school_name||"",schoolCode:s.school_code||"",isActive:s.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.schoolName.trim()) return setError("School name is required");
    setLoading(true);setError("");
    try{
      const body={...form,schoolName:form.schoolName.trim(),schoolCode:form.schoolCode.trim()};
      if(editing) await API.put(`/api/academic/schools/${editing}`,body);
      else await API.post("/api/academic/schools",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save school")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this school?")) return;
    setError("");
    try{await API.delete(`/api/academic/schools/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete school")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Schools</h3><form className="card form-grid" onSubmit={save}><div><label>Name</label><input name="schoolName" value={form.schoolName} onChange={change}/></div><div><label>Code</label><input name="schoolCode" value={form.schoolCode} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(s=><tr key={s.school_id}><td>{s.school_id}</td><td>{s.school_code}</td><td>{s.school_name}</td><td>{s.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(s)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(s.school_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
