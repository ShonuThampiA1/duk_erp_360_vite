import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={courseCode:"",courseTitle:"",credits:"",lectureCredit:"0",labCredit:"0",seminarCredit:"0",projectCredit:"0",courseLevel:"",yearOfIntroduction:"2026",active:true};

export default function Academic(){const can=usePageActions();
  const[courses,setCourses]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/courses").then(r=>setCourses(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load courses"))},[]);
  function change(e){
    const{name,value,type,checked}=e.target;
    setForm({...form,[name]:type==="checkbox"?checked:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(c){
    setEditing(c.course_id);
    setForm({courseCode:c.course_code||"",courseTitle:c.course_title||c.course_name||"",credits:c.credits||"",lectureCredit:c.lecture_credit??"0",labCredit:c.lab_credit??"0",seminarCredit:c.seminar_credit??"0",projectCredit:c.project_credit??"0",courseLevel:c.course_level||"",yearOfIntroduction:c.year_of_introduction||"2026",active:c.active!==false});
    setError("");
  }
  function decimal(value,label,required=false){
    if(!value&&value!==0){
      if(required) throw new Error(`${label} is required`);
      return null;
    }
    const n=Number(value);
    if(Number.isNaN(n)||n<0) throw new Error(`${label} must be zero or more`);
    return n;
  }
  function integer(value,label,required=false,min=0){
    if(!value&&value!==0){
      if(required) throw new Error(`${label} is required`);
      return null;
    }
    const n=Number(value);
    if(!Number.isInteger(n)||n<min) throw new Error(`${label} must be ${min>0?"positive":"zero or more"}`);
    return n;
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.courseTitle.trim()) return setError("Course title is required");
    let credits,lectureCredit,labCredit,seminarCredit,projectCredit,courseLevel,yearOfIntroduction;
    try{
      credits=decimal(form.credits,"Credits",true);
      lectureCredit=decimal(form.lectureCredit,"Lecture credit")??0;
      labCredit=decimal(form.labCredit,"Lab credit")??0;
      seminarCredit=decimal(form.seminarCredit,"Seminar credit")??0;
      projectCredit=decimal(form.projectCredit,"Project credit")??0;
      courseLevel=integer(form.courseLevel,"Course level");
      yearOfIntroduction=integer(form.yearOfIntroduction,"Year of introduction",false,1900)??2026;
    }catch(err){return setError(err.message)}
    setLoading(true);setError("");
    try{
      const body={courseCode:form.courseCode.trim()||null,courseTitle:form.courseTitle.trim(),credits,lectureCredit,labCredit,seminarCredit,projectCredit,courseLevel,yearOfIntroduction,active:form.active};
      if(editing) await API.put(`/api/academic/courses/${editing}`,body);
      else await API.post("/api/academic/courses",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save course")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this course?")) return;
    setError("");
    try{await API.delete(`/api/academic/courses/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete course")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/programmes">Programmes</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/course-types">Course Types</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Courses</h3><form className="card form-grid campus-form" onSubmit={save}><div><label>Code</label><input name="courseCode" value={form.courseCode} onChange={change}/></div><div><label>Title</label><input name="courseTitle" value={form.courseTitle} onChange={change}/></div><div><label>Credits</label><input type="number" step="0.5" min="0" name="credits" value={form.credits} onChange={change}/></div><div><label>Lecture Credit</label><input type="number" step="0.5" min="0" name="lectureCredit" value={form.lectureCredit} onChange={change}/></div><div><label>Lab Credit</label><input type="number" step="0.5" min="0" name="labCredit" value={form.labCredit} onChange={change}/></div><div><label>Seminar Credit</label><input type="number" step="0.5" min="0" name="seminarCredit" value={form.seminarCredit} onChange={change}/></div><div><label>Project Credit</label><input type="number" step="0.5" min="0" name="projectCredit" value={form.projectCredit} onChange={change}/></div><div><label>Course Level</label><input type="number" min="0" name="courseLevel" value={form.courseLevel} onChange={change}/></div><div><label>Year of Introduction</label><input type="number" min="1900" name="yearOfIntroduction" value={form.yearOfIntroduction} onChange={change}/></div><label className="check"><input type="checkbox" name="active" checked={form.active} onChange={change}/> Active</label><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Title</th><th>Credits</th><th>L</th><th>Lab</th><th>Seminar</th><th>Project</th><th>Level</th><th>Year</th><th>Status</th><th>Actions</th></tr></thead><tbody>{courses.map(c=><tr key={c.course_id}><td>{c.course_id}</td><td>{c.course_code}</td><td>{c.course_title||c.course_name}</td><td>{c.credits}</td><td>{c.lecture_credit}</td><td>{c.lab_credit}</td><td>{c.seminar_credit}</td><td>{c.project_credit}</td><td>{c.course_level}</td><td>{c.year_of_introduction}</td><td>{c.active?"Active":"Inactive"}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(c)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(c.course_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
