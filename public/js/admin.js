(() => {
  const { api, $, $all, toast, fmtDate, escapeHtml } = window.SCP;
  let state = null;

  const collections = {
    services: ['id','title','category','price','durationMin','active'],
    leads: ['id','name','phone','source','serviceId','status','createdAt'],
    clients: ['id','name','phone','email','tags','totalSpent','createdAt'],
    crmTasks: ['id','title','dueDate','status','assignee'],
    products: ['id','sku','title','price','stock','active'],
    sales: ['id','clientName','items','total','createdAt'],
    projects: ['id','title','clientName','status','dueDate','progress'],
    projectTasks: ['id','projectId','title','status','assignee'],
    appointments: ['id','clientName','serviceId','date','time','status']
  };

  function bindTabs(){
    $all('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        $all('.tab-btn').forEach(b => b.classList.remove('active'));
        $all('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        $('#' + btn.dataset.tab).classList.add('active');
      });
    });
  }

  function setHeaderMeta(){
    if (!state) return;
    $('#adminAppName').textContent = state.meta.appName || 'SCP';
    $('#adminSub').textContent = `${state.meta.organization || ''} • updated ${fmtDate(state.meta.updatedAt)}`;
    document.title = `${state.meta.appName || 'SCP'} • Admin`;
    document.documentElement.style.setProperty('--accent', state.meta.brandColor || '#2563eb');
  }

  function renderKPIs(){
    const t = state.totals;
    $('#kpiServices').textContent = t.services;
    $('#kpiLeads').textContent = t.leads;
    $('#kpiClients').textContent = t.clients;
    $('#kpiRevenue').textContent = Number(t.revenue).toLocaleString('uk-UA') + ' ₴';
    $('#kpiProducts').textContent = t.products;
    $('#kpiProjects').textContent = t.projects;
    $('#healthStatus').textContent = navigator.onLine ? 'Онлайн' : 'Офлайн';
  }

  function cellValue(v, key){
    if (Array.isArray(v)) return escapeHtml(JSON.stringify(v));
    if (typeof v === 'boolean') return v ? 'Так' : 'Ні';
    if (v == null) return '';
    if (String(key).toLowerCase().includes('date') || String(key).toLowerCase().includes('createdat')) return escapeHtml(fmtDate(v));
    return escapeHtml(String(v));
  }

  function makeTable(collection, rows){
    const cols = collections[collection] || Object.keys(rows[0] || {});
    const head = cols.map(c => `<th>${escapeHtml(c)}</th>`).join('') + '<th>Дії</th>';
    const body = rows.map(r => `
      <tr>
        ${cols.map(c => `<td>${cellValue(r[c], c)}</td>`).join('')}
        <td><button class="btn ghost" data-del="${collection}" data-id="${r.id}">Видалити</button></td>
      </tr>
    `).join('');
    return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body || '<tr><td colspan="99" class="muted">Немає записів</td></tr>'}</tbody></table></div>`;
  }

  function renderTables(){
    $('#tableServices').innerHTML = makeTable('services', state.data.services);
    $('#tableLeads').innerHTML = makeTable('leads', state.data.leads);
    $('#tableClients').innerHTML = makeTable('clients', state.data.clients);
    $('#tableCrmTasks').innerHTML = makeTable('crmTasks', state.data.crmTasks);
    $('#tableProducts').innerHTML = makeTable('products', state.data.products);
    $('#tableSales').innerHTML = makeTable('sales', state.data.sales.map(s => ({ ...s, items: (s.items||[]).map(i=>`${i.productId}x${i.qty}`).join(', ') })));
    $('#tableProjects').innerHTML = makeTable('projects', state.data.projects);
    $('#tableProjectTasks').innerHTML = makeTable('projectTasks', state.data.projectTasks);
    $('#tableAppointments').innerHTML = makeTable('appointments', state.data.appointments);
    $('#tableOfflineLog').innerHTML = makeTable('offlineQueueLog', state.data.offlineQueueLog || []);

    $all('[data-del]').forEach(btn => btn.addEventListener('click', onDelete));
  }

  function fillSelects(){
    const serviceOpts = state.data.services.map(s => `<option value="${s.id}">${escapeHtml(s.title)}</option>`).join('');
    $('#leadServiceIdAdmin').innerHTML = '<option value="">--</option>' + serviceOpts;
    $('#apptServiceId').innerHTML = '<option value="">--</option>' + serviceOpts;

    const productOpts = state.data.products.map(p => `<option value="${p.id}">${escapeHtml(p.title)} (${p.stock} шт)</option>`).join('');
    $('#saleProductId').innerHTML = '<option value="">--</option>' + productOpts;

    const projectOpts = state.data.projects.map(p => `<option value="${p.id}">${escapeHtml(p.title)}</option>`).join('');
    $('#projectTaskProjectId').innerHTML = '<option value="">--</option>' + projectOpts;

    $('#metaAppName').value = state.meta.appName || '';
    $('#metaOrg').value = state.meta.organization || '';
    $('#metaColor').value = state.meta.brandColor || '#2563eb';
  }

  function formData(form){
    const fd = new FormData(form);
    const data = {};
    for (const [k,v] of fd.entries()) data[k] = v;
    $all('input[type="checkbox"][name]', form).forEach(ch => data[ch.name] = ch.checked);
    return data;
  }

  async function submitGeneric(ev, collection, mapFn){
    ev.preventDefault();
    const form = ev.currentTarget;
    try {
      let data = formData(form);
      if (mapFn) data = mapFn(data);
      await api.post(`/api/admin/${collection}`, data);
      toast(`Додано: ${collection}`);
      form.reset();
      await reload();
    } catch (e) {
      toast(`Помилка: ${e.message}`, 'error');
    }
  }

  async function onDelete(ev){
    const btn = ev.currentTarget;
    const col = btn.dataset.del;
    const id = btn.dataset.id;
    if (!confirm(`Видалити запис ${col} #${id}?`)) return;
    try {
      await api.del(`/api/admin/${col}/${id}`);
      toast('Видалено');
      await reload();
    } catch (e) {
      toast(`Помилка видалення: ${e.message}`, 'error');
    }
  }

  function bindForms(){
    $('#formService').addEventListener('submit', e => submitGeneric(e, 'services', d => ({
      ...d,
      price: Number(d.price||0),
      durationMin: Number(d.durationMin||0),
      active: !!d.active
    })));

    $('#formLead').addEventListener('submit', e => submitGeneric(e, 'leads', d => ({
      ...d,
      serviceId: d.serviceId ? Number(d.serviceId) : null
    })));

    $('#formClient').addEventListener('submit', e => submitGeneric(e, 'clients', d => ({
      ...d,
      tags: (d.tags||'').split(',').map(s=>s.trim()).filter(Boolean),
      totalSpent: Number(d.totalSpent || 0)
    })));

    $('#formCrmTask').addEventListener('submit', e => submitGeneric(e, 'crmTasks'));

    $('#formProduct').addEventListener('submit', e => submitGeneric(e, 'products', d => ({
      ...d,
      price: Number(d.price||0),
      stock: Number(d.stock||0),
      active: !!d.active
    })));

    $('#formSale').addEventListener('submit', e => submitGeneric(e, 'sales', d => ({
      ...d,
      productId: Number(d.productId||0),
      qty: Number(d.qty||1)
    })));

    $('#formProject').addEventListener('submit', e => submitGeneric(e, 'projects', d => ({
      ...d,
      progress: Number(d.progress||0)
    })));

    $('#formProjectTask').addEventListener('submit', e => submitGeneric(e, 'projectTasks', d => ({
      ...d,
      projectId: Number(d.projectId || 0)
    })));

    $('#formAppointment').addEventListener('submit', e => submitGeneric(e, 'appointments', d => ({
      ...d,
      serviceId: d.serviceId ? Number(d.serviceId) : null
    })));

    $('#formMeta').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const data = formData(e.currentTarget);
        await api.patch('/api/admin/meta', { appName: data.appName, organization: data.organization, brandColor: data.brandColor });
        toast('Налаштування збережено');
        await reload();
      } catch (err) {
        toast(`Помилка: ${err.message}`, 'error');
      }
    });

    $('#btnResetDemo').addEventListener('click', async () => {
      if (!confirm('Скинути демо-дані до початкового стану?')) return;
      try {
        await api.post('/api/admin/reset-demo', {});
        toast('Демо-дані скинуто');
        await reload();
      } catch (e) {
        toast(`Помилка: ${e.message}`, 'error');
      }
    });

    $('#btnReload').addEventListener('click', reload);
  }

  async function reload(){
    $('#loadingState').classList.remove('hidden');
    try {
      state = await api.get('/api/admin/bootstrap');
      setHeaderMeta();
      renderKPIs();
      renderTables();
      fillSelects();
      $('#lastRefresh').textContent = fmtDate(new Date().toISOString());
      $('#loadingState').classList.add('hidden');
    } catch (e) {
      $('#loadingState').innerHTML = `<div class="alert err">Не вдалося завантажити адмін-панель: ${escapeHtml(e.message)}</div>`;
      throw e;
    }
  }

  function init(){
    bindTabs();
    bindForms();
    window.addEventListener('online', ()=>$('#healthStatus').textContent='Онлайн');
    window.addEventListener('offline', ()=>$('#healthStatus').textContent='Офлайн');
    reload().catch(console.error);
    $('#yearNow').textContent = new Date().getFullYear();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
