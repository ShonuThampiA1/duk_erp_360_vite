import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={slotCode:"",startTime:"",endTime:"",isBreak:false,isActive:true};
const fmt=t=>t?String(t).slice(0,5):"";

export default function TimeSlots(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/time-slots").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load time slots"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.time_slot_id);
    setForm({slotCode:row.slot_code||"",startTime:fmt(row.start_time),endTime:fmt(row.end_time),isBreak:row.is_break===true,isActive:row.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.startTime) return setError("Start time is required");
    if(!form.endTime) return setError("End time is required");
    if(form.startTime>=form.endTime) return setError("End time must be after start time");
    setLoading(true);setError("");
    try{
      const body={slotCode:form.slotCode.trim(),startTime:form.startTime,endTime:form.endTime,isBreak:form.isBreak,isActive:form.isActive};
      if(editing) await API.put(`/api/academic/time-slots/${editing}`,body);
      else await API.post("/api/academic/time-slots",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save time slot")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this time slot?")) return;
    setError("");
    try{await API.delete(`/api/academic/time-slots/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete time slot")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Time Slots</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Slot Code</label><input name="slotCode" value={form.slotCode} onChange={change} placeholder="MORNING-01"/></div><div><label>Start Time</label><input type="time" name="startTime" value={form.startTime} onChange={change}/></div><div><label>End Time</label><input type="time" name="endTime" value={form.endTime} onChange={change}/></div><label className="check"><input type="checkbox" name="isBreak" checked={form.isBreak} onChange={change}/> Break</label><label className="check"><input type="checkbox" name="isActive" checked={form.isActive} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Start</th><th>End</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.time_slot_id}><td>{row.time_slot_id}</td><td>{row.slot_code}</td><td>{fmt(row.start_time)}</td><td>{fmt(row.end_time)}</td><td>{row.is_break?"Break":"Class"}</td><td>{row.is_active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.time_slot_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
