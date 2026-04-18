<div align="center">
  <img src="frontend/assets/promo/preview_banner.svg" width="100%" alt="SpendWise Banner" />
  <h1>💰 SpendWise – Expense Tracker</h1>
  <p><strong>A full-stack, premium luxury expense tracking mobile experience.</strong></p>
</div>

---

## 📸 Premium Interface Showcase

<div align="center">
  <img src="frontend/assets/promo/mobile_mockup.svg" width="80%" alt="SpendWise Mobile UI" />
  <p><em>Experience the Dark Luxury aesthetic featuring gold accents and glassmorphism.</em></p>
</div>

---

A full-stack expense tracking mobile app built with **Expo SDK 54**, **React Native 0.76**, **Node.js/Express**, and **MySQL**.

---

## 📁 Project Structure

```
expense-tracker/
├── frontend/               # Expo React Native app
│   ├── App.js              # Root navigator + providers
│   ├── app.json            # Expo config
│   ├── babel.config.js
│   ├── metro.config.js
│   ├── package.json
│   ├── constants/
│   │   ├── api.js          # API base URL + fetch helpers
│   │   └── theme.js        # Design tokens (colors, fonts, spacing)
│   ├── context/
│   │   └── ExpenseContext.js  # Global state (useReducer)
│   └── components/
│       ├── HomeScreen.js         # Dashboard
│       ├── AddExpenseScreen.js   # Create / Edit form
│       ├── ExpenseDetailScreen.js
│       ├── ReportsScreen.js      # Charts & analytics
│       ├── BudgetScreen.js       # Monthly budget tracker
│       └── ui/
│           ├── GlassCard.js
│           └── AmountText.js
│
├── backend/                # Express REST API
│   ├── server.js           # All routes
│   ├── db.js               # MySQL pool + query helper
│   ├── package.json
│   └── .env.example
│
└── database/
    └── schema.sql          # Tables + seed data + views
```

---

## 🚀 Quick Start

### 1. Database

```bash
mysql -u root -p < database/schema.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env        # fill in your DB credentials
npm install
npm run dev                 # starts on http://localhost:3000
```

Verify: `curl http://localhost:3000/api/health`

### 3. Frontend

```bash
cd frontend
npm install
npx expo start
```

> **Physical device?** Update `BASE_URL` in `frontend/constants/api.js`  
> to your machine's LAN IP: `http://192.168.x.x:3000/api`

> **Android emulator?** Use the default `http://10.0.2.2:3000/api`

> **iOS simulator?** Use `http://localhost:3000/api`

---

## 📱 Screens

| Screen | Description |
|--------|-------------|
| **Home** | Monthly summary hero, top categories, all transactions |
| **Add/Edit** | Big amount input, category picker, date stepper |
| **Detail** | Full expense view with edit & delete |
| **Reports** | Pie chart by category + 6-month bar trend |
| **Budget** | Per-category budget with animated progress bars |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | DB ping |
| GET | `/api/categories` | All categories |
| GET | `/api/expenses` | List (filter by month/year/category) |
| POST | `/api/expenses` | Create expense |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |
| GET | `/api/reports/by-category` | Category breakdown |
| GET | `/api/reports/trend` | N-month trend |
| GET | `/api/reports/monthly` | Full year monthly |
| GET | `/api/budgets` | Monthly budgets |
| POST | `/api/budgets` | Upsert budget (amount=0 removes) |

---

## 🎨 Design System

Dark luxury theme — deep navy base (`#0A0A15`), warm gold accent (`#C9A84C`), glass-morphism cards with subtle borders. Defined in `frontend/constants/theme.js`.

---

## 🔒 Security Notes

- All SQL queries use **parameterised statements** (no string concatenation)
- Input validated via **express-validator** before any DB call
- CORS restricted — tighten `origin` in `server.js` for production
- Use HTTPS + a reverse proxy (nginx) in production

---

## 📦 Key Dependencies

### Frontend
- `expo ~54.0.0`
- `react-native 0.76.7`
- `react-native-chart-kit ^6.12.0`
- `@react-navigation/native ^6` + bottom-tabs + native-stack
- `expo-linear-gradient`

### Backend
- `express ^4.19`
- `mysql2 ^3.9` (promise + pool)
- `express-validator ^7`
- `helmet` + `cors` + `morgan`
