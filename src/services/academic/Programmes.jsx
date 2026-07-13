import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={schoolId:"",categoryId:"",degreeId:"",programmeCode:"",programmeName:"",programmeShortName:"",durationYears:"",durationSemesters:"",minimumCredit:"",maximumCredit:"",active:true};

export default function Programmes(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[schools,setSchools]=useState([]);
  const[categories,setCategories]=useState([]);
  const[degrees,setDegrees]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/programmes").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load programmes"));API.get("/api/academic/schools").then(r=>setSchools(r.data)).catch(()=>{});API.get("/api/academic/programme-categories").then(r=>setCategories(r.data)).catch(()=>{});API.get("/api/academic/degree-master").then(r=>setDegrees(r.data)).catch(()=>{})},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(p){
    setEditing(p.programme_id);
    setForm({schoolId:p.school_id||"",categoryId:p.category_id||"",degreeId:p.degree_id||"",programmeCode:p.programme_code||"",programmeName:p.programme_name||"",programmeShortName:p.programme_short_name||"",durationYears:p.duration_years||"",durationSemesters:p.duration_semesters||"",minimumCredit:p.minimum_credit||"",maximumCredit:p.maximum_credit||"",active:p.active!==false});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.schoolId) return setError("School is required");
    if(!form.categoryId) return setError("Category is required");
    if(!form.degreeId) return setError("Degree is required");
    if(!form.programmeCode.trim()) return setError("Programme code is required");
    if(!form.programmeName.trim()) return setError("Programme name is required");
    const durationYears=Number(form.durationYears);
    const durationSemesters=Number(form.durationSemesters);
    const minimumCredit=Number(form.minimumCredit);
    const maximumCredit=form.maximumCredit?Number(form.maximumCredit):null;
    if(Number.isNaN(durationYears)||durationYears<=0) return setError("Duration years must be positive");
    if(!Number.isInteger(durationSemesters)||durationSemesters<1) return setError("Duration semesters must be a positive integer");
    if(!Number.isInteger(minimumCredit)||minimumCredit<1) return setError("Minimum credit must be a positive integer");
    if(maximumCredit!==null&&(!Number.isInteger(maximumCredit)||maximumCredit<minimumCredit)) return setError("Maximum credit must be empty or greater than minimum credit");
    setLoading(true);setError("");
    try{
      const body={schoolId:form.schoolId,categoryId:form.categoryId,degreeId:form.degreeId,programmeCode:form.programmeCode.trim(),programmeName:form.programmeName.trim(),programmeShortName:form.programmeShortName.trim()||null,durationYears,durationSemesters,minimumCredit,maximumCredit,active:form.active};
      if(editing) await API.put(`/api/academic/programmes/${editing}`,body);
      else await API.post("/api/academic/programmes",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save programme")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this programme?")) return;
    setError("");
    try{await API.delete(`/api/academic/programmes/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete programme")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/programmes">Programmes</Link><Link to="/academic/degree-master">Degree Master</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/course-types">Course Types</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Programmes</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>School</label><select name="schoolId" value={form.schoolId} onChange={change}><option value="">Select school</option>{schools.map(s=><option key={s.school_id} value={s.school_id}>{s.school_code?`${s.school_code} - `:""}{s.school_name}</option>)}</select></div><div><label>Category</label><select name="categoryId" value={form.categoryId} onChange={change}><option value="">Select category</option>{categories.map(c=><option key={c.programme_category_id} value={c.programme_category_id}>{c.category_code} - {c.category_name}</option>)}</select></div><div><label>Degree</label><select name="degreeId" value={form.degreeId} onChange={change}><option value="">Select degree</option>{degrees.map(d=><option key={d.degree_id} value={d.degree_id}>{d.degree_code} - {d.degree_name}</option>)}</select></div><div><label>Code</label><input name="programmeCode" value={form.programmeCode} onChange={change}/></div><div><label>Name</label><input name="programmeName" value={form.programmeName} onChange={change}/></div><div><label>Short Name</label><input name="programmeShortName" value={form.programmeShortName} onChange={change}/></div><div><label>Years</label><input type="number" step="0.5" min="0.5" name="durationYears" value={form.durationYears} onChange={change}/></div><div><label>Semesters</label><input type="number" min="1" name="durationSemesters" value={form.durationSemesters} onChange={change}/></div><div><label>Minimum Credit</label><input type="number" min="1" name="minimumCredit" value={form.minimumCredit} onChange={change}/></div><div><label>Maximum Credit</label><input type="number" min="1" name="maximumCredit" value={form.maximumCredit} onChange={change}/></div><label className="check"><input type="checkbox" name="active" checked={form.active} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>School</th><th>Category</th><th>Degree</th><th>Years</th><th>Sem</th><th>Credits</th><th>Status</th><th>Actions</th></tr></thead><tbody>{rows.map(p=><tr key={p.programme_id}><td>{p.programme_id}</td><td>{p.programme_code}</td><td>{p.programme_name}{p.programme_short_name?` (${p.programme_short_name})`:""}</td><td>{p.school_code?`${p.school_code} - `:""}{p.school_name}</td><td>{p.category_code?`${p.category_code} - `:""}{p.category_name}</td><td>{p.degree_code?`${p.degree_code} - `:""}{p.degree_name}</td><td>{p.duration_years}</td><td>{p.duration_semesters}</td><td>{p.minimum_credit}{p.maximum_credit?` - ${p.maximum_credit}`:""}</td><td>{p.active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(p)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(p.programme_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
