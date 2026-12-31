# 🎓 AI StudyMate – Your Personal AI Learning Companion

AI StudyMate is an AI-powered learning platform designed to make studying smarter, easier, and more interactive. It helps students understand complex topics, summarize PDF documents, generate quizzes, create flashcards, and improve their learning experience using Artificial Intelligence.

## 🚀 Key Features

### 📚 AI PDF Summarizer
- Upload PDF study materials.
- Generate AI-powered summaries.
- Extract important concepts and key points.
- Simplify complex study materials.

### 🤖 AI Learning Assistant
- Ask questions about uploaded documents.
- Get AI-generated explanations.
- Understand difficult topics in simple language.
- Get document-based answers.

### 📝 Smart Quiz Studio
- Generate quizzes from study materials.
- Practice multiple-choice questions.
- Test subject knowledge.
- Improve learning through instant feedback.

### 🗂️ AI Flashcards
- Generate flashcards for important concepts.
- Practice questions and answers.
- Improve memory and revision.

### 📊 Learning Progress
- Track learning activities.
- Monitor quiz performance.
- Improve learning consistency.

### 🔐 Authentication
- Google Sign-In.
- Email and Password Authentication.
- Firebase Authentication integration.

### 📱 Responsive Design
- Mobile-friendly interface.
- Tablet and desktop support.
- Modern and intuitive user experience.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| React | Frontend Development |
| Vite | Development and Build Tool |
| TypeScript | Type Safety |
| Tailwind CSS | UI Styling |
| Firebase | Authentication |
| Google Gemini API | AI-powered Features |
| Node.js | Backend Runtime |
| Express.js | Backend API |
| Vercel | Deployment and Hosting |

## ⚙️ Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/HarishLingam1008/AI-StudyMate-Learning.git
```

### 2. Navigate to the Project

```bash
cd AI-StudyMate-Learning
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Configure the required environment variables in your deployment environment.

```env
GEMINI_API_KEY=your_gemini_api_key
VITE_API_BASE_URL=your_api_base_url
```

**Important:** Never expose your Gemini API key in frontend code or commit it to GitHub. Keep it in server-side environment variables.

### 5. Run the Development Server

```bash
npm run dev
```

### 6. Build the Project

```bash
npm run build
```

## 🌐 Live Demo

**AI StudyMate:**  
https://ai-study-mate-learning.vercel.app/

## 🔒 Security

- API keys should be stored securely.
- Firebase Authentication is used for user authentication.
- Backend API requests should be validated.
- Sensitive credentials must not be committed to the repository.

## 🎯 Project Objective

The main objective of AI StudyMate is to transform traditional learning into a smarter and more interactive experience by combining Artificial Intelligence with modern web technologies.

## 👨‍💻 Developer

**Harish Lingam S**

Artificial Intelligence and Data Science

## 📄 License

This project is developed for educational and learning purposes.

## 🔐 Firebase Authentication Setup (required for Google Sign-In)

Google Sign-In will fail with `auth/unauthorized-domain` until the deployed
domain is authorized in Firebase. Do this once per domain:

1. Open [Firebase Console](https://console.firebase.google.com/) → project
   **ai-studymate-nexus** → **Authentication**.
2. **Sign-in method** tab → enable **Google** (choose a support email) and,
   if you want email login, enable **Email/Password** too.
3. **Settings** tab → **Authorized domains** → **Add domain** for every
   domain the app is served from, for example:
   - `ai-study-mate-learning.vercel.app` (current Vercel deployment)
   - your new Vercel production domain (e.g. `ai-studymate-nexus-learning.vercel.app`)
   - any custom domain you attach later
   - `localhost` is authorized by default for local development.
4. Redeploy / hard-refresh, then sign in. On mobile and in the installed PWA
   the app uses Firebase redirect sign-in; on desktop it uses a popup with an
   automatic redirect fallback if the popup is blocked.

The public Firebase web config lives in `firebase-applet-config.json` and can
be overridden with `VITE_FIREBASE_*` environment variables (see
`.env.example`). Firestore data access is controlled by `firestore.rules`.

## ▲ Deploying on Vercel

Import the GitHub repository in Vercel (framework preset: Vite; build
`npm run build`, output `dist` — already set in `vercel.json`, including the
`/api/*` serverless function). Set these Environment Variables in
**Project → Settings → Environment Variables**:

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Server-side Gemini AI features |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | For XP/leaderboard writes | Firebase Admin SDK (raw or base64 JSON) |
| `APP_URL` | Recommended | Canonical deployed URL (CORS allowlist) |
| `VITE_FIREBASE_*` | Optional | Override Firebase web config |
| `VITE_API_BASE_URL` | No | Leave blank for same-origin `/api` |

After the first deploy, add the Vercel domain to Firebase **Authorized
domains** (step 3 above) or Google Sign-In will be blocked.

> GitHub Pages can host only the static frontend; the `/api/*` Gemini backend
> needs Vercel (or another Node host), so Vercel is the recommended deploy.
