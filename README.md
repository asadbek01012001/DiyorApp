# ExamPro — Onlayn imtihon tizimi

Texnik topshiriq (`tz.txt`) asosida yaratilgan onlayn imtihon platformasi.

- **Frontend:** React (Vite) + React Router + Axios
- **Backend:** Node.js + Express + JWT autentifikatsiya
- **Ma'lumotlar bazasi:** PostgreSQL
- **Ishga tushirish:** Docker Compose (DB ham Docker konteynerida)

## Rollar

| Rol | Imkoniyatlar |
|------|-------------|
| **Administrator** | Foydalanuvchilarni (admin/o'qituvchi/talaba) qo'shish, rolini o'zgartirish, o'chirish; platforma statistikasi |
| **O'qituvchi** | Imtihon yaratish, savol/variantlar qo'shish, nashr qilish, talabalar natijalarini ko'rish |
| **Talaba** | Nashr qilingan imtihonlarni topshirish (taymer bilan), avtomatik baholash, o'z natijalarini ko'rish |

## Ishga tushirish

Talab: o'rnatilgan **Docker** va **Docker Compose**.

```bash
# (ixtiyoriy) sozlamalarni o'zgartirish uchun
cp .env.example .env

# barcha xizmatlarni ko'tarish (db + backend + frontend)
docker compose up --build
```

So'ng brauzerda oching (hammasi **bitta port** orqali — frontend ham, backend ham):

- Sayt (frontend): http://localhost:3000
- Backend API: http://localhost:3000/api/health  (nginx orqali backendga proksilanadi)
- PostgreSQL: localhost:5433

> Portni o'zgartirish uchun `.env` da `APP_PORT` ni belgilang (masalan `APP_PORT=8080`).

To'xtatish: `docker compose down` · Ma'lumotlar bilan birga tozalash: `docker compose down -v`

## Demo hisoblar

Birinchi ishga tushishda avtomatik yaratiladi:

| Rol | Email | Parol |
|------|-------|-------|
| Administrator | `admin@exam.uz` | `admin123` |
| O'qituvchi | `teacher@exam.uz` | `demo123` |
| Talaba | `student@exam.uz` | `demo123` |

Yangi talabalar `/register` orqali o'zi ro'yxatdan o'tishi mumkin.

## Loyiha tuzilishi

```
.
├── docker-compose.yml      # db + backend + frontend
├── .env.example
├── backend/                # Node.js + Express API
│   ├── Dockerfile
│   └── src/
│       ├── index.js        # server kirish nuqtasi
│       ├── db.js           # PostgreSQL ulanish (pool)
│       ├── initDb.js       # schema + admin/demo seed
│       ├── middleware/auth.js
│       └── routes/         # auth, users, exams, attempts
└── frontend/               # React (Vite) ilovasi
    ├── Dockerfile          # build + nginx orqali xizmat
    ├── nginx.conf          # SPA + /api proksilash
    └── src/
        ├── pages/          # Login, Register, dashboardlar, imtihon
        ├── components/Layout.jsx
        ├── auth.jsx        # autentifikatsiya konteksti
        └── api.js
```

## API qisqacha

| Metod | Endpoint | Tavsif |
|-------|----------|--------|
| POST | `/api/auth/register` | Talaba ro'yxatdan o'tishi |
| POST | `/api/auth/login` | Tizimga kirish |
| GET | `/api/users` | Foydalanuvchilar (admin) |
| GET/POST | `/api/exams` | Imtihonlar ro'yxati / yaratish |
| POST | `/api/exams/:id/questions` | Savol qo'shish |
| GET | `/api/exams/:id/results` | Imtihon natijalari (o'qituvchi) |
| POST | `/api/attempts/exams/:id/start` | Imtihonni boshlash (talaba) |
| POST | `/api/attempts/:id/submit` | Javoblarni yuborish + baholash |

## Lokal ishga tushirish (Dockersiz, ixtiyoriy)

```bash
# Backend (PostgreSQL ishlab turishi kerak)
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev   # http://localhost:5173
```
