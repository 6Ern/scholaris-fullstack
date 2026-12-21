# Scholaris Full-Stack Package

## Contents
- `vanilla/` — Zero-dependency HTML, CSS, and JavaScript frontend (`index.html`, `styles.css`, `app.js`).
- `react-app/` — Vite + React.js frontend (`src/App.jsx`, `src/main.jsx`, `vite.config.js`).
- `backend/` — Node.js + Express + MySQL (`mysql2`) REST API mapped to `scholaris_full.sql`.

## Quick Start
1. **Vanilla HTML/CSS/JS:** Open `vanilla/index.html` in a browser.
2. **React.js:**
   ```bash
   cd react-app
   npm install
   npm run dev
   ```
3. **Express Backend:**
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm start
   ```
