import React,{useEffect,useMemo,useState}from"react";
import { usePageActions } from "../../shared/pageAccess";
import{API}from"../../shared/api";
import{PermissionGuard}from"../../shared/auth";

const DAY_TYPES=[
  {value:"WORKING_DAY",label:"Working Day"},
  {value:"HOLIDAY",label:"Holiday"},
  {value:"SUNDAY",label:"Sunday"},
  {value:"SATURDAY",label:"Saturday"},
  {value:"EXAM_DAY",label:"Exam Day"},
  {value:"STUDY_HOLIDAY",label:"Study Holiday"},
  {value:"EXAM_REGISTRATION",label:"Exam Registration"},
  {value:"SEMESTER_REGISTRATION",label:"Semester Registration"},
  {value:"COMMENCEMENT",label:"Class Commencement"},
  {value:"EVENT",label:"Event"},
  {value:"FEE_DUE",label:"Fee Due Date"}
];
const DAY_TYPE_CLASS={WORKING_DAY:"cal-working",HOLIDAY:"cal-holiday",SUNDAY:"cal-holiday",SATURDAY:"cal-holiday",EXAM_DAY:"cal-exam",STUDY_HOLIDAY:"cal-study",EXAM_REGISTRATION:"cal-registration",SEMESTER_REGISTRATION:"cal-registration",COMMENCEMENT:"cal-commencement",EVENT:"cal-event",FEE_DUE:"cal-event"};
const WEEKDAY_LABELS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const emptyForm={academicYearId:"",semesterId:"",calendarDate:"",endDate:"",dayType:"WORKING_DAY",title:"",isWorkingDay:true,remarks:""};
const emptyQuickForm={fromDate:"",toDate:"",offDows:[0,6],fillWorkingDays:true,overwrite:false};

