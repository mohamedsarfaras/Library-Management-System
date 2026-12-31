<div align="center">

# 📚 LibraryMS

**A full-stack library management system for members and admins**

<picture><img alt="Java" src="https://img.shields.io/badge/Java-21-orange?logo=openjdk&logoColor=white&style=for-the-badge"></picture>
<picture><img alt="Spring Boot" src="https://img.shields.io/badge/Spring_Boot-4-6DB33F?logo=springboot&logoColor=white&style=for-the-badge"></picture>
<picture><img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black&style=for-the-badge"></picture>
<picture><img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white&style=for-the-badge"></picture>
<picture><img alt="Render" src="https://img.shields.io/badge/Backend-Render-000000?logo=render&logoColor=white&style=for-the-badge"></picture>
<picture><img alt="Netlify" src="https://img.shields.io/badge/Frontend-Netlify-00C7B7?logo=netlify&logoColor=white&style=for-the-badge"></picture>

<a href="https://librarymsv1.netlify.app/"><img alt="Live Demo" src="https://img.shields.io/badge/🚀_Live_Demo-Open_LibraryMS-4F46E5?style=for-the-badge"></a>

[Features](#-features) • [Architecture](#-architecture) • [Rules](#-library-rules) • [Run locally](#-run-locally) • [Deploy](#-deploy-your-own) • [Roadmap](#-future-ideas)

</div>

## 📖 Overview

LibraryMS is a web application designed to simplify library management. Members can browse books, borrow and return them, maintain a personal wishlist, and manage late fines. Administrators can manage books and members, oversee library activity, and monitor everything through dedicated dashboards and reports.

The application provides separate experiences for members and administrators, with secure authentication and role-based access.

---

## ✨ Features

| 👤 Members | 🛡️ Admins |
|---|---|
| Browse, search and filter books | Add, edit and remove books |
| Borrow and return books | Activate or deactivate members |
| Save books to a wishlist | Change member roles |
| View and pay fines | Issue and waive fines |
| Personal dashboard and reports | Library-wide dashboard and reports |
| Update profile and password | Manage library books |

🔐 JWT authentication with BCrypt password hashing and role-based access control.

## 🏗️ Architecture

```mermaid
flowchart LR
    A["⚛️ React App<br/>Frontend"] -- "REST API + JWT" --> B["🍃 Spring Boot API<br/>Backend"]
    B -- "JPA / Hibernate" --> C[("🐘 PostgreSQL<br/>Database")]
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
LibraryMS/
├── backend/     Spring Boot REST API
└── frontend/    React application
```

## 💻 Run Locally

**Prerequisites:** Java 21, Node.js with npm, and a PostgreSQL database.

Set these environment variables for the backend:

```env
SPRING_DATASOURCE_URL=jdbc:postgresql://<host>/<dbname>?sslmode=require
SPRING_DATASOURCE_USERNAME=<username>
SPRING_DATASOURCE_PASSWORD=<password>
APP_JWT_SECRET=<long-random-base64-secret>
```

For a local database without SSL, leave out `?sslmode=require`.

**Start the backend:**

```bash
cd backend
./mvnw spring-boot:run
```

**Start the frontend (in a separate terminal):**

```bash
cd frontend
npm install
npm start
```

- Backend: `http://localhost:8080`
- Frontend: `http://localhost:3000`

## 🚀 Deploy Your Own

1. **Neon:** Create a PostgreSQL database and copy the pooled connection details.
2. **Render:** Create a Web Service for `backend/` using Docker (a Dockerfile is required) and configure the environment variables.
3. **Connect the services:** Set your Render backend URL in `frontend/src/api/client.js` and allow your frontend URL in the backend CORS configuration.
4. **Netlify:** Set the base directory to `frontend`, build command to `npm run build`, and publish directory to `build`.
5. Add `frontend/public/_redirects` to support client-side routing:

```text
/*  /index.html  200
```

## 🔑 First Sign-in

The backend creates an administrator account on startup if one doesn't already exist.

| Email | Password |
|---|---|
| `admin@library.com` | `123456` |

> ⚠️ Change the default password immediately through **Settings → Account**.

## 🔌 API Overview

| Endpoint | Purpose |
|---|---|
| `/api/auth` | Registration, sign-in, profile and password |
| `/api/books` | Book catalogue |
| `/api/borrows` | Borrowing and returns |
| `/api/wishlist` | Saved books |
| `/api/fines` | Fines and payments |
| `/api/members` | Member management |
| `/api/reports` | Dashboard statistics |

## 🔭 Future Ideas

- [ ] Notification preferences
- [ ] On-screen library configuration
- [ ] Category management
- [ ] Audit log
- [ ] Sign out everywhere and account actions
- [ ] App-wide currency and date formats

---

## 👨‍💻 About the Project

LibraryMS was built as a full-stack development project to bring together frontend development, backend engineering, database management, authentication, and deployment in one application.

It represents a practical implementation of a library management workflow, with separate functionalities for members and administrators.

**Thanks for checking out LibraryMS!** ⭐

If you find the project interesting, feel free to explore the live application and the source code.

---

<div align="center">

**Built with ☕ and a lot of debugging.**

**[Mohamed Sarfaras](https://github.com/mohamedsarfaras)**

</div>
