import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={categoryCode:"",categoryName:"",minDurationSem:"",maxDurationSem:"",isActive:true};

export default function ProgrammeCategories(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/programme-categories").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load programme categories"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(c){
    setEditing(c.programme_category_id);
    setForm({categoryCode:c.category_code||"",categoryName:c.category_name||"",minDurationSem:c.min_duration_sem||"",maxDurationSem:c.max_duration_sem||"",isActive:c.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.categoryCode.trim()) return setError("Category code is required");
    if(!form.categoryName.trim()) return setError("Category name is required");
    const min=form.minDurationSem?Number(form.minDurationSem):null;
    const max=form.maxDurationSem?Number(form.maxDurationSem):null;
    if(min!==null&&(!Number.isInteger(min)||min<1)) return setError("Minimum duration must be a positive semester count");
    if(max!==null&&(!Number.isInteger(max)||max<1)) return setError("Maximum duration must be a positive semester count");
    if(min!==null&&max!==null&&min>max) return setError("Minimum duration cannot exceed maximum duration");
    setLoading(true);setError("");
    try{
      const body={categoryCode:form.categoryCode.trim(),categoryName:form.categoryName.trim(),minDurationSem:min,maxDurationSem:max,isActive:form.isActive};
      if(editing) await API.put(`/api/academic/programme-categories/${editing}`,body);
      else await API.post("/api/academic/programme-categories",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save programme category")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this programme category?")) return;
    setError("");
    try{await API.delete(`/api/academic/programme-categories/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete programme category")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Programme Categories</h3><form className="card form-grid" onSubmit={save}><div><label>Code</label><input name="categoryCode" value={form.categoryCode} onChange={change}/></div><div><label>Name</label><input name="categoryName" value={form.categoryName} onChange={change}/></div><div><label>Min Sem</label><input type="number" min="1" name="minDurationSem" value={form.minDurationSem} onChange={change}/></div><div><label>Max Sem</label><input type="number" min="1" name="maxDurationSem" value={form.maxDurationSem} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Min Sem</th><th>Max Sem</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(c=><tr key={c.programme_category_id}><td>{c.programme_category_id}</td><td>{c.category_code}</td><td>{c.category_name}</td><td>{c.min_duration_sem}</td><td>{c.max_duration_sem}</td><td>{c.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(c)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(c.programme_category_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
