import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={campusId:"",departmentId:""};

export default function CampusDepartments(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[campuses,setCampuses]=useState([]);
  const[departments,setDepartments]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/campus-departments").then(r=>setRows(r.data));
  useEffect(()=>{
    load().catch(()=>setError("Unable to load campus departments"));
    API.get("/api/academic/campuses").then(r=>setCampuses(r.data)).catch(()=>{});
    API.get("/api/academic/departments").then(r=>setDepartments(r.data)).catch(()=>{});
  },[]);
  function change(e){setForm({...form,[e.target.name]:e.target.value});}
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.campus_department_id);
    setForm({campusId:row.campus_id||"",departmentId:row.department_id||""});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.campusId) return setError("Campus is required");
    if(!form.departmentId) return setError("Department is required");
    setLoading(true);setError("");
    try{
      const body={campusId:form.campusId,departmentId:form.departmentId};
      if(editing) await API.put(`/api/academic/campus-departments/${editing}`,body);
      else await API.post("/api/academic/campus-departments",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save campus department")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this campus department mapping?")) return;
    setError("");
    try{await API.delete(`/api/academic/campus-departments/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete campus department")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Campus Departments</h3><form className="card form-grid" onSubmit={save}><div><label>Campus</label><select name="campusId" value={form.campusId} onChange={change}><option value="">Select campus</option>{campuses.map(c=><option key={c.campus_id} value={c.campus_id}>{c.campus_code?`${c.campus_code} - `:""}{c.campus_name}</option>)}</select></div><div><label>Department</label><select name="departmentId" value={form.departmentId} onChange={change}><option value="">Select department</option>{departments.map(d=><option key={d.department_id} value={d.department_id}>{d.department_code?`${d.department_code} - `:""}{d.department_name}</option>)}</select></div><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Campus</th><th>Department</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.campus_department_id}><td>{row.campus_department_id}</td><td>{row.campus_code?`${row.campus_code} - `:""}{row.campus_name}</td><td>{row.department_code?`${row.department_code} - `:""}{row.department_name}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.campus_department_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
