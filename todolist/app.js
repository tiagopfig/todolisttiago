// app.js - protótipo funcional (localStorage)
(() => {
  // ---------- Helpers ----------
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));

  const pages = {
    login: $('#page-login'),
    register: $('#page-register'),
    home: $('#page-home'),
    detail: $('#page-detail'),
    edit: $('#page-edit'),
    progress: $('#page-progress')
  };

  const STORAGE = { USERS: 'td_users_v1', TASKS: 'td_tasks_v1', SESSION: 'td_session_v1' };
  const uid = () => 't' + Math.random().toString(36).slice(2,9);

  // ---------- State ----------
  let users = JSON.parse(localStorage.getItem(STORAGE.USERS) || '[]');
  let tasks = JSON.parse(localStorage.getItem(STORAGE.TASKS) || '[]');
  let session = JSON.parse(localStorage.getItem(STORAGE.SESSION) || 'null');

  // ---------- UI elements ----------
  const loginUser = $('#login-username'), loginPass = $('#login-password'), btnLogin = $('#btn-login'), btnGoRegister = $('#btn-go-register');
  const regEmail = $('#reg-email'), regUser = $('#reg-username'), regPass = $('#reg-password'), regPass2 = $('#reg-password2'), btnRegister = $('#btn-register'), btnRegCancel = $('#btn-register-cancel');

  const homeUserDisplay = $('#home-username'), profileImg = $('#profile-img');
  const taskList = $('#task-list'), btnCreate = $('#btn-create');

  const pageDetail = pages.detail;
  const detailTitle = $('#detail-title'), detailDesc = $('#detail-desc'), detailPrio = $('#detail-prio'), detailDone = $('#detail-done'), detailOwner = $('#detail-owner'), detailBio = $('#detail-bio');
  const btnEditFromDetail = $('#btn-edit-from-detail'), btnDelete = $('#btn-delete'), detailBack = $('#detail-back');

  const editTitle = $('#task-title'), editDesc = $('#task-desc'), editDate = $('#task-datetime'), btnSaveTask = $('#btn-save-task'), btnCancelTask = $('#btn-cancel-task');
  const prioBtns = $$('.prio-btn');

  const progressFill = $('#progress-fill'), progressText = $('#progress-text'), doneList = $('#done-list'), todoList = $('#todo-list'), progressBack = $('#progress-back');

  // filters
  const btnFilterStatus = $('#btn-filter-status');
  const filterChips = {
    all: $('#filter-prio-all'),
    high: $('#filter-prio-high'),
    med: $('#filter-prio-med'),
    low: $('#filter-prio-low')
  };
  let statusFilter = 'todo'; // todo or all or done
  let prioFilter = 'all';

  // local selected
  let editingId = null;
  let currentDetailId = null;

  // ---------- Storage utils ----------
  function saveAll(){
    localStorage.setItem(STORAGE.USERS, JSON.stringify(users));
    localStorage.setItem(STORAGE.TASKS, JSON.stringify(tasks));
    localStorage.setItem(STORAGE.SESSION, JSON.stringify(session));
  }

  // ---------- Navigation ----------
  function show(page){
    Object.values(pages).forEach(p => p.classList.add('hidden'));
    page.classList.remove('hidden');
  }

  // ---------- Auth ----------
  function login(username, pass){
    const u = users.find(x => x.username === username && x.password === pass);
    if(!u) return false;
    session = { userId: u.id };
    saveAll();
    return true;
  }
  function logout(){
    session = null;
    saveAll();
  }

  // ---------- Render tasks ----------
  function renderTasks(){
    taskList.innerHTML = '';
    const currentUser = getCurrentUser();
    const filtered = tasks.filter(t => t.ownerId === currentUser.id)
      .filter(t => {
        if(statusFilter === 'todo') return !t.done;
        if(statusFilter === 'done') return !!t.done;
        return true;
      })
      .filter(t => {
        if(prioFilter === 'all') return true;
        return t.prio === prioFilter;
      })
      .sort((a,b) => (a.done?1:0) - (b.done?1:0) );

    if(filtered.length === 0){
      taskList.innerHTML = `<div class="card"><p style="color:var(--muted)">Nenhuma tarefa encontrada.</p></div>`;
      return;
    }

    filtered.forEach(t => {
      const el = document.createElement('div');
      el.className = 'task-item';
      el.dataset.id = t.id;
      el.innerHTML = `
        <div class="task-left">
          <div class="avatar">${t.prio==='alta'?'🔥':t.prio==='media'?'⚡':'⭐'}</div>
          <div>
            <div class="task-title">${t.title}</div>
            <div class="task-meta">${t.datetime? new Date(t.datetime).toLocaleString() : ''}</div>
          </div>
        </div>
        <div style="text-align:right">
          <div style="font-size:14px;color:${t.done?'green':'var(--muted)'}">${t.done? 'Concluída' : 'Pendente'}</div>
        </div>
      `;
      // click handlers: open detail on long press, quick toggle on click
      attachLongPress(el, () => openDetail(t.id));

      el.addEventListener('click', (e) => {
        // quick toggle done on short click
        if(e.detail === 1){ // single click
          t.done = !t.done;
          saveAll();
          renderTasks();
        }
      });

      taskList.appendChild(el);
    });
  }

  // ---------- Long press utility ----------
  function attachLongPress(node, callback){
    let timer = null;
    let moved = false;
    const start = (e) => {
      moved = false;
      timer = setTimeout(()=> {
        callback();
        timer = null;
      }, 600);
    };
    const end = () => { if(timer) { clearTimeout(timer); timer = null; } };
    node.addEventListener('mousedown', start);
    node.addEventListener('touchstart', start);
    node.addEventListener('mouseup', end);
    node.addEventListener('mouseleave', end);
    node.addEventListener('touchend', end);
    node.addEventListener('touchmove', ()=> { moved=true; if(timer){clearTimeout(timer);timer=null;} });
  }

  // ---------- Detail ----------
  function openDetail(id){
    currentDetailId = id;
    const t = tasks.find(x => x.id === id);
    const user = getCurrentUser();
    detailTitle.textContent = t.title;
    detailDesc.textContent = t.desc || '-';
    detailPrio.textContent = t.prio || 'baixa';
    detailDone.checked = !!t.done;
    detailOwner.textContent = user.username;
    detailBio.textContent = user.email || '';
    show(pages.detail);
  }

  detailBack.addEventListener('click', ()=> show(pages.home));
  detailDone.addEventListener('change', () => {
    const t = tasks.find(x => x.id === currentDetailId);
    t.done = detailDone.checked;
    saveAll();
    renderTasks();
  });
  btnEditFromDetail.addEventListener('click', () => {
    editingId = currentDetailId;
    const t = tasks.find(x => x.id === editingId);
    editTitle.value = t.title;
    editDesc.value = t.desc;
    editDate.value = t.datetime || '';
    prioBtns.forEach(b => b.classList.toggle('active', b.dataset.prio === t.prio));
    show(pages.edit);
  });
  btnDelete.addEventListener('click', () => {
    if(!confirm('Excluir tarefa?')) return;
    tasks = tasks.filter(x => x.id !== currentDetailId);
    saveAll();
    show(pages.home);
    renderTasks();
  });

  // ---------- Create / Edit ----------
  btnCreate.addEventListener('click', ()=> {
    editingId = null;
    editTitle.value = '';
    editDesc.value = '';
    editDate.value = '';
    prioBtns.forEach(b => b.classList.remove('active'));
    show(pages.edit);
  });

  prioBtns.forEach(b => {
    b.addEventListener('click', () => {
      prioBtns.forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  btnSaveTask.addEventListener('click', () => {
    const title = editTitle.value.trim();
    if(!title){ alert('Título obrigatório'); return; }
    const desc = editDesc.value.trim();
    const datetime = editDate.value || null;
    const prioBtn = prioBtns.find(b => b.classList.contains('active'));
    const prio = prioBtn ? prioBtn.dataset.prio : 'baixa';
    const user = getCurrentUser();
    if(editingId){
      const t = tasks.find(x => x.id === editingId);
      t.title = title; t.desc = desc; t.datetime = datetime; t.prio = prio;
    } else {
      tasks.push({
        id: uid(), ownerId: user.id, title, desc, datetime, prio, done: false, createdAt: Date.now()
      });
    }
    saveAll();
    show(pages.home);
    renderTasks();
  });

  btnCancelTask.addEventListener('click', ()=> show(pages.home));

  // ---------- Filters UI ----------
  btnFilterStatus.addEventListener('click', () => {
    if(statusFilter === 'todo'){ statusFilter = 'done'; btnFilterStatus.textContent = 'FEITO'; }
    else if(statusFilter === 'done'){ statusFilter = 'all'; btnFilterStatus.textContent = 'TODAS'; }
    else { statusFilter = 'todo'; btnFilterStatus.textContent = 'A FAZER'; }
    renderTasks();
  });

  filterChips.high.addEventListener('click', ()=> setPrioFilter('high'));
  filterChips.med.addEventListener('click', ()=> setPrioFilter('med'));
  filterChips.low.addEventListener('click', ()=> setPrioFilter('low'));
  filterChips.all.addEventListener('click', ()=> setPrioFilter('all'));

  function setPrioFilter(v){
    prioFilter = (v === 'high' ? 'alta' : v === 'med' ? 'media' : v === 'low' ? 'baixa' : 'all');
    Object.values(filterChips).forEach(c => c.classList.remove('active'));
    if(v==='high') filterChips.high.classList.add('active');
    if(v==='med') filterChips.med.classList.add('active');
    if(v==='low') filterChips.low.classList.add('active');
    if(v==='all') filterChips.all.classList.add('active');
    renderTasks();
  }

  // ---------- Progress ----------
  function showProgress(){
    const user = getCurrentUser();
    const userTasks = tasks.filter(t => t.ownerId === user.id);
    const done = userTasks.filter(t=>t.done).length;
    const total = userTasks.length || 1;
    const pct = Math.round((done/total)*100);
    progressFill.style.width = pct + '%';
    progressText.textContent = `${done} / ${total} tarefas concluídas (${pct}%)`;

    doneList.innerHTML = ''; todoList.innerHTML = '';
    userTasks.filter(t=>t.done).forEach(t => {
      const li = document.createElement('li'); li.textContent = t.title; doneList.appendChild(li);
    });
    userTasks.filter(t=>!t.done).forEach(t => {
      const li = document.createElement('li'); li.textContent = t.title; todoList.appendChild(li);
    });

    show(pages.progress);
  }
  progressBack.addEventListener('click', ()=> show(pages.home));

  // ---------- Auth UI wiring ----------
  btnGoRegister.addEventListener('click', ()=> show(pages.register));
  btnRegCancel.addEventListener('click', ()=> show(pages.login));

  btnRegister.addEventListener('click', ()=> {
    const email = regEmail.value.trim();
    const username = regUser.value.trim();
    const p1 = regPass.value, p2 = regPass2.value;
    if(!username || !p1){ alert('Preencha usuário e senha'); return; }
    if(p1 !== p2){ alert('Senhas diferentes'); return; }
    if(users.find(u=>u.username === username)){ alert('Usuário já existe'); return; }
    const newUser = { id: uid(), username, password: p1, email };
    users.push(newUser); saveAll();
    alert('Cadastro realizado. Faça login.');
    regEmail.value=''; regUser.value=''; regPass.value=''; regPass2.value='';
    show(pages.login);
  });

  btnLogin.addEventListener('click', ()=> {
    const user = loginUser.value.trim(), pass = loginPass.value;
    if(!user || !pass){ alert('Preencha usuário e senha'); return; }
    if(login(user, pass)){
      setupHome();
      show(pages.home);
    } else alert('Credenciais inválidas');
  });

  // ---------- Helper user getters ----------
  function getCurrentUser(){
    if(!session) return null;
    return users.find(u=>u.id === session.userId);
  }

  function setupHome(){
    const user = getCurrentUser();
    if(!user) { show(pages.login); return; }
    homeUserDisplay.textContent = user.username;
    profileImg.src = `https://api.dicebear.com/6.x/identicon/svg?seed=${encodeURIComponent(user.username)}&backgroundType=gradientLinear`;
  }

  profileImg.addEventListener('click', showProgress);

  // ---------- Detail open by id helper ----------
  function openDetailById(id){
    openDetail(id);
  }

  // ---------- Profile quick demo seeded data (if no users) ----------
  if(users.length === 0){
    const demo = { id: uid(), username: 'admin', password: '1234', email: 'admin@demo' };
    users.push(demo);
    tasks.push(
      { id: uid(), ownerId: demo.id, title: 'Tarefa inicial', desc: 'Exemplo', datetime: null, prio:'media', done:false, createdAt: Date.now() },
      { id: uid(), ownerId: demo.id, title: 'Tarefa concluída', desc: 'Feita', datetime: null, prio:'baixa', done:true, createdAt: Date.now() }
    );
    saveAll();
  }

  // ---------- On load: if there is session -> go home ----------
  window.addEventListener('load', () => {
    if(session){
      setupHome();
      renderTasks();
      show(pages.home);
    } else {
      show(pages.login);
    }
  });

  // expose for console debugging
  window.__td = { users, tasks, saveAll, openDetailById };

})();
