# 🛡️ SecureApp — SOC Activity Monitor

A secure full-stack MERN web application featuring **server-side activity logging**, **authentication event tracking**, **injection detection**, and a **SOC-style monitoring dashboard**.

Built as a cybersecurity portfolio project demonstrating SOC L1 analyst skills.

---

## 🔐 Security Features

| Feature | Description |
|---|---|
| Activity Logger | Every API request is logged to MongoDB with method, IP, user agent, status code |
| Auth Monitoring | Login success/failure tracked with timestamps and IP |
| Brute Force Protection | Account locks after 5 failed attempts for 15 minutes |
| Injection Detection | Detects NoSQL injection, XSS, SQL injection, path traversal, command injection |
| Rate Limiting | Global (200/15min) + Auth-specific (20/15min) limits |
| JWT Auth | Secure token-based authentication with role-based access |
| Input Validation | Server-side validation via express-validator |
| XSS & NoSQL Sanitization | xss-clean + express-mongo-sanitize middleware |
| Secure Headers | Helmet.js for HTTP security headers |
| Severity Scoring | Events scored as low / medium / high / critical |

---

## 📁 Project Structure

```
secure-fullstack-app/
├── backend/
│   ├── server.js                  # Express app + security middleware
│   ├── models/
│   │   ├── User.js                # User schema with brute-force tracking
│   │   └── ActivityLog.js         # Forensic audit trail schema
│   ├── middleware/
│   │   ├── activityLogger.js      # Core SOC logging middleware
│   │   └── auth.js                # JWT protect + role restriction
│   ├── controllers/
│   │   ├── authController.js      # Register, Login, Logout
│   │   └── logController.js       # Fetch logs, stats, clear
│   └── routes/
│       ├── auth.js
│       ├── logs.js
│       └── users.js
├── frontend/
│   └── src/
│       ├── context/AuthContext.js # Global auth + axios instance
│       ├── pages/
│       │   ├── Login.js
│       │   ├── Register.js
│       │   └── Dashboard.js       # SOC dashboard with charts
│       └── components/
│           └── ActivityLogs.js    # Filterable log table
├── render.yaml                    # Render.com deployment config
└── README.md
```

---

## ⚙️ Local Setup

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/secure-fullstack-app.git
cd secure-fullstack-app
```

### 2. Backend setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm install
npm run dev
```

### 3. Frontend setup
```bash
cd frontend
npm install
npm start
```

### 4. Open in browser
```
http://localhost:3000
```

---

## 🌐 Deploy to Render

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit – Secure MERN SOC App"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/secure-fullstack-app.git
git push -u origin main
```

### Step 2: Deploy Backend on Render
1. Go to [render.com](https://render.com) → New → Web Service
2. Connect your GitHub repo
3. Set **Root Directory** → `backend`
4. **Build Command**: `npm install`
5. **Start Command**: `node server.js`
6. Add Environment Variables:
   - `MONGO_URI` → your MongoDB Atlas URI
   - `JWT_SECRET` → any long random string
   - `CLIENT_URL` → your frontend Render URL (add after frontend deploy)
   - `NODE_ENV` → `production`

### Step 3: Deploy Frontend on Render
1. New → Static Site
2. Set **Root Directory** → `frontend`
3. **Build Command**: `npm install && npm run build`
4. **Publish Directory**: `build`
5. Add Environment Variable:
   - `REACT_APP_API_URL` → your backend Render URL (e.g. `https://secure-app-backend.onrender.com/api`)
6. Add Redirect/Rewrite rule: `/* → /index.html` (for React Router)

---

## 👤 User Roles

| Role | Access |
|---|---|
| `user` | Login, view own profile |
| `analyst` | View activity logs, stats dashboard |
| `admin` | Full access + delete logs + view all users |

> To set a user as analyst/admin, update their `role` field in MongoDB directly or build an admin panel.

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login (JWT returned) |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout |

### Logs (Analyst/Admin only)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/logs` | Paginated activity logs |
| GET | `/api/logs/stats` | Dashboard stats summary |
| DELETE | `/api/logs/clear?days=30` | Clear logs older than N days |

### Users (Admin only)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users` | List all users |
| GET | `/api/users/:id/login-history` | User's login history |

---

## 🧑‍💻 Author

**Bethi Shaleam Raju**  
SOC Analyst (L1) | MERN Stack Developer  
[GitHub](https://github.com/YOUR_USERNAME) | [LinkedIn](https://linkedin.com/in/YOUR_PROFILE)
