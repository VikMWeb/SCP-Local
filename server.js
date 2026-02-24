const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5501;
const DATA_FILE = path.join(__dirname, 'data', 'db.json');

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

function defaultDb() {
  return {
    meta: {
      appName: 'SCP Local Test',
      organization: 'Demo Service Company',
      version: '0.1.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      brandColor: '#2563eb'
    },
    counters: {
      services: 3,
      leads: 2,
      clients: 2,
      products: 2,
      sales: 1,
      projects: 1,
      projectTasks: 2,
      crmTasks: 2,
      appointments: 1
    },
    services: [
      { id: 1, title: 'Консультація', price: 500, durationMin: 60, active: true, category: 'Основні', description: 'Первинна консультація клієнта' },
      { id: 2, title: 'Виїзд спеціаліста', price: 1200, durationMin: 120, active: true, category: 'Основні', description: 'Послуга з виїздом на адресу клієнта' },
      { id: 3, title: 'Абонентський супровід', price: 3500, durationMin: 0, active: true, category: 'Пакети', description: 'Місячний пакет послуг' }
    ],
    leads: [
      { id: 1, name: 'Іван Петренко', phone: '+380671111111', source: 'Сайт', serviceId: 1, status: 'new', note: 'Потрібна консультація', createdAt: new Date().toISOString() },
      { id: 2, name: 'Олена', phone: '+380672222222', source: 'Instagram', serviceId: 2, status: 'in_progress', note: 'Уточнити час виїзду', createdAt: new Date().toISOString() }
    ],
    clients: [
      { id: 1, name: 'Іван Петренко', phone: '+380671111111', email: 'ivan@example.com', tags: ['VIP'], totalSpent: 5000, createdAt: new Date().toISOString() },
      { id: 2, name: 'ТОВ Альфа', phone: '+380503333333', email: 'sales@alpha.ua', tags: ['B2B'], totalSpent: 12000, createdAt: new Date().toISOString() }
    ],
    crmTasks: [
      { id: 1, title: 'Передзвонити по лідy #1', dueDate: new Date(Date.now()+86400000).toISOString().slice(0,10), status: 'todo', assignee: 'Менеджер' },
      { id: 2, title: 'Відправити КП ТОВ Альфа', dueDate: new Date(Date.now()+2*86400000).toISOString().slice(0,10), status: 'doing', assignee: 'Віктор' }
    ],
    products: [
      { id: 1, sku: 'CONS-CERT-001', title: 'Подарунковий сертифікат', price: 1000, stock: 15, active: true },
      { id: 2, sku: 'MATERIAL-001', title: 'Супутній матеріал', price: 220, stock: 50, active: true }
    ],
    sales: [
      { id: 1, clientName: 'Іван Петренко', items: [{ productId: 1, qty: 1, price: 1000 }], total: 1000, createdAt: new Date().toISOString() }
    ],
    projects: [
      { id: 1, title: 'Запуск сайту клієнта', clientName: 'ТОВ Альфа', status: 'active', dueDate: new Date(Date.now()+7*86400000).toISOString().slice(0,10), progress: 35 }
    ],
    projectTasks: [
      { id: 1, projectId: 1, title: 'Зібрати вимоги', status: 'done', assignee: 'Менеджер' },
      { id: 2, projectId: 1, title: 'Підготувати структуру сторінок', status: 'doing', assignee: 'Віктор' }
    ],
    appointments: [
      { id: 1, clientName: 'Іван Петренко', serviceId: 1, date: new Date(Date.now()+3*86400000).toISOString().slice(0,10), time: '11:00', status: 'booked' }
    ],
    offlineQueueLog: []
  };
}

function ensureDbFile() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultDb(), null, 2), 'utf8');
  }
}

function readDb() {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    const db = defaultDb();
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
    return db;
  }
}

