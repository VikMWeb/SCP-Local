(() => {
  const { api, $, toast, escapeHtml } = window.SCP;
  const draftKey = 'scp_pwa_lead_draft';
  const queueKey = 'scp_pwa_offline_queue';

  let services = [];

  function updateNetStatus(){
    const el = $('#netStatus');
    if (!el) return;
    if (navigator.onLine) {
      el.textContent = 'Онлайн';
      el.className = 'status-pill';
      flushQueue();
    } else {
      el.textContent = 'Офлайн';
      el.className = 'status-pill';
    }
  }

  async function loadConfig(){
    try {
      const cfg = await api.get('/api/public/config');
      document.documentElement.style.setProperty('--accent', cfg.brandColor || '#2563eb');
      $('#appName').textContent = cfg.appName || 'SCP';
      $('#appSub').textContent = `${cfg.organization || ''} • ${cfg.modules.join(' + ')}`;
      document.title = `${cfg.appName || 'SCP'} • PWA`;
    } catch (e) {
      console.warn(e);
    }
  }

  async function loadServices(){
    const host = $('#servicesList');
    host.innerHTML = '<div class="muted">Завантаження...</div>';
    try {
      services = await api.get('/api/public/services');
      renderServices();
      populateServiceSelect();
      localStorage.setItem('scp_cached_services', JSON.stringify(services));
    } catch (e) {
      const cached = localStorage.getItem('scp_cached_services');
      if (cached) {
        services = JSON.parse(cached);
        renderServices();
        populateServiceSelect();
        toast('Показано кешовані послуги (offline)', 'ok');
      } else {
        host.innerHTML = `<div class="alert err">Не вдалося завантажити послуги: ${escapeHtml(e.message)}</div>`;
      }
    }
  }

  function renderServices(){
    const host = $('#servicesList');
    if (!services.length) {
      host.innerHTML = '<div class="muted">Послуги ще не додані.</div>';
      return;
    }
    host.innerHTML = services.map(s => `
      <div class="item">
        <div class="item-top">
          <div>
            <div><strong>${escapeHtml(s.title)}</strong></div>
            <div class="muted">${escapeHtml(s.category || '')} ${s.durationMin ? '• ' + s.durationMin + ' хв' : ''}</div>
          </div>
          <div class="price">${Number(s.price || 0).toLocaleString('uk-UA')} ₴</div>
        </div>
        ${s.description ? `<div class="muted" style="margin-top:8px">${escapeHtml(s.description)}</div>` : ''}
      </div>
    `).join('');
  }

  function populateServiceSelect(){
    const sel = $('#leadServiceId');
    if (!sel) return;
    sel.innerHTML = '<option value="">-- Оберіть послугу --</option>' + services.map(s =>
      `<option value="${s.id}">${escapeHtml(s.title)} (${Number(s.price||0)} ₴)</option>`
    ).join('');
  }

  function saveDraft(){
    const data = getLeadFormData();
    localStorage.setItem(draftKey, JSON.stringify(data));
    $('#draftInfo').textContent = 'Чернетка збережена локально';
  }

  function restoreDraft(){
    const raw = localStorage.getItem(draftKey);
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      $('#leadName').value = d.name || '';
      $('#leadPhone').value = d.phone || '';
      $('#leadServiceId').value = d.serviceId || '';
      $('#leadNote').value = d.note || '';
      $('#draftInfo').textContent = 'Відновлено чернетку';
    } catch {}
  }

  function getLeadFormData(){
    return {
      name: $('#leadName').value.trim(),
      phone: $('#leadPhone').value.trim(),
      serviceId: $('#leadServiceId').value || '',
      note: $('#leadNote').value.trim()
    };
  }

  function clearLeadForm(clearDraft = true){
    $('#leadForm').reset();
    if (clearDraft) localStorage.removeItem(draftKey);
    $('#draftInfo').textContent = clearDraft ? 'Чернетку очищено' : '';
  }

  function getQueue(){
    try { return JSON.parse(localStorage.getItem(queueKey) || '[]'); } catch { return []; }
  }
  function setQueue(v){ localStorage.setItem(queueKey, JSON.stringify(v)); updateQueueBadge(); }
  function updateQueueBadge(){
    $('#queueCount').textContent = String(getQueue().length);
  }

  async function submitLead(data){
    return api.post('/api/public/lead', {
      ...data,
      serviceId: data.serviceId ? Number(data.serviceId) : null
    });
  }

  async function flushQueue(){
    if (!navigator.onLine) return;
    const q = getQueue();
    if (!q.length) return;
    const remain = [];
    let sent = 0;
    for (const item of q) {
      try {
        await submitLead(item.payload);
        sent++;
      } catch (e) {
        remain.push(item);
      }
    }
    setQueue(remain);
    if (sent) toast(`Синхронізовано заявок: ${sent}`);
  }

  async function onLeadSubmit(ev){
    ev.preventDefault();
    const data = getLeadFormData();
    if (!data.name || !data.phone) {
      toast('Заповніть ім’я та телефон', 'error');
      return;
    }

    if (!navigator.onLine) {
      const q = getQueue();
      q.push({ type: 'lead', payload: data, createdAt: new Date().toISOString() });
      setQueue(q);
      saveDraft();
      toast('Немає інтернету — заявка збережена в черзі', 'ok');
      clearLeadForm(false);
      return;
    }

    try {
      await submitLead(data);
      toast('Заявку надіслано ✅');
      clearLeadForm(true);
    } catch (e) {
      const q = getQueue();
      q.push({ type: 'lead', payload: data, createdAt: new Date().toISOString() });
      setQueue(q);
      toast(`Помилка відправки — збережено в черзі (${e.message})`, 'error');
    }
  }

  async function manualRefresh(){
    const btn = $('#btnRefreshOnline');
    btn.disabled = true;
    const label = btn.textContent;
    try {
      btn.textContent = 'Оновлення...';
      await loadConfig();
      await loadServices();
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        for (const name of cacheNames) {
          if (name.startsWith('scp-pwa-')) {
            const cache = await caches.open(name);
            await cache.addAll(['/','/index.html','/css/style.css','/js/common.js','/js/pwa.js']);
          }
        }
      }
      toast('Дані оновлено online');
    } finally {
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  async function registerSW(){
    if (!('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      $('#swStatus').textContent = reg.active ? 'Service Worker: активний' : 'Service Worker: зареєстровано';
    } catch (e) {
      $('#swStatus').textContent = `Service Worker: помилка (${e.message})`;
    }
  }

  function bind(){
    $('#leadForm').addEventListener('submit', onLeadSubmit);
    $('#leadForm').addEventListener('input', saveDraft);
    $('#btnSaveDraft').addEventListener('click', (e)=>{ e.preventDefault(); saveDraft(); toast('Чернетку збережено'); });
    $('#btnClearDraft').addEventListener('click', (e)=>{ e.preventDefault(); clearLeadForm(true); });
    $('#btnRefreshOnline').addEventListener('click', manualRefresh);
    window.addEventListener('online', updateNetStatus);
    window.addEventListener('offline', updateNetStatus);
  }

  async function init(){
    bind();
    updateNetStatus();
    updateQueueBadge();
    await registerSW();
    await loadConfig();
    await loadServices();
    restoreDraft();
    await flushQueue();
    $('#yearNow').textContent = new Date().getFullYear();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
