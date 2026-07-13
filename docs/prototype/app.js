/* ==========================================================================
   Workbit 原型共享脚本 · app.js
   - 外壳注入（侧边栏 + 顶栏，匹配真实产品 Sidebar.tsx）
   - 交互：Tab / 抽屉 / 模态 / Toast / 表单校验 / 9 态状态机 / 看板拖拽门禁
   ========================================================================== */

/* ---------- 任务 9 态（PRD §6.2，与 prototype.css 同源）---------- */
const TASK = {
  pending_approval:{label:'待审核',cls:'t-pending_approval'},
  unplanned:{label:'未排期',cls:'t-unplanned'},
  pending:{label:'待处理',cls:'t-pending'},
  in_progress:{label:'进行中',cls:'t-in_progress'},
  paused:{label:'已暂停',cls:'t-paused'},
  in_review:{label:'待验收',cls:'t-in_review'},
  completed:{label:'已完成',cls:'t-completed'},
  rejected:{label:'已驳回',cls:'t-rejected'},
  cancelled:{label:'已取消',cls:'t-cancelled'},
};
/* 允许的直接流转（看板拖拽 + 任务详情按钮门禁）*/
const FLOW = {
  pending_approval:[], unplanned:['pending'], pending:['in_progress'],
  in_progress:['paused','in_review'], paused:['in_progress'],
  in_review:['completed','rejected'], rejected:['in_progress'],
  completed:[], cancelled:[],
};
/* 流转需要的门禁弹窗（FR-TASK-009/010/011/013/026）*/
const FLOW_MODAL = {
  'in_progress>in_review':'modal-submit',     // 提交审核，填 actualHours
  'in_review>rejected':'modal-reject',        // 驳回，填 comment
  'in_progress>paused':'modal-pause',         // 暂停，填 pauseReason
};

/* ---------- 导航（真实 Sidebar.tsx 同构）---------- */
const NAV = [
  {key:'dashboard',label:'工作台',icon:'layout-dashboard',href:'dashboard.html',built:true},
  {key:'org',label:'组织架构',icon:'building-2',href:'org.html',built:true},
  {key:'projects',label:'项目',icon:'folder-kanban',href:'projects.html',built:true},
  {key:'approvals',label:'审批中心',icon:'clipboard-check',href:'approvals.html',built:true,badge:3},
  {key:'tasks',label:'任务',icon:'check-square',href:'tasks.html',built:true},
  {key:'calendar',label:'日历',icon:'calendar',href:'calendar.html',built:true},
  {key:'analytics',label:'复盘统计',icon:'bar-chart-3',href:'analytics.html',built:true},
  {key:'notifications',label:'通知',icon:'bell',href:'notifications.html',built:true,badge:5},
  {key:'settings',label:'设置',icon:'settings',href:'settings.html',built:true},
  {key:'logs',label:'操作日志',icon:'scroll-text',href:'logs.html',built:true},
];

/* ==========================================================================
   外壳注入
   ========================================================================== */
