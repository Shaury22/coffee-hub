# 🚀 Deploy Coffee Hub to Vercel — Step-by-Step Guide

Follow this guide top-to-bottom. Total time: **~15 minutes**. All steps are free.

---

## ✅ Prerequisites

You'll need to create these free accounts (if you don't have them):
- **GitHub** — https://github.com/signup
- **MongoDB Atlas** — https://www.mongodb.com/cloud/atlas/register
- **Vercel** — https://vercel.com/signup (sign in with GitHub — easiest)
- **Google AI Studio** — https://aistudio.google.com (for your Gemini API key — you already have one)

---

## STEP 1 — Set up MongoDB Atlas (5 min)

This gives you a cloud database, free forever.

1. Go to https://www.mongodb.com/cloud/atlas/register and sign up.
2. After login, click **"Build a Database"** → choose **M0 FREE** → pick any region close to you (e.g. AWS / N. Virginia / us-east-1) → click **Create Cluster**.
3. **Create a database user:**
   - Username: `coffeehub` (any name)
   - Password: click "Autogenerate Secure Password" → **COPY IT and save it somewhere safe** — you'll need it next.
   - Click **Create User**.
4. **Network Access:**
   - Click "Add IP Address" → **"ALLOW ACCESS FROM ANYWHERE"** (this is fine for free tier — adds `0.0.0.0/0`).
   - Click **Confirm**.
5. Wait ~2 minutes for the cluster to provision.
6. Once ready, click **"Connect"** on the cluster → choose **"Drivers"** (Node.js) → copy the connection string. It looks like:
   ```
   mongodb+srv://coffeehub:<password>@cluster0.xxxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
7. **Replace `<password>`** with the actual password you saved.
8. **Save this whole string** — this is your `MONGO_URL` for Vercel.

---

## STEP 2 — Push your code to GitHub (3 min)

1. Sign in / sign up at https://github.com.
2. Click **"+"** (top right) → **"New repository"**.
3. Repository name: **`coffee-hub`**
4. Set it to **Public** (Vercel free tier needs public OR you can do private with their integration).
5. Do NOT initialize with README (we already have one).
6. Click **"Create repository"**.
7. Now copy the commands shown — or follow these on your computer:

   ```bash
   # In the folder where you unzipped coffee-hub.zip:
   cd coffee-hub

   # Initialize git
   git init
   git add .
   git commit -m "Initial Coffee Hub commit"

   # Connect to your GitHub repo (replace YOUR-USERNAME)
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/coffee-hub.git
   git push -u origin main
   ```

   When prompted for password, use a **Personal Access Token**:
   - Go to https://github.com/settings/tokens
   - Click "Generate new token (classic)" → check `repo` scope → generate → copy the token → use as password.

8. Refresh your GitHub repo page — you should see all your files.

> 💡 **Tip:** if you're new to git, GitHub Desktop (https://desktop.github.com) is a graphical alternative — drag & drop your folder, click commit, click push.

### ⚠️ Important: Don't commit `.env`!

Before pushing, make sure your `.gitignore` already excludes `.env` (it does in the bundle). Otherwise, your Gemini key and JWT secret would be public.

---

## STEP 3 — Deploy to Vercel (5 min)

1. Go to https://vercel.com/signup and sign in with **GitHub** (easiest).
2. Click **"Add New..."** → **"Project"**.
3. Find **`coffee-hub`** in the list of GitHub repos → click **"Import"**.
4. **Configure project:**
   - Framework Preset: **Next.js** (auto-detected)
   - Project Name: **`coffee-hub`** ← this becomes part of your URL!
   - Root Directory: `.` (leave default)
   - Build settings: leave default
5. **Add Environment Variables** — click "Environment Variables" and add each one:

   | Key | Value |
   |---|---|
   | `MONGO_URL` | The Atlas connection string from Step 1 |
   | `DB_NAME` | `coffee_hub` |
   | `GEMINI_API_KEY` | Your Gemini key (`AIza...`) |
   | `JWT_SECRET` | Any long random string (e.g. mash your keyboard for 40+ chars) |

   ⚠️ **Don't add quotes around the values.** Just paste raw.

6. Click **"Deploy"**.
7. Wait ~2 minutes for the build. You'll see a celebration screen when done.
8. Click **"Visit"** → your site is live at:

   ## 🎉 **https://coffee-hub.vercel.app**

   (If the name was taken, Vercel will give you something like `coffee-hub-abc.vercel.app` — you can rename later.)

---

## STEP 4 — Test it!

1. Open `https://coffee-hub.vercel.app`
2. Click **Sign in** → **Sign up** with a new account
3. Click **AI Assistant** → ask "Make me an iced latte recipe"
4. Click **Save as recipe** when the AI generates one
5. Click **Discover** — your recipe should appear

If all of this works, **you're officially in production**. 🚀

---

## 🔧 Troubleshooting

### "Build failed" on Vercel
- Open the build log. Look for the error line in red.
- Most common: missing dependency. Add it to `package.json` and push again.

### "Failed to connect to MongoDB"
- Double-check `MONGO_URL` in Vercel env vars
- Make sure your Atlas password doesn't have special characters that need URL-encoding (`@` → `%40`, etc.)
- Verify Network Access in Atlas is set to `0.0.0.0/0`

### AI says "Missing GEMINI_API_KEY"
- Check the env var is named exactly `GEMINI_API_KEY` (case-sensitive)
- After adding/changing env vars in Vercel, click **"Redeploy"** on the latest deployment

### "Gemini 429" (rate limit)
- You've hit the free Gemini tier limit (60 requests/min)
- Wait a minute or upgrade in Google AI Studio

### Wrong URL — got `coffee-hub-xyz.vercel.app` instead of `coffee-hub.vercel.app`
- Someone else has the name. Go to **Settings → Domains** in your Vercel project and try alternative names.

---

## 🌐 Custom Domain (optional)

Want `coffeehub.com` instead of `coffee-hub.vercel.app`?

1. Buy a domain (Namecheap, Porkbun, Cloudflare ~$10/year)
2. In Vercel project → **Settings → Domains** → add your domain
3. Vercel shows you DNS records — paste them into your domain provider
4. Wait ~5 minutes for DNS propagation

Vercel auto-issues a free SSL certificate (https).

---

## 🔁 Future updates

Once deployed, every `git push` to your `main` branch auto-deploys to Vercel. So:

```bash
# Make changes locally, then:
git add .
git commit -m "Added comments feature"
git push
```

Vercel picks it up automatically. Within 1-2 minutes, the live site reflects your changes.

---

## 💸 Cost summary

| Service | Free tier | What you get |
|---|---|---|
| **Vercel** | Free forever | 100GB bandwidth / month, unlimited deploys |
| **MongoDB Atlas** | Free forever (M0) | 512 MB storage |
| **Google Gemini** | Free tier | ~60 requests/min, ~1500/day |
| **GitHub** | Free forever | Unlimited public repos |

**Total cost: $0/month.** Coffee Hub can serve thousands of users on free tiers.

---

## 🆘 Stuck?

Reach out for help on any step — I can walk through specific issues.

Happy brewing! ☕
— Built with love by Shaury
