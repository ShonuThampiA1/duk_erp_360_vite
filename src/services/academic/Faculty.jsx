import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={facultyCode:"",facultyName:"",email:"",mobile:"",active:true};

export default function Faculty(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/faculty").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load faculty"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.faculty_id);
    setForm({facultyCode:row.faculty_code||"",facultyName:row.faculty_name||"",email:row.email||"",mobile:row.mobile||"",active:row.active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.facultyName.trim())return setError("Faculty name is required");
    setLoading(true);setError("");
    try{
      const body={facultyCode:form.facultyCode.trim()||null,facultyName:form.facultyName.trim(),email:form.email.trim()||null,mobile:form.mobile.trim()||null,active:form.active};
      if(editing)await API.put(`/api/academic/faculty/${editing}`,body);
      else await API.post("/api/academic/faculty",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save faculty")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this faculty member?"))return;
    setError("");
    try{await API.delete(`/api/academic/faculty/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete faculty")}
  }
  return <PermissionGuard permission="COURSE_FACULTY_MANAGE"><h2>Academic</h2><h3>Faculty</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Faculty Code</label><input name="facultyCode" value={form.facultyCode} onChange={change}/></div><div><label>Name</label><input name="facultyName" value={form.facultyName} onChange={change}/></div><div><label>Email</label><input type="email" name="email" value={form.email} onChange={change}/></div><div><label>Mobile</label><input name="mobile" value={form.mobile} onChange={change}/></div><label className="check"><input type="checkbox" name="active" checked={form.active} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Email</th><th>Mobile</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.faculty_id}><td>{row.faculty_id}</td><td>{row.faculty_code}</td><td>{row.faculty_name}</td><td>{row.email}</td><td>{row.mobile}</td><td>{row.active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.faculty_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>;
}