function renderShell(){
  const mount = document.getElementById('shell');
  if(!mount) return; // 登录页等无外壳页
  const page = document.body.dataset.page || '';
  const navHtml = NAV.map(n=>{
    const PAGE_TO_NAV={"project-board":'projects',"project-new":'projects',"project-stats":'projects',"project-settings":'projects',"projects-archived":'projects',"task-detail":'tasks',"task-new":'tasks',"approval-result":'approvals',"dept-detail":'org',"user-detail":'org',roles:'org',profile:'settings','settings-product-lines':'settings','settings-files':'settings',"analytics-personal":'analytics',"analytics-projects":'analytics',"analytics-project-detail":'analytics',"analytics-team":'analytics',"analytics-report-weekly":'analytics',"analytics-report-monthly":'analytics',"calendar-week":'calendar',"calendar-day":'calendar',"tasks-board":'tasks'};
    const active = n.key===page || PAGE_TO_NAV[page]===n.key;
    const cls = 'nav-item'+(active?' active':'')+(n.built?'':' nav-locked');
    const badge = n.bbadge!==undefined||n.badge ? `<span class="nav-badge">${n.badge}</span>` : '';
    return `<a href="${n.href}" class="${cls}" data-nav="${n.key}" data-built="${n.built}">
      <i data-lucide="${n.icon}" class="nav-icon"></i><span>${n.label}</span>${n.badge?`<span class="nav-badge">${n.badge}</span>`:''}
    </a>`;
  }).join('');
  mount.innerHTML = `
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">W</div>
        <div><div class="brand-name">Workbit</div><div class="brand-sub">团队任务，井然有序</div></div>
      </div>
      <nav class="nav">${navHtml}</nav>
      <div class="nav-foot">
        <div class="ava">王</div>
        <a href="profile.html" class="nm"><b>王部长</b><span>公司最高负责人</span></a>
        <a href="login.html" class="out">登出</a>
      </div>
    </aside>`;
  // 顶栏
  const tb = document.getElementById('topbar');
  if(tb){
    tb.className = 'topbar';
    const crumb = document.body.dataset.crumb || '';
    tb.innerHTML = `
      ${buildCrumb(crumb)}
      <div style="flex:1"></div>
      <div style="display:flex;align-items:center;gap:16px;margin-right:16px">
        <a href="notifications.html" class="iconbtn" aria-label="通知"><i data-lucide="bell"></i><span class="dot"></span></a>
        <button class="iconbtn" onclick="toast('原型仅支持深色主题','info')" aria-label="主题"><i data-lucide="moon"></i></button>
      </div>
      <div class="search">
        <i data-lucide="search" style="width:14px;height:14px;color:var(--text-tertiary)"></i>
        <input placeholder="搜索项目、任务、人员" />
        <span class="kbd">/</span>
      </div>`;
  }
  // 锁定项点击 → toast
  mount.querySelectorAll('.nav-locked').forEach(a=>{
    a.addEventListener('click',e=>{e.preventDefault();toast('该页面不在本次原型覆盖范围','info','核心主链路已全量覆盖');});
  });
  lucide.createIcons();
}

/* ==========================================================================
   Toast
   ========================================================================== */
function toast(msg,type='info',sub=''){
  let wrap=document.querySelector('.toast-wrap');
  if(!wrap){wrap=document.createElement('div');wrap.className='toast-wrap';document.body.appendChild(wrap);}
  const icon={success:'check-circle-2',warning:'alert-triangle',danger:'x-circle',info:'info'}[type]||'info';
  const el=document.createElement('div');
  el.className='toast '+type;
  el.innerHTML=`<i data-lucide="${icon}" class="ti-icon"></i><div class="ti-body">${msg}${sub?`<div class="ti-sub">${sub}</div>`:''}</div>`;
  wrap.appendChild(el);
  lucide.createIcons();
  const t=type==='danger'||type==='warning'?5000:3000;
  setTimeout(()=>{el.style.opacity='0';el.style.transform='translateX(16px)';el.style.transition='all .25s';setTimeout(()=>el.remove(),250);},t);
}

/* ==========================================================================
   模态 / 抽屉
   ========================================================================== */

/* 面包屑：仅多级页面显示，每级可点击 */
function buildCrumb(crumb) {
  if (!crumb || !crumb.includes(' / ')) return '';
  var parts = crumb.split(' / ');
  var map = {
    '工作台':'dashboard.html','项目':'projects.html','任务':'tasks.html',
    '组织架构':'org.html','审批中心':'approvals.html','设置':'settings.html',
    '日历':'calendar.html','复盘统计':'analytics.html','操作日志':'logs.html',
    '通知':'notifications.html','个人资料':'profile.html','文件管理':'settings-files.html',
    '产品线':'settings-product-lines.html','归档':'projects-archived.html',
    'SBP':'project-board.html','DID':'approval-result.html'
  };
  var html = '<div class="crumb">';
  parts.forEach(function(p,i) {
    if (i > 0) html += '<i data-lucide="chevron-right" class="crumb-chev"></i>';
    var href = map[p] || '#';
    if (href !== '#' || i === parts.length - 1) {
      html += '<a href="' + href + '" class="crumb-link">' + p + '</a>';
    } else {
      html += '<a href="' + href + '" class="crumb-link">' + p + '</a>';
    }
  });
  html += '</div>';
  return html;
}

