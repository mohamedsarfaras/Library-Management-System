<div align="center">

# 📚 LibraryMS

**A full-stack library management system for members and admins**

![Java](https://img.shields.io/badge/Java-21-orange?style=for-the-badge&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Render](https://img.shields.io/badge/Backend-Render-000000?style=for-the-badge&logo=render&logoColor=white)
![Netlify](https://img.shields.io/badge/Frontend-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)

[Features](#-features) • [Architecture](#-architecture) • [Rules](#-library-rules) • [Run locally](#-run-locally) • [Deploy](#-deploy-your-own) • [Roadmap](#-future-ideas)

</div>

---

## ✨ Features

| 👤 Members | 🛡️ Admins |
|---|---|
| Browse, search and filter books | Add, edit and remove books |
| Borrow and return books | Activate or deactivate members |
| Save books to a wishlist | Change member roles |
| View and pay fines | Issue and waive fines |
| Personal dashboard and reports | Library-wide dashboard and reports |
| Update profile and password | Everything members can do with books |

🔐 JWT sign-in with BCrypt-hashed passwords and role-based access.

## 🏗 Architecture

```mermaid
flowchart LR
    A["⚛️ React app<br/>Netlify"] -- "REST + JWT" --> B["🍃 Spring Boot API<br/>Render"]
    B -- "JPA / Hibernate" --> C[("🐘 PostgreSQL<br/>Neon")]
```

**Backend layers:** Controller → Service → Repository → Database

## 📏 Library Rules

| Rule | Value |
|---|---|
| Loan period | 14 days |
| Active loans per user | 5 |
| Late fine | ₹10 per day |
| Maximum fine | ₹500 per loan |

```mermaid
flowchart LR
    A[Borrow] --> B{Returned by<br/>due date?}
    B -- Yes --> C[Done ✅]
    B -- No --> D[Overdue]
    D --> E[Admin issues fine]
    E --> F[Paid or waived]
```

## 📁 Project Structure

```text
├── backend/     Spring Boot REST API
└── frontend/    React application
```

## 💻 Run Locally

**You need:** Java 21, Node.js with npm, and a PostgreSQL database.

Set these environment variables for the backend:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://<host>/<dbname>?sslmode=require
SPRING_DATASOURCE_USERNAME=<username>
SPRING_DATASOURCE_PASSWORD=<password>
APP_JWT_SECRET=<long-random-base64-secret>
```

(For a local database without SSL, leave out `?sslmode=require`.)

```bash
# Terminal 1: API on http://localhost:8080
cd backend
./mvnw spring-boot:run

# Terminal 2: website on http://localhost:3000
cd frontend
npm install
npm start
```

## 🚀 Deploy Your Own

1. **Neon:** create a database and copy the pooled connection details.
2. **Render:** create a Web Service for `backend/` using Docker (a Dockerfile is needed) and add the variables above.
3. **Point the two together:** set your Render address in the frontend API client (`src/api/client.js`) and allow your Netlify address in the backend CORS settings.
4. **Netlify:** base directory `frontend`, build command `npm run build`, publish directory `frontend/build`.
5. Add `frontend/public/_redirects` so page refreshes work:

```text
/*  /index.html  200
```

## 🔑 First Sign-in

The backend creates an admin account on startup if it doesn't exist.

| Email | Password |
|---|---|
| `admin@library.com` | `123456` |

> [!WARNING]
> Change this password immediately in **Settings → Account**.

## 🔌 API Overview

| Endpoint | Purpose |
|---|---|
| `/api/auth` | Register, sign in, profile, password |
| `/api/books` | Catalogue |
| `/api/borrows` | Borrowing and returns |
| `/api/wishlist` | Saved books |
| `/api/fines` | Fines and payments |
| `/api/members` | Member management |
| `/api/reports` | Dashboard figures |

## 🔭 Future Ideas

- [ ] Notification preferences
- [ ] On-screen library configuration
- [ ] Category management
- [ ] Audit log
- [ ] Sign out everywhere and account actions
- [ ] App-wide currency and date formats
