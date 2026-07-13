import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={academicYear:"",startDate:"",endDate:"",isActive:true};
const fmt=d=>d?String(d).slice(0,10):"";

export default function AcademicYears(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/academic-years").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load academic years"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(y){
    setEditing(y.academic_year_id);
    setForm({academicYear:y.academic_year||"",startDate:fmt(y.start_date),endDate:fmt(y.end_date),isActive:y.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.academicYear.trim()) return setError("Academic year is required");
    if(!form.startDate) return setError("Start date is required");
    if(!form.endDate) return setError("End date is required");
    setLoading(true);setError("");
    try{
      const body={...form,academicYear:form.academicYear.trim()};
      if(editing) await API.put(`/api/academic/academic-years/${editing}`,body);
      else await API.post("/api/academic/academic-years",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save academic year")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this academic year?")) return;
    setError("");
    try{await API.delete(`/api/academic/academic-years/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete academic year")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Academic Years</h3><form className="card form-grid" onSubmit={save}><div><label>Academic Year</label><input name="academicYear" value={form.academicYear} onChange={change}/></div><div><label>Start Date</label><input type="date" name="startDate" value={form.startDate} onChange={change}/></div><div><label>End Date</label><input type="date" name="endDate" value={form.endDate} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Academic Year</th><th>Start</th><th>End</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(y=><tr key={y.academic_year_id}><td>{y.academic_year_id}</td><td>{y.academic_year}</td><td>{fmt(y.start_date)}</td><td>{fmt(y.end_date)}</td><td>{y.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(y)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(y.academic_year_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