function openModal(id){const m=document.getElementById(id);if(!m)return;m.classList.add('open');document.getElementById('overlay')?.classList.add('open');setTimeout(()=>{const f=m.querySelector('input,textarea');f&&f.focus();},100);}
function closeModal(id){const m=document.getElementById(id);if(!m)return;m.classList.remove('open');document.querySelectorAll('.overlay.open').forEach(o=>o.classList.remove('open'));}
function openDrawer(id){const d=document.getElementById(id);if(!d)return;d.classList.add('open');document.getElementById('overlay')?.classList.add('open');}
function closeDrawer(id){const d=document.getElementById(id);if(!d)return;d.classList.remove('open');document.querySelectorAll('.overlay.open').forEach(o=>o.classList.remove('open'));}

function setupOverlays(){
  document.querySelectorAll('.overlay').forEach(o=>{
    o.addEventListener('click',()=>{
      document.querySelectorAll('.modal.open,.drawer.open').forEach(e=>e.classList.remove('open'));
      o.classList.remove('open');
    });
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){document.querySelectorAll('.modal.open,.drawer.open').forEach(e=>e.classList.remove('open'));document.querySelectorAll('.overlay.open').forEach(o=>o.classList.remove('open'));}
  });
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>{
    const m=b.closest('.modal,.drawer');if(m){m.classList.remove('open');document.querySelectorAll('.overlay.open').forEach(o=>o.classList.remove('open'));}
  }));
}

/* ==========================================================================
   Tab 切换
   ========================================================================== */
function setupTabs(){
  document.querySelectorAll('[data-tab-group]').forEach(group=>{
    const g=group.dataset.tabGroup;
    group.querySelectorAll('.tab').forEach(tab=>{
      tab.addEventListener('click',()=>{
        const target=tab.dataset.tab;
        group.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
        tab.classList.add('active');
        document.querySelectorAll(`[data-tab-content][data-group="${g}"]`).forEach(c=>{
          c.classList.toggle('hide',c.dataset.tabContent!==target);
        });
      });
    });
  });
}

/* ==========================================================================
   表单校验（失焦 + 提交）
   ========================================================================== */
function setupForms(){
  // 失焦校验
  document.querySelectorAll('[data-validate]').forEach(input=>{
    input.addEventListener('blur',()=>validateField(input));
    input.addEventListener('input',()=>{if(input.closest('.field.error'))validateField(input);});
  });
}
function validateField(input){
  const f=input.closest('.field');if(!f)return true;
  const rule=input.dataset.validate;
  const v=input.value.trim();
  let err='';
  if(rule.includes('req')&&!v)err='必填项';
  else if(rule.includes('email')&&v&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))err='邮箱格式不正确';
  else if(rule.includes('min')&&!v)err='必填项';
  else if(rule.includes('hours')&&v&&(!/^\d+(\.\d+)?$/.test(v)||parseFloat(v)<=0))err='工时需大于 0';
  f.classList.toggle('error',!!err);
  const et=f.querySelector('.error-text');if(et)et.textContent=err;
  return !err;
}
function validateForm(form){
  let ok=true;
  form.querySelectorAll('[data-validate]').forEach(i=>{if(!validateField(i))ok=false;});
  return ok;
}

/* ==========================================================================
   任务状态机（任务详情页）
   ========================================================================== */