function writeDb(db) {
  db.meta.updatedAt = new Date().toISOString();
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function sanitizeCollectionName(name) {
  const allow = new Set(['services','leads','clients','crmTasks','products','sales','projects','projectTasks','appointments','offlineQueueLog']);
  return allow.has(name) ? name : null;
}

function nextId(db, collection) {
  const key = collection;
  if (!db.counters[key]) db.counters[key] = 0;
  db.counters[key] += 1;
  return db.counters[key];
}

app.get('/api/health', (req, res) => {
  const db = readDb();
  res.json({ ok: true, app: db.meta.appName, updatedAt: db.meta.updatedAt, version: db.meta.version });
});

app.get('/api/public/config', (req, res) => {
  const db = readDb();
  res.json({
    appName: db.meta.appName,
    organization: db.meta.organization,
    brandColor: db.meta.brandColor,
    modules: ['PWA','Admin','CRM','Retail','Project']
  });
});

app.get('/api/public/services', (req, res) => {
  const db = readDb();
  res.json(db.services.filter(s => s.active));
});

app.post('/api/public/lead', (req, res) => {
  const db = readDb();
  const { name = '', phone = '', serviceId = null, note = '' } = req.body || {};
  if (!String(name).trim() || !String(phone).trim()) {
    return res.status(400).json({ ok: false, error: 'name_phone_required' });
  }
  const lead = {
    id: nextId(db, 'leads'),
    name: String(name).trim(),
    phone: String(phone).trim(),
    source: 'PWA',
    serviceId: serviceId ? Number(serviceId) : null,
    status: 'new',
    note: String(note || '').trim(),
    createdAt: new Date().toISOString()
  };
  db.leads.unshift(lead);
  db.offlineQueueLog.unshift({ at: new Date().toISOString(), type: 'lead_created', payload: { id: lead.id, name: lead.name } });
  writeDb(db);
  res.json({ ok: true, item: lead });
});

app.get('/api/admin/bootstrap', (req, res) => {
  const db = readDb();
  const totals = {
    services: db.services.length,
    leads: db.leads.length,
    clients: db.clients.length,
    products: db.products.length,
    sales: db.sales.length,
    projects: db.projects.length,
    revenue: db.sales.reduce((sum, s) => sum + Number(s.total || 0), 0)
  };
  res.json({ meta: db.meta, totals, data: db });
});

app.get('/api/admin/:collection', (req, res) => {
  const collection = sanitizeCollectionName(req.params.collection);
  if (!collection) return res.status(404).json({ ok: false, error: 'collection_not_found' });
  const db = readDb();
  res.json(db[collection]);
});

app.post('/api/admin/:collection', (req, res) => {
  const collection = sanitizeCollectionName(req.params.collection);
  if (!collection) return res.status(404).json({ ok: false, error: 'collection_not_found' });
  const db = readDb();
  const body = req.body || {};

  let item = { ...body };
  if (collection !== 'offlineQueueLog') {
    item.id = nextId(db, collection);
  }

  if (collection === 'services') {
    item.title = String(item.title || '').trim();
    item.price = Number(item.price || 0);
    item.durationMin = Number(item.durationMin || 0);
    item.active = item.active !== false;
    item.category = String(item.category || 'Основні');
    item.description = String(item.description || '');
    if (!item.title) return res.status(400).json({ ok: false, error: 'title_required' });
  }

  if (collection === 'clients') {
    item.name = String(item.name || '').trim();
    item.phone = String(item.phone || '').trim();
    item.email = String(item.email || '').trim();
    item.tags = Array.isArray(item.tags) ? item.tags : String(item.tags || '').split(',').map(s => s.trim()).filter(Boolean);
    item.totalSpent = Number(item.totalSpent || 0);
    item.createdAt = new Date().toISOString();
    if (!item.name) return res.status(400).json({ ok: false, error: 'name_required' });
  }

  if (collection === 'leads') {
    item.name = String(item.name || '').trim();
    item.phone = String(item.phone || '').trim();
    item.serviceId = item.serviceId ? Number(item.serviceId) : null;
    item.source = String(item.source || 'Manual');
    item.status = String(item.status || 'new');
    item.note = String(item.note || '');
    item.createdAt = new Date().toISOString();
    if (!item.name || !item.phone) return res.status(400).json({ ok: false, error: 'name_phone_required' });
  }

  if (collection === 'crmTasks') {
    item.title = String(item.title || '').trim();
    item.dueDate = String(item.dueDate || '');
    item.status = String(item.status || 'todo');
    item.assignee = String(item.assignee || '');
    if (!item.title) return res.status(400).json({ ok: false, error: 'title_required' });
  }

  if (collection === 'products') {
    item.sku = String(item.sku || '').trim();
    item.title = String(item.title || '').trim();
    item.price = Number(item.price || 0);
    item.stock = Number(item.stock || 0);
    item.active = item.active !== false;
    if (!item.title) return res.status(400).json({ ok: false, error: 'title_required' });
  }

  if (collection === 'sales') {
    item.clientName = String(item.clientName || '').trim();
    const productId = Number(item.productId || 0);
    const qty = Number(item.qty || 1);
    const product = db.products.find(p => p.id === productId);
    if (!product) return res.status(400).json({ ok: false, error: 'product_not_found' });
    if (product.stock < qty) return res.status(400).json({ ok: false, error: 'insufficient_stock' });
    product.stock -= qty;
    item.items = [{ productId: product.id, qty, price: product.price }];
    item.total = qty * Number(product.price || 0);
    item.createdAt = new Date().toISOString();
    delete item.productId;
    delete item.qty;
  }

  if (collection === 'projects') {
    item.title = String(item.title || '').trim();
    item.clientName = String(item.clientName || '').trim();
    item.status = String(item.status || 'active');
    item.dueDate = String(item.dueDate || '');
    item.progress = Number(item.progress || 0);
    if (!item.title) return res.status(400).json({ ok: false, error: 'title_required' });
  }

  if (collection === 'projectTasks') {
    item.projectId = Number(item.projectId || 0);
    item.title = String(item.title || '').trim();
    item.status = String(item.status || 'todo');
    item.assignee = String(item.assignee || '');
    if (!item.title) return res.status(400).json({ ok: false, error: 'title_required' });
  }

  if (collection === 'appointments') {
    item.clientName = String(item.clientName || '').trim();
    item.serviceId = Number(item.serviceId || 0) || null;
    item.date = String(item.date || '');
    item.time = String(item.time || '');
    item.status = String(item.status || 'booked');
    if (!item.clientName) return res.status(400).json({ ok: false, error: 'client_required' });
  }

  if (collection === 'offlineQueueLog') {
    item.at = new Date().toISOString();
  }

  db[collection].unshift(item);
  writeDb(db);
  res.json({ ok: true, item });
});

app.patch('/api/admin/:collection/:id', (req, res) => {
  const collection = sanitizeCollectionName(req.params.collection);
  if (!collection) return res.status(404).json({ ok: false, error: 'collection_not_found' });
  const id = Number(req.params.id);
  const db = readDb();
  const idx = db[collection].findIndex(x => Number(x.id) === id);
  if (idx === -1) return res.status(404).json({ ok: false, error: 'not_found' });
  db[collection][idx] = { ...db[collection][idx], ...req.body };
  writeDb(db);
  res.json({ ok: true, item: db[collection][idx] });
});

app.delete('/api/admin/:collection/:id', (req, res) => {
  const collection = sanitizeCollectionName(req.params.collection);
  if (!collection) return res.status(404).json({ ok: false, error: 'collection_not_found' });
  const id = Number(req.params.id);
  const db = readDb();
  const before = db[collection].length;
  db[collection] = db[collection].filter(x => Number(x.id) !== id);
  if (db[collection].length === before) return res.status(404).json({ ok: false, error: 'not_found' });
  writeDb(db);
  res.json({ ok: true });
});

app.patch('/api/admin/meta', (req, res) => {
  const db = readDb();
  const { appName, organization, brandColor } = req.body || {};
  if (typeof appName === 'string' && appName.trim()) db.meta.appName = appName.trim();
  if (typeof organization === 'string') db.meta.organization = organization.trim();
  if (typeof brandColor === 'string' && brandColor.trim()) db.meta.brandColor = brandColor.trim();
  writeDb(db);
  res.json({ ok: true, meta: db.meta });
});

app.post('/api/admin/reset-demo', (req, res) => {
  const db = defaultDb();
  writeDb(db);
  res.json({ ok: true });
});

app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html']
}));

app.get('*', (req, res) => {
  // Friendly fallback
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

ensureDbFile();
app.listen(PORT, () => {
  console.log(`SCP local test running: http://127.0.0.1:${PORT}`);
});