function pad(n){return String(n).padStart(2,"0");}
function dateStr(y,m,day){return `${y}-${pad(m)}-${pad(day)}`;}
function monthMeta(monthStr){
  const[y,m]=monthStr.split("-").map(Number);
  const daysInMonth=new Date(y,m,0).getDate();
  const startDow=new Date(y,m-1,1).getDay();
  return{y,m,daysInMonth,startDow};
}
function shiftMonth(monthStr,delta){
  const[y,m]=monthStr.split("-").map(Number);
  const d=new Date(y,m-1+delta,1);
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}`;
}
function monthLabel(monthStr){
  const[y,m]=monthStr.split("-").map(Number);
  return new Date(y,m-1,1).toLocaleDateString(undefined,{month:"long",year:"numeric"});
}
function eachDate(fromStr,toStr){
  const dates=[];
  const to=new Date(`${toStr}T00:00:00`);
  let d=new Date(`${fromStr}T00:00:00`);
  while(d<=to){
    dates.push(`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`);
    d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);
  }
  return dates;
}
function expandDates(entry){
  const start=String(entry.calendar_date).slice(0,10);
  const end=entry.end_date?String(entry.end_date).slice(0,10):start;
  return end===start?[start]:eachDate(start,end);
}

export default function AcademicCalendar(){const can=usePageActions();
  const[academicYears,setAcademicYears]=useState([]);
  const[semesters,setSemesters]=useState([]);
  const[calendarDays,setCalendarDays]=useState([]);
  const[selectedAcademicYearId,setSelectedAcademicYearId]=useState("");
  const[selectedMonth,setSelectedMonth]=useState("");
  const[form,setForm]=useState(emptyForm);
  const[editingId,setEditingId]=useState(null);
  const[error,setError]=useState("");
  const[loading,setLoading]=useState(false);
  const[quickForm,setQuickForm]=useState(emptyQuickForm);
  const[quickError,setQuickError]=useState("");
  const[quickResult,setQuickResult]=useState("");
  const[quickLoading,setQuickLoading]=useState(false);

  async function loadAll(preferredYearId=selectedAcademicYearId,preferredMonth=selectedMonth){
    const[ay,sem,cd]=await Promise.all([
      API.get("/api/academic/academic-years"),
      API.get("/api/academic/semesters"),
      API.get("/api/academic/calendar-days")
    ]);
    setAcademicYears(ay.data);setSemesters(sem.data);setCalendarDays(cd.data);
    const nextYearId=preferredYearId||ay.data[0]?.academic_year_id||"";
    setSelectedAcademicYearId(nextYearId);
    const year=ay.data.find(y=>String(y.academic_year_id)===String(nextYearId));
    const today=new Date();
    setSelectedMonth(preferredMonth||`${today.getFullYear()}-${pad(today.getMonth()+1)}`);
    setQuickForm(current=>({...current,fromDate:current.fromDate||(year?.start_date?String(year.start_date).slice(0,10):""),toDate:current.toDate||(year?.end_date?String(year.end_date).slice(0,10):"")}));
  }
  useEffect(()=>{loadAll().catch(()=>setError("Unable to load academic calendar"))},[]);
  useEffect(()=>{
    if(!editingId)setForm(current=>({...current,academicYearId:selectedAcademicYearId}));
  },[selectedAcademicYearId,editingId]);

  const yearCalendarDays=useMemo(()=>calendarDays.filter(d=>String(d.academic_year_id)===String(selectedAcademicYearId)),[calendarDays,selectedAcademicYearId]);
  const entriesByDate=useMemo(()=>{
    const map={};
    yearCalendarDays.forEach(d=>{
      const dates=expandDates(d);
      dates.forEach((date,idx)=>{
        if(!map[date])map[date]=[];
        map[date].push({...d,__isRangeStart:idx===0,__isRange:dates.length>1});
      });
    });
    return map;
  },[yearCalendarDays]);
  const meta=selectedMonth?monthMeta(selectedMonth):null;
  const gridCells=useMemo(()=>{
    if(!meta)return[];
    const cells=[];
    for(let i=0;i<meta.startDow;i++)cells.push(null);
    for(let day=1;day<=meta.daysInMonth;day++)cells.push(dateStr(meta.y,meta.m,day));
    return cells;
  },[selectedMonth]);
  const monthEntries=useMemo(()=>yearCalendarDays.filter(d=>expandDates(d).some(date=>date.slice(0,7)===selectedMonth)).sort((a,b)=>a.calendar_date<b.calendar_date?-1:1),[yearCalendarDays,selectedMonth]);
  const workingDaysCount=useMemo(()=>{
    const set=new Set();
    yearCalendarDays.forEach(d=>{
      if(d.is_working_day===false)return;
      expandDates(d).forEach(date=>{if(date.slice(0,7)===selectedMonth)set.add(date);});
    });
    return set.size;
  },[yearCalendarDays,selectedMonth]);

  function changeForm(e){
    const{name,value,type,checked}=e.target;
    setForm(current=>({...current,[name]:type==="checkbox"?checked:value}));
  }
  function reset(yearId=selectedAcademicYearId){setForm({...emptyForm,academicYearId:yearId});setEditingId(null);setError("");}
  function edit(row){
    setEditingId(row.calendar_day_id);
    setForm({
      academicYearId:row.academic_year_id||selectedAcademicYearId,
      semesterId:row.semester_id||"",
      calendarDate:String(row.calendar_date).slice(0,10),
      endDate:row.end_date?String(row.end_date).slice(0,10):"",
      dayType:row.day_type||"WORKING_DAY",
      title:row.title||"",
      isWorkingDay:row.is_working_day!==false,
      remarks:row.remarks||""
    });
    setError("");
  }
  function selectCell(date){
    if(!date)return;
    const existing=entriesByDate[date];
    if(existing&&existing[0])edit(existing[0]);
    else{
      setEditingId(null);
      setForm({...emptyForm,academicYearId:selectedAcademicYearId,calendarDate:date});
      setError("");
    }
  }

  async function save(e){if(editingId?!can("EDIT"):!can("CREATE")){setError("You do not have permission to do this.");return;}
    e.preventDefault();
    setError("");
    if(!form.academicYearId)return setError("Academic year is required");
    if(!form.calendarDate)return setError("Date is required");
    if(!form.dayType)return setError("Day type is required");
    if(form.endDate&&form.endDate<form.calendarDate)return setError("End date must be on or after the start date");
    setLoading(true);
    try{
      const body={academicYearId:form.academicYearId,semesterId:form.semesterId||null,calendarDate:form.calendarDate,endDate:form.endDate||null,dayType:form.dayType,title:form.title.trim()||null,isWorkingDay:form.isWorkingDay,remarks:form.remarks.trim()||null};
      if(editingId)await API.put(`/api/academic/calendar-days/${editingId}`,body);
      else await API.post("/api/academic/calendar-days",body);
      const savedMonth=form.calendarDate.slice(0,7);
      reset();
      await loadAll(form.academicYearId,savedMonth);
    }catch(err){setError(err.response?.data?.message||"Unable to save calendar day")}
    finally{setLoading(false)}
  }
  async function remove(id){if(!can("DELETE")){setError("You do not have permission to do this.");return;}
    if(!confirm("Delete this calendar day entry?"))return;
    setError("");
    try{
      await API.delete(`/api/academic/calendar-days/${id}`);
      if(String(editingId)===String(id))reset();
      await loadAll(selectedAcademicYearId,selectedMonth);
    }catch(err){setError(err.response?.data?.message||"Unable to delete calendar day")}
  }

  function toggleQuickDow(dow){
    setQuickForm(current=>({...current,offDows:current.offDows.includes(dow)?current.offDows.filter(d=>d!==dow):[...current.offDows,dow].sort()}));
  }
  function changeQuick(e){
    const{name,value,type,checked}=e.target;
    setQuickForm(current=>({...current,[name]:type==="checkbox"?checked:value}));
  }
  async function runQuickSetup(e){
    e.preventDefault();
    setQuickError("");setQuickResult("");
    if(!selectedAcademicYearId)return setQuickError("Select an academic year first");
    if(!quickForm.fromDate||!quickForm.toDate)return setQuickError("From and to dates are required");
    if(quickForm.fromDate>quickForm.toDate)return setQuickError("From date must be before to date");
    const dates=eachDate(quickForm.fromDate,quickForm.toDate);
    if(dates.length>1000)return setQuickError("Range is too large - please pick a smaller window");
    const candidates=dates.map(date=>{
      const dow=new Date(`${date}T00:00:00`).getDay();
      if(quickForm.offDows.includes(dow))return{calendarDate:date,dayType:dow===0?"SUNDAY":dow===6?"SATURDAY":"HOLIDAY",title:WEEKDAY_LABELS[dow]==="Sun"?"Sunday":WEEKDAY_LABELS[dow]==="Sat"?"Saturday":`${WEEKDAY_LABELS[dow]} off`,isWorkingDay:false};
      if(quickForm.fillWorkingDays)return{calendarDate:date,dayType:"WORKING_DAY",title:null,isWorkingDay:true};
      return null;
    }).filter(Boolean);
    const existingDates=new Set(Object.keys(entriesByDate));
    const toInsert=candidates.filter(c=>!existingDates.has(c.calendarDate));
    const conflicting=candidates.filter(c=>existingDates.has(c.calendarDate));
    if(toInsert.length===0&&conflicting.length===0)return setQuickError("No dates to apply in this range");
    if(quickForm.overwrite&&conflicting.length>0){
      if(!confirm(`${conflicting.length} date(s) already have entries in this range and will be replaced. Continue?`))return;
    }else if(conflicting.length>0&&toInsert.length===0){
      return setQuickError(`All ${conflicting.length} date(s) in this range already have entries. Enable "Overwrite existing" to replace them.`);
    }
    setQuickLoading(true);
    try{
      if(quickForm.overwrite&&conflicting.length>0){
        const idsToDelete=conflicting.flatMap(c=>(entriesByDate[c.calendarDate]||[]).map(e=>e.calendar_day_id));
        for(const id of idsToDelete)await API.delete(`/api/academic/calendar-days/${id}`);
        toInsert.push(...conflicting);
      }
      const skipped=quickForm.overwrite?0:conflicting.length;
      await API.post("/api/academic/calendar-days/bulk",{academicYearId:selectedAcademicYearId,days:toInsert});
      setQuickResult(`${toInsert.length} day(s) applied${skipped>0?`, ${skipped} skipped (already had entries)`:""}.`);
      await loadAll(selectedAcademicYearId,selectedMonth);
    }catch(err){setQuickError(err.response?.data?.message||"Unable to apply quick setup")}
    finally{setQuickLoading(false)}
  }

  const sidePanel=<aside className="structure-list card"><div className="admin-card-title"><div><h3>{editingId?"Edit Day":"New Day"}</h3><p>{form.calendarDate||"Pick a date from the calendar."}</p></div>{editingId&&<button type="button" className="secondary" onClick={reset}>Clear</button>}</div><form onSubmit={save} className="builder-form"><div><label>Start Date</label><input type="date" name="calendarDate" value={form.calendarDate} onChange={changeForm}/></div><div><label>End Date (optional)</label><input type="date" name="endDate" value={form.endDate} onChange={changeForm} min={form.calendarDate||undefined}/><small>Leave blank for a single day, or set this to cover a range like an exam registration window.</small></div><div><label>Day Type</label><select name="dayType" value={form.dayType} onChange={changeForm}>{DAY_TYPES.map(t=><option key={t.value} value={t.value}>{t.label}</option>)}</select></div><div><label>Title</label><input name="title" value={form.title} onChange={changeForm} placeholder="e.g. Independence Day"/></div><div><label>Semester (optional)</label><select name="semesterId" value={form.semesterId} onChange={changeForm}><option value="">All semesters</option>{semesters.map(s=><option key={s.semester_id} value={s.semester_id}>{s.semester_no} - {s.semester_name}</option>)}</select></div><label className="check"><input type="checkbox" name="isWorkingDay" checked={form.isWorkingDay} onChange={changeForm}/> Counts as a working day</label><div><label>Remarks</label><input name="remarks" value={form.remarks} onChange={changeForm}/></div><div className="actions"><button disabled={loading}>{editingId?"Save Day":"Add Day"}</button></div>{error&&<p className="error">{error}</p>}</form></aside>;

  const quickSetupPanel=<section className="card builder-form"><div className="admin-card-title"><div><h3>Quick Setup</h3><p>One-time bulk pattern: mark weekends and working days for a date range instead of clicking every date.</p></div></div><form onSubmit={runQuickSetup}><div className="builder-fields"><div><label>From Date</label><input type="date" name="fromDate" value={quickForm.fromDate} onChange={changeQuick}/></div><div><label>To Date</label><input type="date" name="toDate" value={quickForm.toDate} onChange={changeQuick}/></div></div><div><label>Non-working weekdays</label><div className="specialization-list">{WEEKDAY_LABELS.map((w,dow)=><button type="button" key={w} className={quickForm.offDows.includes(dow)?"term-pill active":"term-pill"} onClick={()=>toggleQuickDow(dow)}>{w}</button>)}</div></div><label className="check"><input type="checkbox" name="fillWorkingDays" checked={quickForm.fillWorkingDays} onChange={changeQuick}/> Also fill remaining dates as Working Day</label><label className="check"><input type="checkbox" name="overwrite" checked={quickForm.overwrite} onChange={changeQuick}/> Overwrite dates that already have entries</label><div className="actions"><button disabled={quickLoading}>Apply Pattern</button></div>{quickError&&<p className="error">{quickError}</p>}{quickResult&&<p className="success">{quickResult}</p>}</form></section>;

  const mainPanel=<div className="builder-main">{quickSetupPanel}<section className="card builder-form"><div className="admin-card-title"><div><h3>Calendar</h3><p>Pick an academic year and browse month by month. Click a date to add or edit it.</p></div></div><div className="builder-fields"><div><label>Academic Year</label><select value={selectedAcademicYearId} onChange={e=>{setSelectedAcademicYearId(e.target.value);reset(e.target.value);}}><option value="">Select academic year</option>{academicYears.map(y=><option key={y.academic_year_id} value={y.academic_year_id}>{y.academic_year}</option>)}</select></div></div><div className="calendar-nav"><button type="button" className="secondary" onClick={()=>setSelectedMonth(m=>shiftMonth(m,-1))}>&laquo; Prev</button><strong>{selectedMonth?monthLabel(selectedMonth):""}</strong><button type="button" className="secondary" onClick={()=>setSelectedMonth(m=>shiftMonth(m,1))}>Next &raquo;</button></div><div className="calendar-grid"><div className="calendar-weekday-head">{WEEKDAY_LABELS.map(w=><span key={w}>{w}</span>)}</div><div className="calendar-weeks">{gridCells.map((date,i)=>{
    if(!date)return <div className="calendar-cell empty" key={`empty-${i}`}></div>;
    const entries=entriesByDate[date]||[];
    const primary=entries[0];
    const cls=primary?DAY_TYPE_CLASS[primary.day_type]||"":"";
    const continued=primary?.__isRange&&!primary.__isRangeStart;
    return <button type="button" key={date} className={`calendar-cell ${cls}${continued?" cal-continued":""}${String(form.calendarDate)===date?" active":""}`} onClick={()=>selectCell(date)}>
      <span className="calendar-cell-date">{Number(date.slice(8,10))}</span>
      {primary&&<span className="calendar-cell-title">{continued?"↳ ":""}{primary.title||DAY_TYPES.find(t=>t.value===primary.day_type)?.label}</span>}
      {entries.length>1&&<span className="calendar-cell-more">+{entries.length-1} more</span>}
    </button>;
  })}</div></div></section><section className="card admin-table-card"><div className="admin-card-title"><div><h3>Entries in {selectedMonth?monthLabel(selectedMonth):"this month"}</h3><p>Listed entries can be edited or removed here as well.</p></div></div><div className="table-wrap"><table className="admin-table"><thead><tr><th>Date</th><th>Type</th><th>Title</th><th>Semester</th><th>Working Day</th><th>Actions</th></tr></thead><tbody>{monthEntries.map(row=>{const start=String(row.calendar_date).slice(0,10);const end=row.end_date?String(row.end_date).slice(0,10):null;return <tr key={row.calendar_day_id}><td>{end&&end!==start?`${start} – ${end}`:start}</td><td>{DAY_TYPES.find(t=>t.value===row.day_type)?.label||row.day_type}</td><td>{row.title||"-"}</td><td>{row.semester_name||(row.semester_no?`Sem ${row.semester_no}`:"-")}</td><td>{row.is_working_day===false?"No":"Yes"}</td><td><div className="actions table-actions"><button type="button" className="secondary" disabled={!can("EDIT")} onClick={()=>edit(row)}>Edit</button><button type="button" className="danger" disabled={!can("DELETE")} onClick={()=>remove(row.calendar_day_id)}>Delete</button></div></td></tr>;})}{monthEntries.length===0&&<tr><td colSpan="6">No calendar entries for this month.</td></tr>}</tbody></table></div></section></div>;

  return <PermissionGuard permission="ACADEMIC_VIEW"><section className="builder-page"><div className="builder-hero"><div><p className="eyebrow">Academic planner</p><h2>Academic Calendar</h2><p>Mark holidays, working days, exam days, and milestones for each academic year.</p></div><div className="builder-stats"><div><span>Academic Year</span><strong>{academicYears.find(y=>String(y.academic_year_id)===String(selectedAcademicYearId))?.academic_year||"-"}</strong></div><div><span>Entries This Month</span><strong>{monthEntries.length}</strong></div><div><span>Working Days</span><strong>{workingDaysCount}</strong></div></div></div>{error&&<p className="error">{error}</p>}<div className="builder-layout">{sidePanel}{mainPanel}</div></section></PermissionGuard>;
}