function setTaskStatus(next,opts={}){
  const tag=document.getElementById('task-status-tag');
  if(!tag){return;}
  // 更新状态标签
  tag.className='tag '+TASK[next].cls+'';
  tag.innerHTML=`<span class="dot"></span>${TASK[next].label}`;
  // 更新看板列归属（面包屑等）
  document.querySelectorAll('[data-task-status]').forEach(el=>{el.dataset.taskStatus=next;});
  // 切换操作按钮组
  document.querySelectorAll('[data-actions]').forEach(g=>g.classList.add('hide'));
  const act=document.querySelector(`[data-actions="${next}"]`);
  if(act)act.classList.remove('hide');
  // 进度日志追加
  if(opts.log)appendProgressLog(opts.log);
  toast('任务状态已更新：'+TASK[next].label,'success');
}
function appendProgressLog(text){
  const log=document.getElementById('progress-log');
  if(!log)return;
  const item=document.createElement('div');
  item.className='tl-item accent';
  item.innerHTML=`<div class="tl-dot"></div><div class="tl-body"><div class="tl-text">${text}</div><div class="tl-time">刚刚 · 王部长</div></div>`;
  log.prepend(item);
}

/* ==========================================================================
   看板拖拽门禁（FR-TASK-015）
   ========================================================================== */
function setupBoard(){
  const board=document.querySelector('.board');
  if(!board)return;
  let dragEl=null,fromStatus=null;
  board.querySelectorAll('.task-card').forEach(card=>{
    card.setAttribute('draggable','true');
    card.addEventListener('dragstart',e=>{
      dragEl=card;fromStatus=card.dataset.status;
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed='move';
    });
    card.addEventListener('dragend',()=>{card.classList.remove('dragging');board.querySelectorAll('.col').forEach(c=>c.classList.remove('drop-target'));});
    card.addEventListener('click',e=>{
      if(!e.target.closest('button'))window.location.href='task-detail.html';
    });
  });
  board.querySelectorAll('.col').forEach(col=>{
    const toStatus=col.dataset.col;
    col.addEventListener('dragover',e=>{
      e.preventDefault();
      if(fromStatus&&toStatus&&(FLOW[fromStatus]||[]).includes(toStatus))col.classList.add('drop-target');
    });
    col.addEventListener('dragleave',()=>col.classList.remove('drop-target'));
    col.addEventListener('drop',e=>{
      e.preventDefault();col.classList.remove('drop-target');
      if(!dragEl||!fromStatus)return;
      const key=fromStatus+'>'+toStatus;
      // 非法流转
      if(!(FLOW[fromStatus]||[]).includes(toStatus)){
        toast('不允许此状态流转','danger',illegalReason(fromStatus,toStatus));
        return;
      }
      // 需要门禁弹窗
      if(FLOW_MODAL[key]){
        // 暂存待确认
        window._pendingMove={card:dragEl,toCol:col,toStatus};
        openModal(FLOW_MODAL[key]);
        return;
      }
      moveCard(dragEl,col,toStatus);
      toast(`已流转至「${TASK[toStatus].label}」`,'success');
    });
  });
}
function moveCard(card,col,toStatus){
  col.querySelector('.col-body').appendChild(card);
  card.dataset.status=toStatus;
  // 更新卡内状态点/标签
  const st=card.querySelector('[data-card-status]');
  if(st){st.className='tag '+TASK[toStatus].cls;st.innerHTML=`<span class="dot"></span>${TASK[toStatus].label}`;}
  // 列计数
  refreshColCounts();
}
function refreshColCounts(){
  document.querySelectorAll('.col').forEach(col=>{
    const n=col.querySelectorAll('.task-card').length;
    const c=col.querySelector('.cnt');if(c)c.textContent=n;
  });
}
function illegalReason(from,to){
  if(to==='completed')return '需先「提交审核」并通过验收，不能直接流转到已完成';
  if(to==='in_review'&&from!=='in_progress')return '只能从「进行中」提交审核';
  if(from==='in_review'&&to==='cancelled')return '审核中任务不可直接取消';
  if(from==='completed'||from==='cancelled')return '终态任务不可流转';
  if(from==='paused'&&to!=='in_progress')return '暂停中需先恢复再流转';
  return '该状态转换不被业务规则允许';
}
// 弹窗确认后执行拖拽流转
function confirmBoardMove(modalId){
  const m=document.getElementById(modalId);
  const req=m?.querySelector('[data-req]');
  if(req&&!req.value.trim()){toast('请填写'+(req.dataset.req||'必填项'),'warning');req.focus();return;}
  closeModal(modalId);
  const pm=window._pendingMove;if(!pm)return;
  moveCard(pm.card,pm.toCol,pm.toStatus);
  toast(`已流转至「${TASK[pm.toStatus].label}」`,'success');
  window._pendingMove=null;
}

