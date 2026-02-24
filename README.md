# SCP Local Test MVP (Windows 10)

Типовий шаблон платформи для сфери послуг:
- **PWA (offline)**
- **Адмін-панель**
- **CRM**
- **Retail**
- **Project**

> Це **MVP для локального тесту**. Дані зберігаються у файлі `data/db.json` (без PostgreSQL, щоб швидко запустити на Windows 10).

## 1) Вимоги
- Windows 10
- Node.js 18+ (працюватиме і на Node 20/22)

## 2) Встановлення (CMD)
```bat
cd /d D:\ШЛЯХ\ДО\SCP-local-test
npm install
npm start
```

Після запуску відкрийте:
- PWA сайт: `http://127.0.0.1:5501/`
- Адмінка: `http://127.0.0.1:5501/admin.html`

## 3) Windows BAT (готово)
Є файли:
- `install.bat` — встановлення залежностей
- `start.bat` — запуск сервера

## 4) Що протестувати
1. Додайте/змініть послуги в адмінці.
2. Перейдіть на PWA і перевірте список послуг.
3. Вимкніть інтернет (або DevTools → Network → Offline).
4. Створіть заявку — вона піде в офлайн-чергу.
5. Увімкніть інтернет — заявка синхронізується.
6. У Retail зробіть продаж — перевірте, що зменшився залишок товару.
7. У Project додайте проєкт і задачу.

## 5) Структура
```text
SCP-local-test/
├─ public/
│  ├─ index.html         # PWA-сайт (демо)
│  ├─ admin.html         # Адмінка
│  ├─ sw.js              # Service Worker
│  ├─ manifest.webmanifest
│  ├─ css/style.css
│  ├─ js/common.js
│  ├─ js/pwa.js
│  ├─ js/admin.js
│  └─ icons/
├─ data/db.json          # JSON база даних (демо)
├─ server.js             # Express API + static server
├─ package.json
├─ install.bat
└─ start.bat
```

## 6) Як адаптувати під нішу
- Змінити назву/бренд в адмінці (вкладка "Налаштування")
- Додати свої послуги / статуси / товари / проєкти
- Далі перейти на БД PostgreSQL (наступна версія SCP)

## 7) Наступний крок (рекомендовано)
Розширити до `SCP v2`:
- авторизація (Owner/Admin/Manager/Specialist)
- PostgreSQL + Prisma
- календар (drag&drop)
- custom fields / custom pipelines
- файли та вкладення
- multi-tenant режим
