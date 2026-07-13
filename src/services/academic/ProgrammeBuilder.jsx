import React,{useEffect,useMemo,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const emptyTerm={semesterNo:"",semesterName:"",minCredit:"",maxCredit:"",displayOrder:""};
const emptyCourse={specializationId:"",courseId:"",courseTypeId:"",structureTitle:"",isMandatory:true,credits:"",courseLevel:"",groupCode:"",displayOrder:"",active:true};

export default function ProgrammeBuilder(){const can=usePageActions();
  const[curriculums,setCurriculums]=useState([]);
  const[semesters,setSemesters]=useState([]);
  const[structures,setStructures]=useState([]);
  const[specializations,setSpecializations]=useState([]);
  const[courses,setCourses]=useState([]);
  const[courseTypes,setCourseTypes]=useState([]);
  const[electiveGroups,setElectiveGroups]=useState([]);
  const[selectedCurriculumId,setSelectedCurriculumId]=useState("");
  const[selectedSemesterId,setSelectedSemesterId]=useState("");
  const[termForm,setTermForm]=useState(emptyTerm);
  const[editingTermId,setEditingTermId]=useState(null);
  const[termError,setTermError]=useState("");
  const[termLoading,setTermLoading]=useState(false);
  const[courseForm,setCourseForm]=useState(emptyCourse);
  const[editingCourseId,setEditingCourseId]=useState(null);
  const[courseError,setCourseError]=useState("");
  const[courseLoading,setCourseLoading]=useState(false);
  const[error,setError]=useState("");

  const selectedCurriculum=curriculums.find(c=>String(c.curriculum_id)===String(selectedCurriculumId));
  const curriculumTerms=useMemo(()=>semesters.filter(s=>String(s.curriculum_id)===String(selectedCurriculumId)).sort((a,b)=>(a.display_order??a.semester_no)-(b.display_order??b.semester_no)),[semesters,selectedCurriculumId]);
  const selectedTerm=curriculumTerms.find(s=>String(s.semester_id)===String(selectedSemesterId));
  const termCourses=useMemo(()=>structures.filter(r=>String(r.semester_id)===String(selectedSemesterId)),[structures,selectedSemesterId]);
  const filteredSpecializations=useMemo(()=>specializations.filter(s=>!selectedCurriculum||String(s.programme_id)===String(selectedCurriculum.programme_id)),[specializations,selectedCurriculum]);
  const curriculumCredits=useMemo(()=>structures.filter(r=>String(r.curriculum_id)===String(selectedCurriculumId)).reduce((sum,r)=>sum+Number(r.credits||0),0),[structures,selectedCurriculumId]);
  const curriculumElectiveGroups=useMemo(()=>electiveGroups.filter(g=>String(g.curriculum_id)===String(selectedCurriculumId)&&(!courseForm.specializationId||!g.specialization_id||String(g.specialization_id)===String(courseForm.specializationId))),[electiveGroups,selectedCurriculumId,courseForm.specializationId]);

  async function loadAll(preferredCurriculumId=selectedCurriculumId,preferredSemesterId=selectedSemesterId){
    const[cu,sem,st,sp,c,ct,eg]=await Promise.all([
      API.get("/api/academic/curriculums"),
      API.get("/api/academic/programme-semesters"),
      API.get("/api/academic/programme-structures"),
      API.get("/api/academic/programme-specializations"),
      API.get("/api/academic/courses"),
      API.get("/api/academic/course-types"),
      API.get("/api/academic/elective-groups")
    ]);
    setCurriculums(cu.data);setSemesters(sem.data);setStructures(st.data);setSpecializations(sp.data);setCourses(c.data);setCourseTypes(ct.data);setElectiveGroups(eg.data);
    const nextCurriculumId=preferredCurriculumId||cu.data[0]?.curriculum_id||"";
    setSelectedCurriculumId(nextCurriculumId);
    const termsForCurriculum=sem.data.filter(s=>String(s.curriculum_id)===String(nextCurriculumId));
    const nextSemesterId=preferredSemesterId&&termsForCurriculum.some(s=>String(s.semester_id)===String(preferredSemesterId))?preferredSemesterId:(termsForCurriculum[0]?.semester_id||"");
    setSelectedSemesterId(nextSemesterId);
  }

  useEffect(()=>{loadAll().catch(()=>setError("Unable to load programme builder data"))},[]);

  function curriculumLabel(c){
    const programme=c.programme_code?`${c.programme_code} - ${c.programme_name}`:c.programme_name||"Programme";
    return `${programme} | ${c.regulation}${c.curriculum_name?` - ${c.curriculum_name}`:""}`;
  }
  function termLabel(s){return `Sem ${s.semester_no}${s.semester_name?` - ${s.semester_name}`:""}`;}
  function courseRowLabel(c){return `${c.course_code?`${c.course_code} - `:""}${c.course_name||c.course_title}`;}
  function specializationLabel(s){return `${s.specialization_code?`${s.specialization_code} - `:""}${s.specialization_name}`;}

  function selectCurriculum(id){
    setSelectedCurriculumId(id);
    setSelectedSemesterId("");
    resetTerm();
    resetCourse();
  }
  function selectTerm(id){
    setSelectedSemesterId(id);
    resetCourse();
  }

  function changeTerm(e){const{name,value}=e.target;setTermForm({...termForm,[name]:value});}
  function resetTerm(){setTermForm(emptyTerm);setEditingTermId(null);setTermError("");}
  function editTerm(row){
    setEditingTermId(row.semester_id);
    setTermForm({semesterNo:row.semester_no||"",semesterName:row.semester_name||"",minCredit:row.min_credit??"",maxCredit:row.max_credit??"",displayOrder:row.display_order??""});
    setTermError("");
  }
  async function saveTerm(e){if(!can("CREATE")&&!can("EDIT")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setTermError("");
    if(!selectedCurriculumId) return setTermError("Select a curriculum first");
    const semesterNo=Number(termForm.semesterNo);
    const minCredit=termForm.minCredit===""?null:Number(termForm.minCredit);
    const maxCredit=termForm.maxCredit===""?null:Number(termForm.maxCredit);
    const displayOrder=termForm.displayOrder===""?null:Number(termForm.displayOrder);
    if(!Number.isInteger(semesterNo)||semesterNo<1) return setTermError("Term number must be a positive integer");
    if(!termForm.semesterName.trim()) return setTermError("Term name is required");
    if(minCredit!==null&&(!Number.isInteger(minCredit)||minCredit<0)) return setTermError("Minimum credit must be zero or more");
    if(maxCredit!==null&&(!Number.isInteger(maxCredit)||maxCredit<0)) return setTermError("Maximum credit must be zero or more");
    if(minCredit!==null&&maxCredit!==null&&minCredit>maxCredit) return setTermError("Minimum credit cannot exceed maximum credit");
    if(displayOrder!==null&&(!Number.isInteger(displayOrder)||displayOrder<0)) return setTermError("Display order must be zero or more");
    setTermLoading(true);
    try{
      const body={curriculumId:selectedCurriculumId,semesterNo,semesterName:termForm.semesterName.trim(),minCredit,maxCredit,displayOrder};
      let id=editingTermId;
      if(editingTermId) await API.put(`/api/academic/programme-semesters/${editingTermId}`,body);
      else id=(await API.post("/api/academic/programme-semesters",body)).data.semester_id;
      resetTerm();
      await loadAll(selectedCurriculumId,id);
    }catch(err){setTermError(err.response?.data?.message||"Unable to save term")}
    finally{setTermLoading(false)}
  }
  async function removeTerm(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this term? Its programme courses must be removed first.")) return;
    setTermError("");
    try{
      await API.delete(`/api/academic/programme-semesters/${id}`);
      if(String(editingTermId)===String(id)) resetTerm();
      const keepSemesterId=String(selectedSemesterId)===String(id)?"":selectedSemesterId;
      await loadAll(selectedCurriculumId,keepSemesterId);
    }catch(err){setTermError(err.response?.data?.message||"Unable to delete term (it may still have programme courses attached)")}
  }

  function changeCourse(e){
    const{name,value,type,checked}=e.target;
    setCourseForm({...courseForm,[name]:type==="checkbox"?checked:value});
  }
  function resetCourse(){setCourseForm(emptyCourse);setEditingCourseId(null);setCourseError("");}
  function editCourse(row){
    setEditingCourseId(row.structure_id);
    setCourseForm({
      specializationId:row.specialization_id||"",
      courseId:row.course_id||"",
      courseTypeId:row.course_type_id||"",
      structureTitle:row.structure_title||"",
      isMandatory:row.is_mandatory!==false,
      credits:row.credits??"",
      courseLevel:row.course_level??"",
      groupCode:row.group_code||"",
      displayOrder:row.display_order??"",
      active:row.active!==false
    });
    setCourseError("");
  }
  async function saveCourse(e){if(!can("CREATE")&&!can("EDIT")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setCourseError("");
    if(!selectedSemesterId) return setCourseError("Select or create a term first");
    if(!courseForm.courseTypeId) return setCourseError("Course type is required");
    const credits=Number(courseForm.credits);
    if(Number.isNaN(credits)||credits<0) return setCourseError("Credits must be zero or more");
    const courseLevel=courseForm.courseLevel===""?null:Number(courseForm.courseLevel);
    const displayOrder=courseForm.displayOrder===""?null:Number(courseForm.displayOrder);
    if(courseLevel!==null&&(!Number.isInteger(courseLevel)||courseLevel<0)) return setCourseError("Course level must be zero or more");
    if(displayOrder!==null&&(!Number.isInteger(displayOrder)||displayOrder<0)) return setCourseError("Display order must be zero or more");
    setCourseLoading(true);
    try{
      const body={
        curriculumId:selectedCurriculumId,
        semesterId:selectedSemesterId,
        specializationId:courseForm.specializationId||null,
        courseId:courseForm.courseId||null,
        courseTypeId:courseForm.courseTypeId,
        structureTitle:courseForm.structureTitle.trim()||null,
        isMandatory:courseForm.isMandatory,
        credits,
        courseLevel,
        groupCode:courseForm.groupCode.trim()||null,
        displayOrder,
        active:courseForm.active
      };
      if(editingCourseId) await API.put(`/api/academic/programme-structures/${editingCourseId}`,body);
      else await API.post("/api/academic/programme-structures",body);
      resetCourse();
      await loadAll(selectedCurriculumId,selectedSemesterId);
    }catch(err){setCourseError(err.response?.data?.message||"Unable to save programme course")}
    finally{setCourseLoading(false)}
  }
  async function removeCourse(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Remove this course from the term?")) return;
    setCourseError("");
    try{
      await API.delete(`/api/academic/programme-structures/${id}`);
      if(String(editingCourseId)===String(id)) resetCourse();
      await loadAll(selectedCurriculumId,selectedSemesterId);
    }catch(err){setCourseError(err.response?.data?.message||"Unable to remove programme course")}
  }

  return <PermissionGuard permission="ACADEMIC_VIEW"><section className="builder-page"><div className="builder-hero"><div><p className="eyebrow">Academic planner</p><h2>Programme Builder</h2><p>Pick a curriculum, define its terms, then attach the courses each term requires.</p></div><div className="builder-stats"><div><span>Curriculums</span><strong>{curriculums.length}</strong></div><div><span>Terms</span><strong>{curriculumTerms.length}</strong></div><div><span>Term Credits</span><strong>{curriculumCredits.toFixed(1)}</strong></div></div></div>{error&&<p className="error">{error}</p>}<div className="builder-layout"><aside className="structure-list card"><div className="admin-card-title"><div><h3>Curriculums</h3><p>Select a curriculum to build its structure.</p></div></div>{curriculums.map(c=><button key={c.curriculum_id} type="button" className={String(selectedCurriculumId)===String(c.curriculum_id)?"structure-item active":"structure-item"} onClick={()=>selectCurriculum(c.curriculum_id)}><strong>{curriculumLabel(c)}</strong><span>{c.effective_from_year}{c.effective_to_year?` - ${c.effective_to_year}`:""} | v{c.version_no}</span><small>{c.active===false?"Inactive":"Active"}</small></button>)}{curriculums.length===0&&<p>No curriculums yet. Create one under Academic &gt; Curriculums.</p>}</aside><div className="builder-main">{!selectedCurriculumId&&<div className="card empty-state"><h3>Select a curriculum</h3><p>Choose a curriculum on the left to manage its terms and programme courses.</p></div>}{selectedCurriculumId&&<><section className="card builder-form"><div className="admin-card-title"><div><h3>Terms</h3><p>Terms defined for {selectedCurriculum?curriculumLabel(selectedCurriculum):"this curriculum"}.</p></div>{editingTermId&&<button type="button" className="secondary" onClick={resetTerm}>Clear</button>}</div><div className="specialization-list">{curriculumTerms.map(s=><button key={s.semester_id} type="button" className={String(selectedSemesterId)===String(s.semester_id)?"term-pill active":"term-pill"} onClick={()=>selectTerm(s.semester_id)}>{termLabel(s)}</button>)}{curriculumTerms.length===0&&<em>No terms yet — add the first one below.</em>}</div><form onSubmit={saveTerm}><div className="builder-fields"><div><label>Term No</label><input type="number" min="1" name="semesterNo" value={termForm.semesterNo} onChange={changeTerm}/></div><div><label>Term Name</label><input name="semesterName" value={termForm.semesterName} onChange={changeTerm}/></div><div><label>Min Credit</label><input type="number" min="0" name="minCredit" value={termForm.minCredit} onChange={changeTerm}/></div><div><label>Max Credit</label><input type="number" min="0" name="maxCredit" value={termForm.maxCredit} onChange={changeTerm}/></div><div><label>Display Order</label><input type="number" min="0" name="displayOrder" value={termForm.displayOrder} onChange={changeTerm}/></div></div><div className="actions"><button disabled={termLoading}>{editingTermId?"Save Term":"Add Term"}</button></div>{termError&&<p className="error">{termError}</p>}</form>{curriculumTerms.length>0&&<div className="line-list">{curriculumTerms.map(s=><article className="structure-line" key={s.semester_id}><div><span className="line-type">Term {s.semester_no}</span><h4>{s.semester_name}</h4><p>{s.min_credit??"-"}{s.max_credit!=null?` - ${s.max_credit}`:""} credits</p></div><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>editTerm(s)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>removeTerm(s.semester_id)}>Delete</button></div></article>)}</div>}</section><section className="card builder-form"><div className="admin-card-title"><div><h3>{editingCourseId?"Edit Programme Course":"Add Programme Course"}</h3><p>{selectedTerm?`Attach a course requirement to ${termLabel(selectedTerm)}.`:"Select a term above to add its courses."}</p></div>{editingCourseId&&<button type="button" className="secondary" onClick={resetCourse}>Clear</button>}</div><form onSubmit={saveCourse}><div className="builder-fields"><div><label>Course Type</label><select name="courseTypeId" value={courseForm.courseTypeId} onChange={changeCourse} disabled={!selectedSemesterId}><option value="">Select type</option>{courseTypes.map(t=><option key={t.course_type_id} value={t.course_type_id}>{t.course_type_code} - {t.course_type_name}</option>)}</select></div><div><label>Course</label><select name="courseId" value={courseForm.courseId} onChange={changeCourse} disabled={!selectedSemesterId}><option value="">No fixed course</option>{courses.map(c=><option key={c.course_id} value={c.course_id}>{courseRowLabel(c)}</option>)}</select></div><div><label>Specialization</label><select name="specializationId" value={courseForm.specializationId} onChange={changeCourse} disabled={!selectedSemesterId}><option value="">No specialization</option>{filteredSpecializations.map(s=><option key={s.specialization_id} value={s.specialization_id}>{specializationLabel(s)}</option>)}</select></div><div><label>Structure Title</label><input name="structureTitle" value={courseForm.structureTitle} onChange={changeCourse} disabled={!selectedSemesterId}/></div><div><label>Credits</label><input type="number" min="0" step="0.5" name="credits" value={courseForm.credits} onChange={changeCourse} disabled={!selectedSemesterId}/></div><div><label>Course Level</label><input type="number" min="0" name="courseLevel" value={courseForm.courseLevel} onChange={changeCourse} disabled={!selectedSemesterId}/></div><div><label>Elective Group</label><select name="groupCode" value={courseForm.groupCode} onChange={changeCourse} disabled={!selectedSemesterId}><option value="">No elective group</option>{curriculumElectiveGroups.map(g=><option key={g.elective_group_id} value={g.group_code}>{g.group_code} - {g.group_name}{g.specialization_name?` (${g.specialization_name})`:""}</option>)}</select></div><div><label>Display Order</label><input type="number" min="0" name="displayOrder" value={courseForm.displayOrder} onChange={changeCourse} disabled={!selectedSemesterId}/></div><label className="check"><input type="checkbox" name="isMandatory" checked={courseForm.isMandatory} onChange={changeCourse} disabled={!selectedSemesterId}/> Mandatory</label><label className="check"><input type="checkbox" name="active" checked={courseForm.active} onChange={changeCourse} disabled={!selectedSemesterId}/> Active</label></div><div className="actions"><button disabled={!selectedSemesterId||courseLoading}>{editingCourseId?"Save Course":"Add Course"}</button></div>{courseError&&<p className="error">{courseError}</p>}</form></section><div className="structure-board">{!selectedSemesterId&&<div className="card empty-state"><h3>Select a term</h3><p>Choose a term above to see and manage its programme courses.</p></div>}{selectedSemesterId&&termCourses.length===0&&<div className="card empty-state"><h3>No courses in this term</h3><p>Add the first programme course above.</p></div>}{selectedSemesterId&&termCourses.length>0&&<section className="semester-board card"><div className="semester-head"><h3>{selectedTerm?termLabel(selectedTerm):"Programme Courses"}</h3><span>{termCourses.length} courses</span></div><div className="line-list">{termCourses.map(row=><article className="structure-line" key={row.structure_id}><div><span className="line-type">{row.course_type_code||"Course"}</span><h4>{row.course_code?`${row.course_code} - `:""}{row.course_name||row.structure_title||"Open requirement"}</h4><p>{row.credits} credits {row.is_mandatory===false?"| Optional":"| Mandatory"}{row.active===false?" | Inactive":""}</p></div><div className="actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>editCourse(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>removeCourse(row.structure_id)}>Delete</button></div></article>)}</div></section>}</div></>}</div></div></section></PermissionGuard>;
}
