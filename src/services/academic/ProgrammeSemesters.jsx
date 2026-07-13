import React,{useEffect,useState}from"react";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={curriculumId:"",semesterNo:"",semesterName:"",minCredit:"",maxCredit:"",displayOrder:""};

function curriculumLabel(c){
  const programme=c.programme_code?`${c.programme_code} - ${c.programme_name}`:c.programme_name||"Programme";
  return `${programme} | ${c.regulation} | ${c.effective_from_year}`;
}

export default function ProgrammeSemesters(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[curriculums,setCurriculums]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/programme-semesters").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load programme semesters"));API.get("/api/academic/curriculums").then(r=>setCurriculums(r.data)).catch(()=>{})},[]);
  function change(e){const{name,value}=e.target;setForm({...form,[name]:value});}
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.semester_id);
    setForm({curriculumId:row.curriculum_id||"",semesterNo:row.semester_no||"",semesterName:row.semester_name||"",minCredit:row.min_credit||"",maxCredit:row.max_credit||"",displayOrder:row.display_order||""});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.curriculumId) return setError("Curriculum is required");
    const semesterNo=Number(form.semesterNo);
    const minCredit=form.minCredit?Number(form.minCredit):null;
    const maxCredit=form.maxCredit?Number(form.maxCredit):null;
    const displayOrder=form.displayOrder?Number(form.displayOrder):null;
    if(!Number.isInteger(semesterNo)||semesterNo<1) return setError("Semester number must be a positive integer");
    if(!form.semesterName.trim()) return setError("Semester name is required");
    if(minCredit!==null&&(!Number.isInteger(minCredit)||minCredit<0)) return setError("Minimum credit must be zero or more");
    if(maxCredit!==null&&(!Number.isInteger(maxCredit)||maxCredit<0)) return setError("Maximum credit must be zero or more");
    if(minCredit!==null&&maxCredit!==null&&minCredit>maxCredit) return setError("Minimum credit cannot exceed maximum credit");
    if(displayOrder!==null&&(!Number.isInteger(displayOrder)||displayOrder<0)) return setError("Display order must be zero or more");
    setLoading(true);setError("");
    try{
      const body={curriculumId:form.curriculumId,semesterNo,semesterName:form.semesterName.trim(),minCredit,maxCredit,displayOrder};
      if(editing) await API.put(`/api/academic/programme-semesters/${editing}`,body);
      else await API.post("/api/academic/programme-semesters",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save programme semester")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this programme semester?")) return;
    setError("");
    try{await API.delete(`/api/academic/programme-semesters/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete programme semester")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Programme Semesters</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Curriculum</label><select name="curriculumId" value={form.curriculumId} onChange={change}><option value="">Select curriculum</option>{curriculums.map(c=><option key={c.curriculum_id} value={c.curriculum_id}>{curriculumLabel(c)}</option>)}</select></div><div><label>Semester No</label><input type="number" min="1" name="semesterNo" value={form.semesterNo} onChange={change}/></div><div><label>Name</label><input name="semesterName" value={form.semesterName} onChange={change}/></div><div><label>Min Credit</label><input type="number" min="0" name="minCredit" value={form.minCredit} onChange={change}/></div><div><label>Max Credit</label><input type="number" min="0" name="maxCredit" value={form.maxCredit} onChange={change}/></div><div><label>Display Order</label><input type="number" min="0" name="displayOrder" value={form.displayOrder} onChange={change}/></div><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Curriculum</th><th>No</th><th>Name</th><th>Credits</th><th>Order</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.semester_id}><td>{row.semester_id}</td><td>{row.programme_code?`${row.programme_code} - `:""}{row.programme_name} | {row.regulation} | {row.effective_from_year}</td><td>{row.semester_no}</td><td>{row.semester_name}</td><td>{row.min_credit ?? ""}{row.max_credit!==null&&row.max_credit!==undefined?` - ${row.max_credit}`:""}</td><td>{row.display_order}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.semester_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
