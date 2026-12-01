(() => {
  "use strict";
  const STORAGE_KEY = "duesoon.tasks.v1";
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const today = new Date();
  const isoDate = (date) => [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
  const parseDate = (value) => { const [y,m,d] = value.split("-").map(Number); return new Date(y,m-1,d); };
  const prettyDate = (value, options={month:"short",day:"numeric"}) => parseDate(value).toLocaleDateString(undefined,options);
  const uid = () => globalThis.crypto?.randomUUID?.() || "task-"+Date.now()+"-"+Math.random().toString(16).slice(2);
  let tasks = loadTasks();
  let currentView = "dashboard";
  let calendarCursor = new Date(today.getFullYear(),today.getMonth(),1);
  let selectedDate = isoDate(today);
  let toastTimer;

  function loadTasks() {
    try { const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(raw) ? raw.filter(validTask) : []; }
    catch { return []; }
  }
  function validTask(t) {
    return t && typeof t.id==="string" && typeof t.title==="string" && typeof t.dueDate==="string" && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate) && typeof t.priority==="string";
  }
  function persist() { localStorage.setItem(STORAGE_KEY,JSON.stringify(tasks)); }
  function escapeHTML(value) { return String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function notify(message) { const el=$("#toast"); el.textContent=message; el.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),2300); }
  function isDone(t) { return t.status==="done"; }
  function sorted(list) { return [...list].sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.title.localeCompare(b.title)); }
  function dayDistance(value) { const a=parseDate(value); const b=parseDate(isoDate(today)); return Math.round((a-b)/86400000); }
  function dueText(value) { const n=dayDistance(value); if(n===0)return "Due today"; if(n===1)return "Due tomorrow"; if(n<0)return Math.abs(n)+"d overdue"; return prettyDate(value); }
  function renderTask(t) {
    return `<article class="task-item ${isDone(t)?"completed":""}" data-task="${escapeHTML(t.id)}">
      <input class="task-check" type="checkbox" data-action="toggle" aria-label="Mark ${escapeHTML(t.title)} complete" ${isDone(t)?"checked":""}>
      <div class="task-main"><div class="task-title">${escapeHTML(t.title)}</div><div class="task-meta"><span>${escapeHTML(t.subject||"No subject")}</span><span>·</span><span>${escapeHTML(t.type||"Other")}</span>${t.notes?'<span>·</span><span>'+escapeHTML(t.notes)+'</span>':""}</div></div>
      <div class="task-side"><span class="priority ${escapeHTML(t.priority)}">${escapeHTML(t.priority)}</span><span class="due-label">${escapeHTML(dueText(t.dueDate))}</span><button class="text-btn" data-action="edit" aria-label="Edit task">Edit</button></div>
    </article>`;
  }
  function empty(message,sub="Add a task to get started.") { return `<div class="empty-state"><strong>${escapeHTML(message)}</strong>${escapeHTML(sub)}</div>`; }
  function renderDashboard() {
    const open=tasks.filter(t=>!isDone(t)), done=tasks.filter(isDone), week=open.filter(t=>dayDistance(t.dueDate)>=0&&dayDistance(t.dueDate)<=7);
    $("#stat-open").textContent=open.length; $("#stat-week").textContent=week.length; $("#stat-done").textContent=done.length;
    const pct=tasks.length?Math.round(done.length/tasks.length*100):0; $("#stat-progress").textContent=pct+"%"; $("#ring-label").textContent=pct+"%"; $("#progress-ring").style.background=`conic-gradient(var(--green) ${pct*3.6}deg,#e9eee7 0deg)`;
    $("#high-count").textContent=open.filter(t=>t.priority==="high").length; $("#medium-count").textContent=open.filter(t=>t.priority==="medium").length; $("#low-count").textContent=open.filter(t=>t.priority==="low").length;
    const upcoming=sorted(open).slice(0,5); $("#upcoming-list").innerHTML=upcoming.length?upcoming.map(renderTask).join(""):empty("You’re all caught up.","No open deadlines. Enjoy the breathing room.");
  }
  function renderAllTasks() {
    const q=$("#search-input").value.trim().toLowerCase(), status=$("#status-filter").value, priority=$("#priority-filter").value, type=$("#type-filter").value;
    const filtered=sorted(tasks).filter(t=>(status==="all"||(status==="done"&&isDone(t))||(status==="open"&&!isDone(t)))&&(priority==="all"||t.priority===priority)&&(type==="all"||t.type===type)&&[t.title,t.subject,t.notes,t.type].join(" ").toLowerCase().includes(q));
    $("#task-count").textContent=filtered.length; $("#all-tasks-list").innerHTML=filtered.length?filtered.map(renderTask).join(""):empty("No matching tasks.","Try changing your filters or add a new task.");
  }
  function renderCalendar() {
    const year=calendarCursor.getFullYear(), month=calendarCursor.getMonth(); $("#calendar-month").textContent=calendarCursor.toLocaleDateString(undefined,{month:"long",year:"numeric"});
    const first=new Date(year,month,1), start=new Date(year,month,1-first.getDay()), days=[];
    for(let i=0;i<42;i++){const d=new Date(start);d.setDate(start.getDate()+i);const key=isoDate(d), count=tasks.filter(t=>t.dueDate===key&&!isDone(t)).length;days.push(`<button class="day-cell ${d.getMonth()!==month?"muted":""} ${key===isoDate(today)?"today":""} ${key===selectedDate?"selected":""}" data-date="${key}"><span class="day-number">${d.getDate()}</span><span class="day-dots">${Array.from({length:Math.min(count,4)},()=>'<i class="day-dot"></i>').join("")}</span></button>`);}
    $("#calendar-days").innerHTML=days.join(""); $("#selected-date-title").textContent=prettyDate(selectedDate,{weekday:"long",month:"long",day:"numeric",year:"numeric"});
    const selected=sorted(tasks.filter(t=>t.dueDate===selectedDate)); $("#selected-day-tasks").innerHTML=selected.length?selected.map(renderTask).join(""):empty("Nothing due on this day.","A little open space in your schedule.");
  }
  function render() {
    renderDashboard(); renderAllTasks(); renderCalendar();
    const d=today.toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}); $("#today-label").textContent=d.toUpperCase(); $("#date-chip").textContent=d;
  }
  function setView(view) {
    currentView=view; $$(".view").forEach(el=>el.classList.add("hidden")); $("#"+view+"-view").classList.remove("hidden");
    $$(".nav-link").forEach(el=>el.classList.toggle("active",el.dataset.view===view));
    $("#page-title").textContent=({dashboard:"Overview",tasks:"All tasks",calendar:"Calendar"})[view];
  }
  function openDialog(task=null) {
    $("#task-form").reset(); $("#task-id").value=task?.id||""; $("#dialog-title").textContent=task?"Edit task":"Add a task";
    $("#task-title").value=task?.title||""; $("#task-subject").value=task?.subject||""; $("#task-date").value=task?.dueDate||isoDate(today);
    $("#task-type").value=task?.type||"Assignment"; $("#task-priority").value=task?.priority||"medium"; $("#task-notes").value=task?.notes||"";
    $("#task-dialog").showModal(); $("#task-title").focus();
  }
  function closeDialog(){ $("#task-dialog").close(); }
  function saveTask(event) {
    event.preventDefault(); const id=$("#task-id").value;
    const item={id:id||uid(),title:$("#task-title").value.trim(),subject:$("#task-subject").value.trim(),dueDate:$("#task-date").value,type:$("#task-type").value,priority:$("#task-priority").value,notes:$("#task-notes").value.trim(),status:tasks.find(t=>t.id===id)?.status||"open",updatedAt:new Date().toISOString()};
    if(!item.title||!item.dueDate)return;
    tasks=id?tasks.map(t=>t.id===id?item:t):[...tasks,item]; persist(); closeDialog(); render(); notify(id?"Task updated":"Task added");
  }
  function handleTaskAction(event) {
    const action=event.target.dataset.action; if(!action)return;
    const card=event.target.closest("[data-task]"); if(!card)return; const id=card.dataset.task, task=tasks.find(t=>t.id===id); if(!task)return;
    if(action==="toggle"){task.status=event.target.checked?"done":"open";persist();render();notify(task.status==="done"?"Nice work — task completed":"Task reopened");}
    if(action==="edit")openDialog(task);
  }
  function deleteTask(id) { tasks=tasks.filter(t=>t.id!==id);persist();render(); }
  function exportBackup() {
    const blob=new Blob([JSON.stringify({app:"DueSoon",version:1,exportedAt:new Date().toISOString(),tasks},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="duesoon-backup.json";a.click();URL.revokeObjectURL(url);notify("Backup downloaded");
  }
  async function importBackup(file) {
    try { const data=JSON.parse(await file.text()), incoming=Array.isArray(data)?data:data.tasks; if(!Array.isArray(incoming)||!incoming.every(validTask))throw new Error("Invalid backup"); const ids=new Set(tasks.map(t=>t.id)); const fresh=incoming.map(t=>({...t,id:ids.has(t.id)?uid():t.id})); tasks=[...tasks,...fresh];persist();render();notify(fresh.length+" tasks imported"); }
    catch { notify("Could not import: invalid backup file"); }
    finally { $("#import-input").value=""; }
  }
  function seedSamples() {
    if(tasks.length)return;
    const add=(offset,title,subject,type,priority,notes)=>{const d=new Date(today);d.setDate(d.getDate()+offset);return{id:uid(),title,subject,type,priority,notes,dueDate:isoDate(d),status:"open",sample:true};};
    tasks=[add(1,"Read chapter 4 and make notes","Biology","Reading","low","Focus on the key terms"),add(3,"Submit calculus problem set","Mathematics","Assignment","high","Complete questions 1–12"),add(5,"Prepare presentation outline","Communication","Project","medium","Draft the main sections"),add(8,"Revise for unit test","Physics","Exam","high","Review class notes and examples")];persist();
  }

  $("#add-task-btn").addEventListener("click",()=>openDialog());
  $("#task-form").addEventListener("submit",saveTask); $("#close-dialog").addEventListener("click",closeDialog); $("#cancel-dialog").addEventListener("click",closeDialog);
  $("#task-dialog").addEventListener("click",e=>{if(e.target===$("#task-dialog"))closeDialog();});
  $$(".nav-link").forEach(el=>el.addEventListener("click",()=>setView(el.dataset.view)));
  $$("[data-go]").forEach(el=>el.addEventListener("click",()=>setView(el.dataset.go)));
  $("#upcoming-list").addEventListener("click",handleTaskAction); $("#all-tasks-list").addEventListener("click",handleTaskAction); $("#selected-day-tasks").addEventListener("click",handleTaskAction);
  ["search-input","status-filter","priority-filter","type-filter"].forEach(id=>$("#"+id).addEventListener(id==="search-input"?"input":"change",renderAllTasks));
  $("#prev-month").addEventListener("click",()=>{calendarCursor.setMonth(calendarCursor.getMonth()-1);renderCalendar();});
  $("#next-month").addEventListener("click",()=>{calendarCursor.setMonth(calendarCursor.getMonth()+1);renderCalendar();});
  $("#calendar-days").addEventListener("click",e=>{const btn=e.target.closest("[data-date]");if(!btn)return;selectedDate=btn.dataset.date;calendarCursor=parseDate(selectedDate);renderCalendar();});
  $("#export-btn").addEventListener("click",exportBackup); $("#import-input").addEventListener("change",e=>{if(e.target.files[0])importBackup(e.target.files[0]);});
  $("#clear-demo-btn").addEventListener("click",()=>{const before=tasks.length;tasks=tasks.filter(t=>!t.sample);persist();render();notify((before-tasks.length)+" sample tasks removed");});
  seedSamples(); render(); setView("dashboard");
})();