# CivicPulse — Nagpur Smart Civic Complaint Management System

CivicPulse is a full-stack civic complaint reporting, prioritization, and municipal resolution platform with a separate **React + Vite** `frontend/` and **Node.js + Express + MongoDB + Socket.IO** `backend/`.

## Folder Structure

- `frontend/` — React + Vite + Tailwind CSS + React Router + Leaflet + Recharts + Socket.IO Client
- `backend/` — Express REST API + Mongoose (MongoDB Atlas) + JWT Auth + Multer Photo Uploads + Socket.IO Realtime

---

## Setup & Running Locally

### 1. Start the Backend (`backend/`)
```powershell
cd backend
npm install
npm run dev
```
The backend connects to MongoDB (`backend/.env` → `MONGODB_URI`), auto-seeds the 6 Nagpur Municipal Corporation departments, demo accounts, and sample Nagpur complaints on first startup, and listens on `http://localhost:5000`.

### 2. Start the Frontend (`frontend/`)
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
The frontend runs on `http://localhost:5173`.

---

## Accounts & Login
- **Citizen Registration (`/login` → Register tab):** Register with **any** valid email address and password. Accounts are saved directly in MongoDB (`users` collection) and signed in immediately.
- **Demo Citizen Account:** `citizen@nagpur.in` / `Citizen@1234`
- **Municipal Admin Login (`/admin/login`):**
  - Demo Admin Account: `admin@nagpurcivic.gov.in` / `Admin@1234`
  - Self-registered users always receive the `citizen` role and cannot access `/admin` routes.

---

## Production Build
```powershell
cd frontend
npm run build
```
