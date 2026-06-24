# ☕ Coffee Hub

A premium social platform for coffee enthusiasts — combining community recipe sharing, AI-powered coffee recipe generation, and a Pinterest-meets-Reddit feel.

## ✨ Features

- **AI Coffee Hub Assistant** — Powered by Google Gemini 2.5 Flash. Asks one question at a time, generates structured recipes, save AI recipes to your hub with one click.
- **Full Auth** — Sign up / log in / log out with bcrypt + JWT (30-day session, httpOnly cookie).
- **Recipe Management** — Create / edit / delete / publish / draft. All fields: title, description, coffee type, ingredients, equipment, instructions, brew time, difficulty, serving size, strength, sweetness, milk preference, cover image.
- **Discover Page** — Search (name/ingredient/creator), filter by coffee type & difficulty, sort by Trending / New / Engagement.
- **Social** — Upvote, bookmark (cross-device sync), engagement scoring.
- **Profiles** — Bio, avatar upload, recipe gallery, achievement badges.
- **Gamification** — 7 achievements auto-awarded (First Recipe, Coffee Explorer, Coffee Master, Community Favorite, etc.).
- **Dashboard** — Published, drafts, bookmarks, AI chat history all in one place.
- **Image Uploads** — In-app upload, stored in MongoDB, served via cached endpoint.
- **Premium Design** — Warm coffee aesthetic (espresso brown + cream + soft gold), Playfair Display + Inter typography, smooth animations.

## 🛠️ Tech Stack

- **Frontend**: Next.js 14 (App Router) + React 18 + Tailwind CSS + shadcn/ui + Lucide icons + Sonner toasts
- **Backend**: Next.js API routes (single catch-all route)
- **Database**: MongoDB
- **Auth**: bcryptjs + jsonwebtoken (JWT in httpOnly cookie)
- **AI**: Google Gemini 2.5 Flash via direct REST API (called from a small Python helper)

## 📦 Project Structure

```
coffee-hub/
├── .env                              # Environment variables
├── package.json                      # Dependencies
├── next.config.js                    # Next.js config
├── tailwind.config.js                # Tailwind / shadcn theme
├── postcss.config.js                 # PostCSS
├── jsconfig.json                     # Path aliases (@/*)
├── components.json                   # shadcn config
├── scripts/
│   └── coffee_ai.py                  # Gemini AI helper (uses only Python stdlib)
├── app/
│   ├── layout.js                     # Root layout + Google Fonts
│   ├── page.js                       # Entire app UI (single-page-app pattern)
│   ├── globals.css                   # Coffee theme tokens
│   ├── providers.js                  # React Query + Theme providers
│   └── api/[[...path]]/route.js      # All API endpoints
├── components/ui/                    # shadcn/ui components (button, card, etc.)
├── hooks/                            # use-toast etc.
└── lib/utils.js                      # cn() helper
```

## 🚀 Setup

### 1. Install dependencies

```bash
yarn install
```

### 2. Configure environment variables

Create `.env` in the project root:

```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=coffee_hub
NEXT_PUBLIC_BASE_URL=http://localhost:3000
CORS_ORIGINS=*
GEMINI_API_KEY=YOUR_GEMINI_KEY_HERE
JWT_SECRET=any-long-random-string
```

Get a **free** Gemini API key from <https://aistudio.google.com/app/apikey>.

### 3. Start MongoDB

Make sure MongoDB is running locally on port 27017 (or update `MONGO_URL`).

### 4. Update the Python path in the API route (if needed)

The AI helper is called via `spawn('/root/.venv/bin/python3', ...)` in `app/api/[[...path]]/route.js`.

If your Python is at a different location, set `PYTHON_BIN=/usr/bin/python3` in `.env` or change the default in the route file.

The script `scripts/coffee_ai.py` uses **only Python stdlib** — no `pip install` needed.

### 5. Run the dev server

```bash
yarn dev
```

Open <http://localhost:3000>.

## 🔌 API Endpoints

| Method | Endpoint                          | Description                          |
|--------|-----------------------------------|--------------------------------------|
| POST   | `/api/auth/signup`                | Create account                       |
| POST   | `/api/auth/login`                 | Log in                               |
| POST   | `/api/auth/logout`                | Log out                              |
| GET    | `/api/auth/me`                    | Current user                         |
| PUT    | `/api/auth/profile`               | Update profile                       |
| GET    | `/api/recipes`                    | List recipes (with filters & search) |
| POST   | `/api/recipes`                    | Create recipe                        |
| GET    | `/api/recipes/:id`                | Get recipe                           |
| PUT    | `/api/recipes/:id`                | Update recipe                        |
| DELETE | `/api/recipes/:id`                | Delete recipe                        |
| POST   | `/api/bookmarks/:recipeId`        | Toggle bookmark                      |
| GET    | `/api/bookmarks`                  | List my bookmarks                    |
| POST   | `/api/upvotes/:recipeId`          | Toggle upvote                        |
| GET    | `/api/users/:username`            | Get user profile                     |
| POST   | `/api/ai/chat`                    | Send AI message                      |
| GET    | `/api/ai/sessions`                | List my chat sessions                |
| GET    | `/api/ai/sessions/:id`            | Get chat messages                    |
| DELETE | `/api/ai/sessions/:id`            | Delete chat                          |
| POST   | `/api/upload`                     | Upload image (base64 data URL)       |
| GET    | `/api/images/:id`                 | Serve uploaded image                 |

## 🎨 Design System

- **Color palette**: Espresso Brown `hsl(25 60% 22%)`, Cream `hsl(36 33% 97%)`, Soft Gold `hsl(35 70% 55%)`
- **Fonts**: Inter (body), Playfair Display (display headings)
- **Components**: All shadcn/ui primitives
- **Animations**: Tailwind transitions + custom fadeIn

## 📝 License

MIT — do whatever you want with it. ☕

---

Built with love and caffeine.
