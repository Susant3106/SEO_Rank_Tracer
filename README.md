<div align="center">

# 🔍 SEO Rank Tracker

### Know how your website is doing on Google, without checking by hand every morning.

An AI-powered SEO auditor and live Google keyword rank tracker, built from scratch with the MERN stack.

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)

</div>

---

## 👋 What is this?

Anyone who has run a website has asked the same two questions:

1. **"Is my site actually well optimized?"**
2. **"Where do I show up on Google for the words I care about, and is that getting better or worse?"**

This project answers both in one place.

You paste in a URL and get a full **SEO audit**, scored and explained in plain English by AI. You add a keyword and the app goes to Google, finds where your site ranks, and keeps checking every day so you can watch the trend over time.

I built it to learn how real-world tools work under the hood: browser automation, scheduled jobs, structured AI output and background processing. I wanted more than another CRUD app.

---

## ✨ What it can do

### 🩺 Site Audit
- Paste any public URL and get an **overall SEO score out of 100**
- Scores are broken down into **SEO, Performance, Accessibility and Best Practices**
- A prioritized list of **issues, each with severity and a concrete fix**
- Keyword density insights taken from the page itself
- Saved reports you can revisit any time from your history

### 📈 Keyword Rank Tracker
- Add a keyword and the site you want to track
- The app searches Google for real and scans **up to 5 pages of results**
- Shows your **current position**, **best position ever** and **change since last check**
- Builds a **day-by-day ranking history** for each keyword
- Lists the **competitors** ranking around you
- A daily scheduled job re-checks everything automatically, or you can refresh any keyword by hand
- Pause or resume tracking whenever you like

### 🔐 Accounts
- Sign up and log in securely
- Every user only ever sees their own data

---

## 🧠 How it works

This is the part I'm proudest of.

### The audit pipeline

```
 You paste a URL
        │
        ▼
 Server saves a "processing" record and replies right away
        │
        ▼  (in the background)
 A real cloud browser opens your page (Browserbase + Playwright)
        │   reads title, meta tags, headings, links, images,
        │   word count, load time...
        ▼
 Gemini gets the scraped data plus a detailed scoring rubric
        │   and answers in strict, structured JSON
        ▼
 Report is saved to MongoDB and shown in the dashboard
```

The server replies immediately and does the slow work (scraping and AI) in the background, so the app never hangs while you wait. Gemini is not asked to "guess a score". It gets a written rubric (for example, points for a good title length, deductions for missing alt text), and its answer is forced into a fixed JSON schema, so the output is predictable every time.

### The rank tracking pipeline

```
 You add a keyword + your site
        │
        ▼
 Duplicate check, then a record is created and the server replies right away
        │
        ▼  (in the background)
 A real browser goes to Google, handles the cookie popup,
 searches the keyword and walks through up to 5 result pages
        │
        ▼
 Finds your domain's position; everyone else becomes "competitors"
        │
        ▼
 Retries once if nothing came back, then calculates the change,
 updates your best position, and writes today's entry into the history
        │
        ▼
 Every day at 6 AM a cron job repeats this for all active keywords,
 with a random 10-15 second pause between each so it plays nice
```

A few details I care about:

- **No rank-tracking API.** I wanted to understand scraping myself, so a real cloud browser does the searching.
- **One history entry per day.** Refreshing a keyword five times today overwrites today's entry instead of cluttering the history.
- **Built to fail gracefully.** Retries, page reloads and clear failure reasons (including detecting Browserbase quota errors) mean a bad scrape doesn't take the app down.

---

## 🛠️ Tech stack

| Area | What I used |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7 |
| **UI bits** | lucide-react icons, react-hot-toast notifications, light/dark theme |
| **Backend** | Node.js, Express 5 |
| **Database** | MongoDB with Mongoose |
| **Auth** | JWT and bcrypt |
| **Browser automation** | Browserbase (cloud headless browsers) and Playwright |
| **AI** | Google Gemini (`@google/genai`) with structured JSON output |
| **Scheduling** | node-cron |

---

## 📁 Project structure

