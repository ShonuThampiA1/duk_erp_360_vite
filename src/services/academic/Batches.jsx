import React,{useEffect,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const empty={batchYear:"",batchName:"",academicYearId:"",active:true};

export default function Batches(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[academicYears,setAcademicYears]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/batches").then(r=>setRows(r.data));

  useEffect(()=>{
    load().catch(()=>setError("Unable to load batches"));
    API.get("/api/academic/academic-years").then(r=>setAcademicYears(r.data)).catch(()=>{});
  },[]);

  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.batch_id);
    setForm({batchYear:row.batch_year||"",batchName:row.batch_name||"",academicYearId:row.academic_year_id||"",active:row.active!==false&&row.is_active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setError("");
    const batchYear=Number(form.batchYear);
    if(!Number.isInteger(batchYear)||batchYear<1900) return setError("Batch year must be a valid year");
    if(!form.batchName.trim()) return setError("Batch name is required");
    if(!form.academicYearId) return setError("Academic year is required");
    setLoading(true);
    try{
      const body={batchYear,batchName:form.batchName.trim(),academicYearId:form.academicYearId,active:form.active};
      if(editing) await API.put(`/api/academic/batches/${editing}`,body);
      else await API.post("/api/academic/batches",body);
      reset();
      await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save batch")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this batch?")) return;
    setError("");
    try{await API.delete(`/api/academic/batches/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete batch")}
  }

  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Batches</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Batch Year</label><input type="number" min="1900" name="batchYear" value={form.batchYear} onChange={change}/></div><div><label>Batch Name</label><input name="batchName" value={form.batchName} onChange={change}/></div><div><label>Academic Year</label><select name="academicYearId" value={form.academicYearId} onChange={change}><option value="">Select academic year</option>{academicYears.map(y=><option key={y.academic_year_id} value={y.academic_year_id}>{y.academic_year}</option>)}</select></div><label className="check"><input type="checkbox" name="active" checked={form.active} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Batch Year</th><th>Batch Name</th><th>Academic Year</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.batch_id}><td>{row.batch_id}</td><td>{row.batch_year}</td><td>{row.batch_name}</td><td>{row.academic_year}</td><td>{row.active!==false&&row.is_active!==false?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.batch_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>;
}