/* ==========================================================================
   页面特定：登录 / 新建项目提交
   ========================================================================== */
function setupLoginPage(){
  const form=document.getElementById('login-form');
  if(!form)return;
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!validateForm(form))return;
    const btn=form.querySelector('button[type=submit]');
    btn.disabled=true;btn.innerHTML='<i data-lucide="loader-2" class="icon" style="animation:spin .8s linear infinite"></i>登录中...';
    lucide.createIcons();
    setTimeout(()=>{window.location.href='dashboard.html';},900);
  });
}
function setupProjectNew(){
  const form=document.getElementById('project-new-form');
  if(!form)return;
  form.addEventListener('submit',e=>{
    e.preventDefault();
    if(!validateForm(form))return;
    toast('项目已提交，待三级审批','success','L1 部门负责人 → L2 上级 → L3 公司最高负责人');
    setTimeout(()=>window.location.href='approval-result.html',1200);
  });
}

/* ==========================================================================
   全局初始化
   ========================================================================== */
document.addEventListener('DOMContentLoaded',()=>{
  renderShell();
  setupOverlays();
  setupTabs();
  setupForms();
  setupBoard();
  setupLoginPage();
  setupProjectNew();
  /* 顶栏分割线：滚动时显示 */
  window.addEventListener('scroll',()=>{
    const tb=document.querySelector('.topbar');
    if(tb)tb.classList.toggle('scrolled',window.scrollY>0);
  },{passive:true});
  if(window.lucide)lucide.createIcons();
});

// 通用：按钮 loading 提交（审批通过/驳回等）
function submitApprove(modalId){
  closeModal(modalId);
  toast('审批已通过','success','已通知发起人');
  setTimeout(()=>{if(document.querySelector('.board'))return;},0);
}
function submitReject(modalId){
  const m=document.getElementById(modalId);
  const reason=m?.querySelector('textarea,input')?.value?.trim();
  if(!reason){toast('请填写驳回原因','warning');openModal(modalId);return;}
  closeModal(modalId);
  toast('已驳回','warning','已通知发起人');
}

/* 任务详情：门禁弹窗确认 → 状态流转 */
function confirmTask(modalId,next,logTpl){
  const m=document.getElementById(modalId);
  const req=m?.querySelector('[data-req]');
  if(req&&!req.value.trim()){toast('请填写'+(req.dataset.req||'必填项'),'warning');req.focus();return;}
  const val=req?req.value.trim():'';
  closeModal(modalId);
  setTaskStatus(next,{log:logTpl.replace('{v}',val)});
}
/* 任务详情：记录工时（不改状态，仅追加进度日志 + 累计实际）*/
function confirmLogTime(modalId){
  const m=document.getElementById(modalId);
  const hours=m?.querySelector('#pf-hours');
  const note=m?.querySelector('#pf-note');
  const h=parseFloat(hours?.value);
  if(!h||h<=0){toast('工时需大于 0','warning');hours?.focus();return;}
  const n=note?.value.trim()||'记录工时';
  appendProgressLog('刘洋 记录工时 '+h+'h：'+n);
  if(hours)hours.value='';if(note)note.value='';
  closeModal(modalId);
  toast('工时已记录','success');
}
