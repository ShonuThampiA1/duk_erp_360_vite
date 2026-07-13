import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={degreeCode:"",degreeName:"",active:true};

export default function DegreeMaster(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/degree-master").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load degree master"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(d){
    setEditing(d.degree_id);
    setForm({degreeCode:d.degree_code||"",degreeName:d.degree_name||"",active:d.active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.degreeCode.trim()) return setError("Degree code is required");
    if(!form.degreeName.trim()) return setError("Degree name is required");
    setLoading(true);setError("");
    try{
      const body={degreeCode:form.degreeCode.trim(),degreeName:form.degreeName.trim(),active:form.active};
      if(editing) await API.put(`/api/academic/degree-master/${editing}`,body);
      else await API.post("/api/academic/degree-master",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save degree")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this degree?")) return;
    setError("");
    try{await API.delete(`/api/academic/degree-master/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete degree")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/programmes">Programmes</Link><Link to="/academic/degree-master">Degree Master</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/course-types">Course Types</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Degree Master</h3><form className="card form-grid" onSubmit={save}><div><label>Code</label><input name="degreeCode" value={form.degreeCode} onChange={change}/></div><div><label>Name</label><input name="degreeName" value={form.degreeName} onChange={change}/></div><label className="check"><input type="checkbox" name="active" checked={form.active} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(d=><tr key={d.degree_id}><td>{d.degree_id}</td><td>{d.degree_code}</td><td>{d.degree_name}</td><td>{d.active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(d)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(d.degree_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
