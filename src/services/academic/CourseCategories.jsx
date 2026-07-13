import React,{useEffect,useState}from"react";import{Link}from"react-router-dom";import{API}from"../../shared/api";import{PermissionGuard}from"../../shared/auth";
import { usePageActions } from "../../shared/pageAccess";

const empty={courseTypeCode:"",courseTypeName:""};

export default function CourseCategories(){const can=usePageActions();
  const[rows,setRows]=useState([]);
  const[form,setForm]=useState(empty);
  const[editing,setEditing]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const load=()=>API.get("/api/academic/course-types").then(r=>setRows(r.data));
  useEffect(()=>{load().catch(()=>setError("Unable to load course types"))},[]);
  function change(e){
    const{name,value}=e.target;
    setForm({...form,[name]:value});
  }
  function reset(){setForm(empty);setEditing(null);setError("");}
  function edit(c){
    setEditing(c.course_type_id);
    setForm({courseTypeCode:c.course_type_code||"",courseTypeName:c.course_type_name||""});
    setError("");
  }
  async function save(e){if(editing?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    if(!form.courseTypeCode.trim()) return setError("Course type code is required");
    if(!form.courseTypeName.trim()) return setError("Course type name is required");
    setLoading(true);setError("");
    try{
      const body={courseTypeCode:form.courseTypeCode.trim(),courseTypeName:form.courseTypeName.trim()};
      if(editing) await API.put(`/api/academic/course-types/${editing}`,body);
      else await API.post("/api/academic/course-types",body);
      reset();await load();
    }catch(err){setError(err.response?.data?.message||"Unable to save course type")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this course type?")) return;
    setError("");
    try{await API.delete(`/api/academic/course-types/${id}`);await load()}
    catch(err){setError(err.response?.data?.message||"Unable to delete course type")}
  }
  return <PermissionGuard permission="ACADEMIC_VIEW"><h2>Academic</h2><div className="subnav"><Link to="/academic">Courses</Link><Link to="/academic/programmes">Programmes</Link><Link to="/academic/academic-years">Academic Years</Link><Link to="/academic/intakes">Intakes</Link><Link to="/academic/semesters">Semesters</Link><Link to="/academic/programme-categories">Programme Categories</Link><Link to="/academic/course-types">Course Types</Link><Link to="/academic/campuses">Campuses</Link><Link to="/academic/schools">Schools</Link><Link to="/academic/departments">Departments</Link></div><h3>Course Types</h3><form className="card form-grid" onSubmit={save}><div><label>Code</label><input name="courseTypeCode" value={form.courseTypeCode} onChange={change}/></div><div><label>Name</label><input name="courseTypeName" value={form.courseTypeName} onChange={change}/></div><div className="actions"><button disabled={loading||(editing?!can("EDIT"):!can("CREATE"))}>{editing?"Update":"Create"}</button>{editing&&<button type="button" className="secondary" onClick={reset}>Cancel</button>}</div>{error&&<p className="error">{error}</p>}</form><table><thead><tr><th>ID</th><th>Code</th><th>Name</th><th>Actions</th></tr></thead><tbody>{rows.map(c=><tr key={c.course_type_id}><td>{c.course_type_id}</td><td>{c.course_type_code}</td><td>{c.course_type_name}</td><td><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(c)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(c.course_type_id)}>Delete</button></div></td></tr>)}</tbody></table></PermissionGuard>
}
