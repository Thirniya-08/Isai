# Isai - Tamil Music Streaming App 🎵

A personalized Tamil music streaming application built with Next.js, Firebase, and TailwindCSS. Features include user authentication, song management via admin panel, personalized recommendations, and a modern glassmorphic UI.

---

## 📋 Table of Contents

- [Prerequisites](#-prerequisites)
- [Project Structure](#-project-structure)
- [Firebase Setup](#-firebase-setup)
- [Environment Variables](#-environment-variables)
- [Local Development Setup](#-local-development-setup)
- [Firebase Security Rules](#-firebase-security-rules)
- [Firebase Cloud Functions](#-firebase-cloud-functions)
- [CORS Configuration](#-cors-configuration)
- [Creating an Admin User](#-creating-an-admin-user)
- [Available Scripts](#-available-scripts)
- [Deployment](#-deployment)
- [Troubleshooting](#-troubleshooting)

---

## 🔧 Prerequisites

Before you begin, ensure you have the following installed:

| Tool | Version | Installation |
|------|---------|--------------|
| **Node.js** | v18 or higher | [Download](https://nodejs.org/) |
| **npm** | v9 or higher | Comes with Node.js |
| **Firebase CLI** | Latest | `npm install -g firebase-tools` |
| **Git** | Latest | [Download](https://git-scm.com/) |

---

## 📁 Project Structure

```
spotify-music-app/
├── src/
│   ├── app/                  # Next.js App Router pages
│   │   ├── (main)/           # Main user-facing routes
│   │   ├── admin/            # Admin panel routes
│   │   │   ├── analytics/    # Analytics dashboard
│   │   │   ├── artists/      # Artist management
│   │   │   ├── genres/       # Genre management
│   │   │   ├── recommendations/
│   │   │   ├── songs/        # Song upload & management
│   │   │   └── users/        # User management
│   │   ├── api/              # API routes
│   │   ├── login/            # Authentication pages
│   │   └── onboarding/       # User onboarding flow
│   ├── components/           # Reusable React components
│   ├── contexts/             # React context providers
│   ├── hooks/                # Custom React hooks
│   ├── lib/                  # Utility libraries
│   │   ├── firebase.ts       # Firebase initialization
│   │   ├── musicService.ts   # Music data operations
│   │   ├── admin.ts          # Admin operations
│   │   └── spotify.ts        # Spotify integration
│   ├── services/             # API services
│   └── types/                # TypeScript type definitions
├── functions/                # Firebase Cloud Functions
│   └── src/
│       └── index.ts          # Cloud Functions entry point
├── public/                   # Static assets
├── firebase.json             # Firebase project configuration
├── firestore.rules           # Firestore security rules
├── storage.rules             # Cloud Storage security rules
├── cors.json                 # CORS configuration for Storage
└── package.json
```

---

## 🔥 Firebase Setup

### Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Create a project"** or **"Add project"**
3. Enter your project name (e.g., `isai-music-app`)
4. Disable Google Analytics if not needed (optional)
5. Click **"Create project"**

### Step 2: Enable Authentication

1. In Firebase Console, go to **Build → Authentication**
2. Click **"Get started"**
3. Enable the following sign-in providers:
   - **Email/Password**: Click, toggle "Enable", and save
   - **Google**: Click, toggle "Enable", configure OAuth consent, and save

### Step 3: Create Firestore Database

1. Go to **Build → Firestore Database**
2. Click **"Create database"**
3. Select **"Start in production mode"** (we'll add custom rules)
4. Choose your preferred region (e.g., `asia-south1` for India)
5. Click **"Enable"**

### Step 4: Set Up Cloud Storage

1. Go to **Build → Storage**
2. Click **"Get started"**
3. Accept the default rules for now (we'll update them)
4. Choose the same region as Firestore
5. Click **"Done"**

### Step 5: Get Firebase Configuration

1. Go to **Project Settings** (gear icon) → **General**
2. Scroll down to **"Your apps"**
3. Click the **Web icon** (`</>`) to add a web app
4. Register your app with a nickname (e.g., `isai-web`)
5. Copy the Firebase configuration object

---

## 🔐 Environment Variables

Create a `.env.local` file in the project root with your Firebase credentials:

```bash
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key_here
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Optional: Spotify Integration (for importing metadata)
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
```

> ⚠️ **Important**: Never commit `.env.local` to version control. It's already in `.gitignore`.

---

## 🚀 Local Development Setup

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd spotify-music-app
```

### Step 2: Install Dependencies

```bash
# Install main app dependencies
npm install

# Install Cloud Functions dependencies
cd functions
npm install
cd ..
```

### Step 3: Configure Firebase CLI

```bash
# Login to Firebase
firebase login

# Link to your Firebase project
firebase use --add
# Select your project from the list
```

### Step 4: Deploy Security Rules

```bash
# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy Storage rules
firebase deploy --only storage:rules
```

### Step 5: Set Up CORS for Cloud Storage

```bash
# Install gsutil if not already installed (part of Google Cloud SDK)
# Then apply CORS configuration:
gsutil cors set cors.json gs://YOUR_PROJECT_ID.appspot.com
```

> Replace `YOUR_PROJECT_ID` with your actual Firebase project ID.

### Step 6: Create Firestore Composite Index

For the admin songs query to work, create a composite index:

1. Go to **Firebase Console → Firestore Database → Indexes**
2. Click **"Add Index"**
3. Configure:
   - Collection ID: `songs`
   - Fields:
     - `isActive` (Ascending)
     - `uploadedAt` (Descending)
   - Query scope: Collection
4. Click **"Create"**

Alternatively, run the app and check the browser console for an auto-generated index creation link.

### Step 7: Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔒 Firebase Security Rules

### Firestore Rules

The `firestore.rules` file includes:

| Collection | Read Access | Write Access |
|------------|-------------|--------------|
| `users` | Authenticated | Own document only |
| `songs` | Authenticated | Admins only |
| `artists` | Authenticated | Admins only |
| `genres` | Authenticated | Admins only |
| `playlists` | Authenticated | Owner only |
| `admins` | Own document | Firebase Console only |
| `analytics` | Admins only | Cloud Functions only |

### Storage Rules

The `storage.rules` file includes:

| Path | Read Access | Write Access |
|------|-------------|--------------|
| `/songs/audio/*` | Authenticated | Admins only |
| `/songs/artwork/*` | Authenticated | Admins only |
| `/artists/*` | Authenticated | Admins only |
| `/users/{userId}/*` | Authenticated | Owner only |

---

## ⚡ Firebase Cloud Functions

### Deploy Cloud Functions

```bash
cd functions
npm run build
firebase deploy --only functions
```

### Available Functions

The Cloud Functions in `functions/src/index.ts` provide:
- Recommendation engine endpoints
- Analytics tracking
- Background data processing

---

## 🌐 CORS Configuration

The `cors.json` file is configured for local development:

```json
[
  {
    "origin": ["http://localhost:3000", "http://127.0.0.1:3000"],
    "method": ["GET", "POST", "PUT", "DELETE", "HEAD", "OPTIONS"],
    "maxAgeSeconds": 3600,
    "responseHeader": ["Content-Type", "Authorization", "Content-Length", "X-Requested-With"]
  }
]
```

**For production**, update this file to include your production domain:

```json
{
  "origin": [
    "http://localhost:3000",
    "https://your-production-domain.com"
  ]
}
```

Then reapply:
```bash
gsutil cors set cors.json gs://YOUR_PROJECT_ID.appspot.com
```

---

## 👤 Creating an Admin User

To grant admin privileges to a user:

1. **Register a user** through the app's login page
2. Open **Firebase Console → Firestore Database**
3. Create a new collection called `admins`
4. Add a new document:
   - **Document ID**: The user's UID (find in Authentication tab)
   - **Fields**: 
     - `email` (string): user's email
     - `createdAt` (timestamp): current date
     - `role` (string): `"super_admin"` or `"admin"`

Example document:
```json
{
  "email": "admin@example.com",
  "createdAt": "December 18, 2024 at 10:00:00 AM UTC+5:30",
  "role": "super_admin"
}
```

---

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server on port 3000 |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

### Cloud Functions Scripts

| Command | Description |
|---------|-------------|
| `npm run build` | Compile TypeScript |
| `npm run serve` | Run local emulator |
| `npm run deploy` | Deploy to Firebase |
| `npm run logs` | View function logs |

---

## 🚀 Deployment

### Deploy to Vercel (Recommended for Next.js)

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) and import your repository
3. Add environment variables in Vercel dashboard
4. Deploy

### Deploy to Firebase Hosting

```bash
# Build the Next.js app
npm run build

# Deploy everything
firebase deploy
```

---

## 🔍 Troubleshooting

### Songs not appearing after upload

1. Check browser console for Firestore index errors
2. Create the composite index as described in Step 6
3. Verify the user has admin privileges in `admins` collection

### CORS errors with audio files

```bash
# Verify CORS settings
gsutil cors get gs://YOUR_PROJECT_ID.appspot.com

# Reapply if needed
gsutil cors set cors.json gs://YOUR_PROJECT_ID.appspot.com
```

### Authentication issues

1. Ensure correct domains are authorized in Firebase Console:
   - Go to **Authentication → Settings → Authorized domains**
   - Add `localhost` and your production domain

### Firebase permission denied errors

1. Check if user is authenticated
2. Verify Firestore/Storage rules are deployed:
   ```bash
   firebase deploy --only firestore:rules,storage:rules
   ```

### Build errors

```bash
# Clear Next.js cache
rm -rf .next

# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## 📚 Tech Stack

| Category | Technology |
|----------|------------|
| **Framework** | Next.js 16 (App Router) |
| **Language** | TypeScript 5 |
| **Styling** | TailwindCSS 4 |
| **Database** | Firebase Firestore |
| **Storage** | Firebase Cloud Storage |
| **Auth** | Firebase Authentication |
| **Functions** | Firebase Cloud Functions |
| **State Management** | Zustand, TanStack Query |
| **UI Components** | Lucide React, React Icons |
| **Charts** | Recharts |

---

## 📄 License

This project is private and proprietary.

---

## 🤝 Support

For issues or questions, please contact the development team.
