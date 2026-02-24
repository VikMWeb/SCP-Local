window.SCP = (() => {
  const api = {
    async get(url){
      const r = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (!r.ok) throw new Error((await safeJson(r)).error || `HTTP ${r.status}`);
      return r.json();
    },
    async post(url, data){
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept':'application/json' }, body: JSON.stringify(data || {}) });
      if (!r.ok) throw new Error((await safeJson(r)).error || `HTTP ${r.status}`);
      return r.json();
    },
    async patch(url, data){
      const r = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Accept':'application/json' }, body: JSON.stringify(data || {}) });
      if (!r.ok) throw new Error((await safeJson(r)).error || `HTTP ${r.status}`);
      return r.json();
    },
    async del(url){
      const r = await fetch(url, { method: 'DELETE', headers: { 'Accept':'application/json' } });
      if (!r.ok) throw new Error((await safeJson(r)).error || `HTTP ${r.status}`);
      return r.json();
    }
  };

  async function safeJson(r){
    try { return await r.json(); } catch { return {}; }
  }

  function $(sel, root=document){ return root.querySelector(sel); }
  function $all(sel, root=document){ return Array.from(root.querySelectorAll(sel)); }

  function toast(text, type='ok'){
    const host = document.getElementById('toastHost') || (() => {
      const d = document.createElement('div');
      d.id = 'toastHost';
      d.style.position='fixed';d.style.right='12px';d.style.bottom='12px';d.style.zIndex='9999';
      d.style.display='grid';d.style.gap='8px';
      document.body.appendChild(d);
      return d;
    })();
    const el = document.createElement('div');
    el.className = `alert ${type === 'error' ? 'err' : 'ok'}`;
    el.textContent = text;
    el.style.minWidth='240px';
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity='0';
      el.style.transition='opacity .25s';
      setTimeout(() => el.remove(), 300);
    }, 2600);
  }

  function fmtDate(s){
    if (!s) return '';
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return String(s);
    return d.toLocaleString('uk-UA');
  }

  function escapeHtml(s){
    return String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  return { api, $, $all, toast, fmtDate, escapeHtml };
})();