```
SEO_Rank_Tracer/
├── client/                      # React + TypeScript frontend
│   └── src/
│       ├── pages/               # Home, Login, Dashboard, Analyze, Report,
│       │                        # History, RankTracker, RankDetail
│       ├── components/          # Navbar, ScoreGauge, IssueCard, ProtectedRoute...
│       └── context/             # App (auth + API) and Theme providers
│
└── server/                      # Node + Express backend
    ├── controllers/             # Request handlers (auth, analysis, rank)
    ├── models/                  # Mongoose schemas (User, Analysis, KeywordTracking)
    ├── routes/                  # API route definitions
    ├── services/                # The heavy lifting
    │   ├── scraperService.js          # Page scraping for audits
    │   ├── geminiServices.js          # AI scoring with Gemini
    │   ├── rankTrackerService.js      # Searching Google and finding positions
    │   └── keywordTrackingService.js  # Retries, history and position math
    ├── cron/                    # Daily automatic rank checks
    ├── middleware/              # JWT auth guard
    └── config/                  # Database connection
```

---

## 🚀 Getting started

### What you'll need
- **Node.js** 18 or newer
- A **MongoDB** database (local, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- A **[Google Gemini API key](https://aistudio.google.com/)**
- A **[Browserbase](https://www.browserbase.com/) API key**

### 1. Clone the repo
```bash
git clone <your-repo-url>
cd SEO_Rank_Tracer
```

### 2. Set up the server
```bash
cd server
npm install
```

Create a `.env` file inside `server/`:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=pick_a_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
BROWSERBASE_API_KEY=your_browserbase_api_key
# PORT=5000   (optional, defaults to 5000)
```

Start it:
```bash
npm run server     # development, auto-restarts with nodemon
# or
npm start          # plain node
```

### 3. Set up the client
Open a second terminal:

```bash
cd client
npm install
```

Create a `.env` file inside `client/`:

```env
VITE_BACKEND_URL=http://localhost:5000
```

Start it:
```bash
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`), create an account, and you're in. 🎉

---

## 🔌 API at a glance

All routes except register and login need an `Authorization: Bearer <token>` header.

| Method | Endpoint | What it does |
|---|---|---|
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Log in |
| `GET` | `/api/auth/user` | Get the current user |
| `POST` | `/api/analysis/analyze` | Start a new site audit |
| `GET` | `/api/analysis/list` | List your audits |
| `GET` | `/api/analysis/:id` | Get one audit report |
| `DELETE` | `/api/analysis/:id` | Delete an audit |
| `POST` | `/api/rank/add` | Start tracking a keyword |
| `GET` | `/api/rank/list` | List tracked keywords |
| `GET` | `/api/rank/:id` | Get one keyword with its full history |
| `POST` | `/api/rank/:id/refresh` | Re-check a keyword right now |
| `PUT` | `/api/rank/:id/toggle` | Pause or resume tracking |
| `DELETE` | `/api/rank/:id` | Stop tracking and delete |

---

## ⚠️ Good to know (being honest)

- **Scraping Google is fragile.** Google can change its page layout at any time, and automated searching goes against its terms of service. That's why I added retries, delays and clear failure states. This is a learning project, and a production product should use a licensed SERP API.
- **Costs add up.** Browserbase sessions and Gemini calls both have usage limits and pricing, so keep an eye on your quotas.
- **Not deployed yet.** Everything runs locally for now. The frontend already includes a `vercel.json`. The backend needs a host that can keep a long-running process alive for the cron job (serverless platforms aren't ideal for that).
- **The pricing section on the landing page is design only.** Billing and plan limits aren't wired up.

---

## 🗺️ What I'd like to build next

- [ ] Deploy the app (frontend and backend)
- [ ] Move the daily check to a proper job queue (BullMQ + Redis) for parallel, controlled runs
- [ ] Rank-trend charts on each keyword's page
- [ ] Email alerts when a ranking jumps or drops
- [ ] Proper input validation and automated tests
- [ ] Export reports as PDF
- [ ] Option to plug in a licensed SERP API for production reliability

---

## 📚 What I learned

- Driving a real browser from Node (and why scraped HTML is never as tidy as you'd hope)
- Getting reliable, structured output from an LLM using prompts and response schemas
- Doing slow work in the background so the UI stays fast
- Scheduling jobs, retrying failures and designing writes that are safe to repeat
- Authentication end to end: bcrypt hashing, JWTs, middleware and per-user data scoping

---

## 🤝 Contributing

Ideas, bug reports and pull requests are welcome. See [CONTRIBUTING.md](client/CONTRIBUTING.md) and the [Code of Conduct](client/CODE_OF_CONDUCT.md) before you jump in.

## 📄 License

Released under the [MIT License](client/LICENSE.md).

---

<div align="center">

**If this project helped or inspired you, a ⭐ on the repo would make my day.**

Built with curiosity, coffee and a lot of `console.log` ☕

</div>
