import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={schoolId:"",departmentName:"",departmentCode:"",isActive:true};

export default function Departments(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[schools,setSchools]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/departments").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load departments"));API.get("/api/academic/schools").then(r=>setSchools(r.data)).catch(()=>{})},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(d){
    setEditing(d.department_id);
    setForm({schoolId:d.school_id||"",departmentName:d.department_name||"",departmentCode:d.department_code||"",isActive:d.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.departmentName.trim()) return setError("Department name is required");
    setLoading(true);setError("");
    try{
      const body={...form,departmentName:form.departmentName.trim(),departmentCode:form.departmentCode.trim(),schoolId:form.schoolId||null};
      if(editing) await API.put(`/api/academic/departments/${editing}`,body);
      else await API.post("/api/academic/departments",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save department")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this department?")) return;
    setError("");
    try{await API.delete(`/api/academic/departments/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete department")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Departments</h3><form className="card form-grid" onSubmit={save}><div><label>School</label><select name="schoolId" value={form.schoolId} onChange={change}><option value="">Select school</option>{schools.map(s=><option key={s.school_id} value={s.school_id}>{s.school_code?`${s.school_code} - `:""}{s.school_name}</option>)}</select></div><div><label>Name</label><input name="departmentName" value={form.departmentName} onChange={change}/></div><div><label>Code</label><input name="departmentCode" value={form.departmentCode} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>School</th><th>Code</th><th>Name</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(d=><tr key={d.department_id}><td>{d.department_id}</td><td>{d.school_code?`${d.school_code} - `:""}{d.school_name}</td><td>{d.department_code}</td><td>{d.department_name}</td><td>{d.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(d)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(d.department_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
