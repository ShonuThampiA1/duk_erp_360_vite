import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={intakeCode:"",intakeName:"",intakeMonth:"",isActive:true};

export default function Intakes(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/intakes").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load intakes"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(i){
    setEditing(i.intake_id);
    setForm({intakeCode:i.intake_code||"",intakeName:i.intake_name||"",intakeMonth:i.intake_month||"",isActive:i.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.intakeCode.trim()) return setError("Intake code is required");
    if(!form.intakeName.trim()) return setError("Intake name is required");
    const month=Number(form.intakeMonth);
    if(form.intakeMonth&&(!Number.isInteger(month)||month<1||month>12)) return setError("Intake month must be 1 to 12");
    setLoading(true);setError("");
    try{
      const body={...form,intakeCode:form.intakeCode.trim(),intakeName:form.intakeName.trim(),intakeMonth:form.intakeMonth?month:null};
      if(editing) await API.put(`/api/academic/intakes/${editing}`,body);
      else await API.post("/api/academic/intakes",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save intake")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this intake?")) return;
    setError("");
    try{await API.delete(`/api/academic/intakes/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete intake")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Intakes</h3><form className="card form-grid" onSubmit={save}><div><label>Code</label><input name="intakeCode" value={form.intakeCode} onChange={change}/></div><div><label>Name</label><input name="intakeName" value={form.intakeName} onChange={change}/></div><div><label>Month</label><input type="number" min="1" max="12" name="intakeMonth" value={form.intakeMonth} onChange={change}/></div><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Month</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(i=><tr key={i.intake_id}><td>{i.intake_id}</td><td>{i.intake_code}</td><td>{i.intake_name}</td><td>{i.intake_month}</td><td>{i.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(i)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(i.intake_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
