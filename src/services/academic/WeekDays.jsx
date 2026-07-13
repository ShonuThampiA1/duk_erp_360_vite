import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={dayCode:"",dayName:""};

export default function WeekDays(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/week-days").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load week days"))},[]);
  function change(e){setForm({...form,[e.target.name]:e.target.value});}
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.week_day_id);
    setForm({dayCode:row.day_code||"",dayName:row.day_name||""});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.dayCode.trim()) return setError("Day code is required");
    if(!form.dayName.trim()) return setError("Day name is required");
    setLoading(true);setError("");
    try{
      const body={dayCode:form.dayCode.trim(),dayName:form.dayName.trim()};
      if(editing) await API.put(`/api/academic/week-days/${editing}`,body);
      else await API.post("/api/academic/week-days",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save week day")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this week day?")) return;
    setError("");
    try{await API.delete(`/api/academic/week-days/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete week day")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Week Days</h3><form className="card form-grid" onSubmit={save}><div><label>Day Code</label><input name="dayCode" value={form.dayCode} onChange={change} placeholder="MON"/></div><div><label>Day Name</label><input name="dayName" value={form.dayName} onChange={change} placeholder="Monday"/></div><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.week_day_id}><td>{row.week_day_id}</td><td>{row.day_code}</td><td>{row.day_name}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.week_day_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
