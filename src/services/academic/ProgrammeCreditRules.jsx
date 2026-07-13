import React,{useEffect,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const empty={curriculumId:"",programmeCoreCredit:"0",universityCoreCredit:"0",programmeElectiveCredit:"0",openElectiveCredit:"0",projectOrThesisCredit:"0",additionalCreditAllowed:"0",minimumTotalCredit:"",maximumTotalCredit:""};

function curriculumLabel(c){
  const programme=c.programme_code?`${c.programme_code} - ${c.programme_name}`:c.programme_name||"Programme";
  return `${programme} | ${c.regulation} | ${c.effective_from_year}`;
}
function intOrZero(value){return value===""?0:Number(value);}
function optionalInt(value){return value===""?null:Number(value);}

export default function ProgrammeCreditRules(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[curriculums,setCurriculums]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/programme-credit-rules").then(r=>setRows(r.data));

  useEffect(()=>{
    load().catch(()=>setError("Unable to load programme credit rules"));
    API.get("/api/academic/curriculums").then(r=>setCurriculums(r.data)).catch(()=>{});
  },[]);

  function change(e){const{name,value}=e.target;setForm({...form,[name]:value});}
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(row){
    setEditing(row.credit_rule_id);
    setForm({
      curriculumId:row.curriculum_id||"",
      programmeCoreCredit:row.programme_core_credit??"0",
      universityCoreCredit:row.university_core_credit??"0",
      programmeElectiveCredit:row.programme_elective_credit??"0",
      openElectiveCredit:row.open_elective_credit??"0",
      projectOrThesisCredit:row.project_or_thesis_credit??"0",
      additionalCreditAllowed:row.additional_credit_allowed??"0",
      minimumTotalCredit:row.minimum_total_credit??"",
      maximumTotalCredit:row.maximum_total_credit??""
    });
    setError("");
  }
  function validateInt(label,value,required=false){
    if(value===""&&!required) return null;
    const parsed=Number(value);
    if(!Number.isInteger(parsed)||parsed<0) return `${label} must be zero or more`;
    return null;
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setError("");
    if(!form.curriculumId) return setError("Curriculum is required");
    const fields=[
      ["Programme core credit",form.programmeCoreCredit],
      ["University core credit",form.universityCoreCredit],
      ["Programme elective credit",form.programmeElectiveCredit],
      ["Open elective credit",form.openElectiveCredit],
      ["Project or thesis credit",form.projectOrThesisCredit],
      ["Additional credit allowed",form.additionalCreditAllowed],
      ["Minimum total credit",form.minimumTotalCredit,true],
      ["Maximum total credit",form.maximumTotalCredit]
    ];
    for(const [label,value,required] of fields){const message=validateInt(label,value,required);if(message) return setError(message);}
    const minimumTotalCredit=Number(form.minimumTotalCredit);
    const maximumTotalCredit=optionalInt(form.maximumTotalCredit);
    if(maximumTotalCredit!==null&&maximumTotalCredit<minimumTotalCredit) return setError("Maximum total credit cannot be less than minimum total credit");
    setLoading(true);
    try{
      const body={
        curriculumId:form.curriculumId,
        programmeCoreCredit:intOrZero(form.programmeCoreCredit),
        universityCoreCredit:intOrZero(form.universityCoreCredit),
        programmeElectiveCredit:intOrZero(form.programmeElectiveCredit),
        openElectiveCredit:intOrZero(form.openElectiveCredit),
        projectOrThesisCredit:intOrZero(form.projectOrThesisCredit),
        additionalCreditAllowed:intOrZero(form.additionalCreditAllowed),
        minimumTotalCredit,
        maximumTotalCredit
      };
      if(editing) await API.put(`/api/academic/programme-credit-rules/${editing}`,body);
      else await API.post("/api/academic/programme-credit-rules",body);
      reset();
      await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save programme credit rule")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this programme credit rule?")) return;
    setError("");
    try{await API.delete(`/api/academic/programme-credit-rules/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete programme credit rule")}
  }

  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><h3>Programme Credit Rules</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Curriculum</label><select name="curriculumId" value={form.curriculumId} onChange={change}><option value="">Select curriculum</option>{curriculums.map(c=><option key={c.curriculum_id} value={c.curriculum_id}>{curriculumLabel(c)}</option>)}</select></div><div><label>Programme Core Credit</label><input type="number" min="0" name="programmeCoreCredit" value={form.programmeCoreCredit} onChange={change}/></div><div><label>University Core Credit</label><input type="number" min="0" name="universityCoreCredit" value={form.universityCoreCredit} onChange={change}/></div><div><label>Programme Elective Credit</label><input type="number" min="0" name="programmeElectiveCredit" value={form.programmeElectiveCredit} onChange={change}/></div><div><label>Open Elective Credit</label><input type="number" min="0" name="openElectiveCredit" value={form.openElectiveCredit} onChange={change}/></div><div><label>Project / Thesis Credit</label><input type="number" min="0" name="projectOrThesisCredit" value={form.projectOrThesisCredit} onChange={change}/></div><div><label>Additional Credit Allowed</label><input type="number" min="0" name="additionalCreditAllowed" value={form.additionalCreditAllowed} onChange={change}/></div><div><label>Minimum Total Credit</label><input type="number" min="0" name="minimumTotalCredit" value={form.minimumTotalCredit} onChange={change}/></div><div><label>Maximum Total Credit</label><input type="number" min="0" name="maximumTotalCredit" value={form.maximumTotalCredit} onChange={change}/></div><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Curriculum</th><th>Core</th><th>Elective</th><th>Project</th><th>Additional</th><th>Total</th><th>Actions</th></tr></thead><tbody>{rows.map(row=><tr key={row.credit_rule_id}><td>{row.credit_rule_id}</td><td>{row.programme_code?`${row.programme_code} - `:""}{row.programme_name} | {row.regulation} | {row.effective_from_year}</td><td>Programme {row.programme_core_credit||0} / University {row.university_core_credit||0}</td><td>Programme {row.programme_elective_credit||0} / Open {row.open_elective_credit||0}</td><td>{row.project_or_thesis_credit||0}</td><td>{row.additional_credit_allowed||0}</td><td>{row.minimum_total_credit}{row.maximum_total_credit!==null&&row.maximum_total_credit!==undefined?` - ${row.maximum_total_credit}`:""}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.credit_rule_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>;
}
