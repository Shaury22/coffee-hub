import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

export const runtime = 'nodejs'
export const maxDuration = 30

// ============ MongoDB ============
let client
let db

async function connectToMongo() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
    db = client.db(process.env.DB_NAME)
    // Indexes
    await db.collection('users').createIndex({ username: 1 }, { unique: true })
    await db.collection('users').createIndex({ email: 1 }, { unique: true })
    await db.collection('recipes').createIndex({ author_id: 1 })
    await db.collection('recipes').createIndex({ created_at: -1 })
    await db.collection('recipes').createIndex({ upvote_count: -1 })
    await db.collection('bookmarks').createIndex({ user_id: 1, recipe_id: 1 }, { unique: true })
    await db.collection('upvotes').createIndex({ user_id: 1, recipe_id: 1 }, { unique: true })
    await db.collection('ai_sessions').createIndex({ user_id: 1, updated_at: -1 })
  }
  return db
}

// ============ CORS ============
function handleCORS(response) {
  response.headers.set('Access-Control-Allow-Origin', process.env.CORS_ORIGINS || '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  response.headers.set('Access-Control-Allow-Credentials', 'true')
  return response
}

export async function OPTIONS() {
  return handleCORS(new NextResponse(null, { status: 200 }))
}

// ============ Auth helpers ============
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret'

function signToken(user) {
  return jwt.sign({ uid: user.id, username: user.username }, JWT_SECRET, { expiresIn: '30d' })
}

function getTokenFromRequest(request) {
  const cookie = request.headers.get('cookie') || ''
  const m = cookie.match(/coffee_token=([^;]+)/)
  if (m) return m[1]
  const auth = request.headers.get('authorization')
  if (auth?.startsWith('Bearer ')) return auth.slice(7)
  return null
}

async function getUserFromRequest(request) {
  try {
    const token = getTokenFromRequest(request)
    if (!token) return null
    const decoded = jwt.verify(token, JWT_SECRET)
    const dbConn = await connectToMongo()
    const user = await dbConn.collection('users').findOne({ id: decoded.uid })
    return user || null
  } catch (e) {
    return null
  }
}

function publicUser(u) {
  if (!u) return null
  const { password, _id, ...rest } = u
  return rest
}

// ============ AI helper (pure JS — Vercel-compatible) ============
const COFFEE_SYSTEM = `You are Coffee Hub Assistant — a world-class coffee expert and friendly brewing guide.

You ONLY discuss coffee: recipes, brewing methods, equipment, beans, troubleshooting, flavor science, and coffee culture. Politely redirect any non-coffee questions back to coffee.

CONVERSATION STYLE:
- Ask ONE question at a time when gathering information for a personalized recipe.
- Be warm, concise, and confident — like a friendly barista, not a chatbot.
- Keep responses short and skimmable; use bullet points and short paragraphs.
- When you have enough info, generate a complete, well-structured recipe.

WHEN GENERATING A RECIPE, USE THIS EXACT MARKDOWN STRUCTURE so the app can parse it:

### Recipe: <Title>
**Coffee Type:** <e.g. Pour Over / Latte / Espresso>
**Brew Time:** <minutes>
**Difficulty:** <Easy / Medium / Hard>
**Serving Size:** <number> cup(s)
**Strength:** <Light / Medium / Strong>

**Ingredients:**
- <ingredient 1>
- <ingredient 2>

**Equipment:**
- <equipment 1>
- <equipment 2>

**Instructions:**
1. <step>
2. <step>

**Tasting Notes:** <1-2 sentences>
**Tip:** <1 pro tip>

Always end recipe responses with: "Want me to save this to your Coffee Hub?"`

async function callAI({ history, message }) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.EMERGENT_LLM_KEY
  if (!apiKey) throw new Error('Missing GEMINI_API_KEY')

  const contents = []
  for (const turn of (history || []).slice(-20)) {
    contents.push({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.text || '' }],
    })
  }
  contents.push({ role: 'user', parts: [{ text: message }] })

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: COFFEE_SYSTEM }] },
      contents,
      generationConfig: { temperature: 0.5, maxOutputTokens: 1200 },
    }),
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Gemini ${res.status}: ${err.slice(0, 300)}`)
  }
  const data = await res.json()
  const parts = data?.candidates?.[0]?.content?.parts || []
  const text = parts.map((p) => p.text || '').join('')
  return text || "Sorry, I couldn't generate a response. Try rephrasing?"
}

// ============ Achievement helpers ============
const ACHIEVEMENTS = {
  first_recipe: { name: 'First Recipe', icon: '☕', description: 'Published your first recipe' },
  first_bookmark: { name: 'First Bookmark', icon: '🔖', description: 'Saved your first recipe' },
  first_upvote: { name: 'First Upvote', icon: '⬆️', description: 'Upvoted your first recipe' },
  coffee_explorer: { name: 'Coffee Explorer', icon: '🗺️', description: 'Bookmarked 5+ recipes' },
  coffee_expert: { name: 'Coffee Expert', icon: '🎓', description: 'Published 5+ recipes' },
  coffee_master: { name: 'Coffee Master', icon: '👑', description: 'Published 10+ recipes' },
  community_favorite: { name: 'Community Favorite', icon: '⭐', description: 'Received 10+ upvotes' },
}

async function updateAchievements(userId) {
  const dbConn = await connectToMongo()
  const user = await dbConn.collection('users').findOne({ id: userId })
  if (!user) return
  const recipes = await dbConn.collection('recipes').countDocuments({ author_id: userId })
  const bookmarks = await dbConn.collection('bookmarks').countDocuments({ user_id: userId })
  const upvotesGiven = await dbConn.collection('upvotes').countDocuments({ user_id: userId })
  const userRecipes = await dbConn.collection('recipes').find({ author_id: userId }).toArray()
  const upvotesReceived = userRecipes.reduce((s, r) => s + (r.upvote_count || 0), 0)

  const earned = new Set(user.achievements || [])
  if (recipes >= 1) earned.add('first_recipe')
  if (bookmarks >= 1) earned.add('first_bookmark')
  if (upvotesGiven >= 1) earned.add('first_upvote')
  if (bookmarks >= 5) earned.add('coffee_explorer')
  if (recipes >= 5) earned.add('coffee_expert')
  if (recipes >= 10) earned.add('coffee_master')
  if (upvotesReceived >= 10) earned.add('community_favorite')

  await dbConn.collection('users').updateOne(
    { id: userId },
    { $set: { achievements: Array.from(earned), upvotes_received: upvotesReceived } }
  )
}

// ============ Main router ============
async function handleRoute(request, { params }) {
  const resolvedParams = await Promise.resolve(params)
  const { path: pathArr = [] } = resolvedParams
  const route = '/' + pathArr.join('/')
  const method = request.method

  try {
    const dbConn = await connectToMongo()

    // ---------- AUTH ----------
    if (route === '/auth/signup' && method === 'POST') {
      const body = await request.json()
      const { username, email, password, displayName } = body
      if (!username || !email || !password) {
        return handleCORS(NextResponse.json({ error: 'Missing fields' }, { status: 400 }))
      }
      const exists = await dbConn.collection('users').findOne({
        $or: [{ username: username.toLowerCase() }, { email: email.toLowerCase() }],
      })
      if (exists) return handleCORS(NextResponse.json({ error: 'User exists' }, { status: 409 }))
      const hashed = await bcrypt.hash(password, 10)
      const user = {
        id: uuidv4(),
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        password: hashed,
        display_name: displayName || username,
        bio: '',
        profile_photo: '',
        achievements: [],
        upvotes_received: 0,
        created_at: new Date(),
      }
      await dbConn.collection('users').insertOne(user)
      const token = signToken(user)
      const res = NextResponse.json({ user: publicUser(user), token })
      res.headers.set(
        'Set-Cookie',
        `coffee_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
      )
      return handleCORS(res)
    }

    if (route === '/auth/login' && method === 'POST') {
      const { email, password } = await request.json()
      const user = await dbConn.collection('users').findOne({
        $or: [{ email: email?.toLowerCase() }, { username: email?.toLowerCase() }],
      })
      if (!user) return handleCORS(NextResponse.json({ error: 'Invalid credentials' }, { status: 401 }))
      const ok = await bcrypt.compare(password, user.password)
      if (!ok) return handleCORS(NextResponse.json({ error: 'Invalid credentials' }, { status: 401 }))
      const token = signToken(user)
      const res = NextResponse.json({ user: publicUser(user), token })
      res.headers.set(
        'Set-Cookie',
        `coffee_token=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`
      )
      return handleCORS(res)
    }

    if (route === '/auth/logout' && method === 'POST') {
      const res = NextResponse.json({ ok: true })
      res.headers.set('Set-Cookie', 'coffee_token=; Path=/; Max-Age=0')
      return handleCORS(res)
    }

    if (route === '/auth/me' && method === 'GET') {
      const user = await getUserFromRequest(request)
      return handleCORS(NextResponse.json({ user: publicUser(user) }))
    }

    if (route === '/auth/profile' && method === 'PUT') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const body = await request.json()
      const update = {}
      ;['display_name', 'bio', 'profile_photo'].forEach((k) => {
        if (body[k] !== undefined) update[k] = body[k]
      })
      await dbConn.collection('users').updateOne({ id: user.id }, { $set: update })
      const updated = await dbConn.collection('users').findOne({ id: user.id })
      return handleCORS(NextResponse.json({ user: publicUser(updated) }))
    }

    // ---------- IMAGE UPLOAD (base64 in Mongo) ----------
    if (route === '/upload' && method === 'POST') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const { dataUrl } = await request.json()
      if (!dataUrl?.startsWith('data:image/'))
        return handleCORS(NextResponse.json({ error: 'Invalid image' }, { status: 400 }))
      // Limit ~3MB base64
      if (dataUrl.length > 4_500_000)
        return handleCORS(NextResponse.json({ error: 'Image too large (max ~3MB)' }, { status: 400 }))
      const id = uuidv4()
      await dbConn.collection('images').insertOne({
        id,
        data_url: dataUrl,
        owner_id: user.id,
        created_at: new Date(),
      })
      return handleCORS(NextResponse.json({ id, url: `/api/images/${id}` }))
    }

    if (pathArr[0] === 'images' && pathArr[1] && method === 'GET') {
      const img = await dbConn.collection('images').findOne({ id: pathArr[1] })
      if (!img) return new NextResponse('Not found', { status: 404 })
      const match = img.data_url.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/)
      if (!match) return new NextResponse('Bad image', { status: 400 })
      const buf = Buffer.from(match[2], 'base64')
      return new NextResponse(buf, {
        status: 200,
        headers: {
          'Content-Type': match[1],
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      })
    }

    // ---------- RECIPES ----------
    if (route === '/recipes' && method === 'GET') {
      const url = new URL(request.url)
      const q = url.searchParams.get('q')?.toLowerCase()
      const coffeeType = url.searchParams.get('coffee_type')
      const difficulty = url.searchParams.get('difficulty')
      const sort = url.searchParams.get('sort') || 'recent'
      const authorId = url.searchParams.get('author_id')
      const limit = Math.min(parseInt(url.searchParams.get('limit') || '40'), 100)

      const filter = { published: true }
      if (authorId) {
        filter.author_id = authorId
        delete filter.published
      }
      if (coffeeType && coffeeType !== 'all') filter.coffee_type = coffeeType
      if (difficulty && difficulty !== 'all') filter.difficulty = difficulty
      if (q) {
        filter.$or = [
          { title: { $regex: q, $options: 'i' } },
          { description: { $regex: q, $options: 'i' } },
          { ingredients: { $regex: q, $options: 'i' } },
          { 'author.display_name': { $regex: q, $options: 'i' } },
          { 'author.username': { $regex: q, $options: 'i' } },
        ]
      }
      const sortObj =
        sort === 'trending' || sort === 'upvotes'
          ? { upvote_count: -1, created_at: -1 }
          : sort === 'engagement'
          ? { engagement: -1, created_at: -1 }
          : { created_at: -1 }
      const recipes = await dbConn
        .collection('recipes')
        .find(filter)
        .sort(sortObj)
        .limit(limit)
        .toArray()
      const user = await getUserFromRequest(request)
      let bookmarkedIds = new Set()
      let upvotedIds = new Set()
      if (user) {
        const bms = await dbConn.collection('bookmarks').find({ user_id: user.id }).toArray()
        bookmarkedIds = new Set(bms.map((b) => b.recipe_id))
        const ups = await dbConn.collection('upvotes').find({ user_id: user.id }).toArray()
        upvotedIds = new Set(ups.map((b) => b.recipe_id))
      }
      const cleaned = recipes.map(({ _id, ...r }) => ({
        ...r,
        is_bookmarked: bookmarkedIds.has(r.id),
        is_upvoted: upvotedIds.has(r.id),
      }))
      return handleCORS(NextResponse.json(cleaned))
    }

    if (route === '/recipes' && method === 'POST') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const body = await request.json()
      const recipe = {
        id: uuidv4(),
        title: body.title || 'Untitled Recipe',
        description: body.description || '',
        coffee_type: body.coffee_type || 'Other',
        ingredients: body.ingredients || '',
        equipment: body.equipment || '',
        instructions: body.instructions || '',
        brew_time: body.brew_time || '',
        difficulty: body.difficulty || 'Easy',
        serving_size: body.serving_size || 1,
        strength: body.strength || 'Medium',
        sweetness: body.sweetness || 'Medium',
        milk_preference: body.milk_preference || 'None',
        tags: body.tags || [],
        image_url: body.image_url || '',
        author_id: user.id,
        author: {
          id: user.id,
          username: user.username,
          display_name: user.display_name,
          profile_photo: user.profile_photo || '',
        },
        upvote_count: 0,
        bookmark_count: 0,
        engagement: 0,
        published: body.published !== false,
        created_at: new Date(),
        updated_at: new Date(),
      }
      await dbConn.collection('recipes').insertOne(recipe)
      await updateAchievements(user.id)
      const { _id, ...clean } = recipe
      return handleCORS(NextResponse.json(clean))
    }

    if (pathArr[0] === 'recipes' && pathArr[1] && method === 'GET') {
      const recipe = await dbConn.collection('recipes').findOne({ id: pathArr[1] })
      if (!recipe) return handleCORS(NextResponse.json({ error: 'Not found' }, { status: 404 }))
      const user = await getUserFromRequest(request)
      let is_bookmarked = false
      let is_upvoted = false
      if (user) {
        is_bookmarked = !!(await dbConn
          .collection('bookmarks')
          .findOne({ user_id: user.id, recipe_id: recipe.id }))
        is_upvoted = !!(await dbConn
          .collection('upvotes')
          .findOne({ user_id: user.id, recipe_id: recipe.id }))
      }
      const { _id, ...clean } = recipe
      return handleCORS(NextResponse.json({ ...clean, is_bookmarked, is_upvoted }))
    }

    if (pathArr[0] === 'recipes' && pathArr[1] && method === 'PUT') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const recipe = await dbConn.collection('recipes').findOne({ id: pathArr[1] })
      if (!recipe) return handleCORS(NextResponse.json({ error: 'Not found' }, { status: 404 }))
      if (recipe.author_id !== user.id)
        return handleCORS(NextResponse.json({ error: 'Forbidden' }, { status: 403 }))
      const body = await request.json()
      const allowed = [
        'title', 'description', 'coffee_type', 'ingredients', 'equipment',
        'instructions', 'brew_time', 'difficulty', 'serving_size', 'strength',
        'sweetness', 'milk_preference', 'tags', 'image_url', 'published',
      ]
      const update = { updated_at: new Date() }
      allowed.forEach((k) => { if (body[k] !== undefined) update[k] = body[k] })
      await dbConn.collection('recipes').updateOne({ id: pathArr[1] }, { $set: update })
      const updated = await dbConn.collection('recipes').findOne({ id: pathArr[1] })
      const { _id, ...clean } = updated
      return handleCORS(NextResponse.json(clean))
    }

    if (pathArr[0] === 'recipes' && pathArr[1] && method === 'DELETE') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const recipe = await dbConn.collection('recipes').findOne({ id: pathArr[1] })
      if (!recipe) return handleCORS(NextResponse.json({ error: 'Not found' }, { status: 404 }))
      if (recipe.author_id !== user.id)
        return handleCORS(NextResponse.json({ error: 'Forbidden' }, { status: 403 }))
      await dbConn.collection('recipes').deleteOne({ id: pathArr[1] })
      await dbConn.collection('bookmarks').deleteMany({ recipe_id: pathArr[1] })
      await dbConn.collection('upvotes').deleteMany({ recipe_id: pathArr[1] })
      return handleCORS(NextResponse.json({ ok: true }))
    }

    // ---------- BOOKMARKS ----------
    if (pathArr[0] === 'bookmarks' && pathArr[1] && method === 'POST') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const recipeId = pathArr[1]
      const existing = await dbConn
        .collection('bookmarks')
        .findOne({ user_id: user.id, recipe_id: recipeId })
      if (existing) {
        await dbConn.collection('bookmarks').deleteOne({ _id: existing._id })
        await dbConn
          .collection('recipes')
          .updateOne({ id: recipeId }, { $inc: { bookmark_count: -1, engagement: -1 } })
        return handleCORS(NextResponse.json({ bookmarked: false }))
      }
      await dbConn.collection('bookmarks').insertOne({
        id: uuidv4(),
        user_id: user.id,
        recipe_id: recipeId,
        created_at: new Date(),
      })
      await dbConn
        .collection('recipes')
        .updateOne({ id: recipeId }, { $inc: { bookmark_count: 1, engagement: 1 } })
      await updateAchievements(user.id)
      return handleCORS(NextResponse.json({ bookmarked: true }))
    }

    if (route === '/bookmarks' && method === 'GET') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json([]))
      const bms = await dbConn
        .collection('bookmarks')
        .find({ user_id: user.id })
        .sort({ created_at: -1 })
        .toArray()
      const ids = bms.map((b) => b.recipe_id)
      const recipes = await dbConn.collection('recipes').find({ id: { $in: ids } }).toArray()
      const cleaned = recipes.map(({ _id, ...r }) => ({ ...r, is_bookmarked: true }))
      return handleCORS(NextResponse.json(cleaned))
    }

    // ---------- UPVOTES ----------
    if (pathArr[0] === 'upvotes' && pathArr[1] && method === 'POST') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const recipeId = pathArr[1]
      const existing = await dbConn
        .collection('upvotes')
        .findOne({ user_id: user.id, recipe_id: recipeId })
      const recipe = await dbConn.collection('recipes').findOne({ id: recipeId })
      if (!recipe) return handleCORS(NextResponse.json({ error: 'Not found' }, { status: 404 }))
      if (existing) {
        await dbConn.collection('upvotes').deleteOne({ _id: existing._id })
        await dbConn
          .collection('recipes')
          .updateOne({ id: recipeId }, { $inc: { upvote_count: -1, engagement: -2 } })
        await updateAchievements(recipe.author_id)
        return handleCORS(NextResponse.json({ upvoted: false }))
      }
      await dbConn.collection('upvotes').insertOne({
        id: uuidv4(),
        user_id: user.id,
        recipe_id: recipeId,
        created_at: new Date(),
      })
      await dbConn
        .collection('recipes')
        .updateOne({ id: recipeId }, { $inc: { upvote_count: 1, engagement: 2 } })
      await updateAchievements(user.id)
      await updateAchievements(recipe.author_id)
      return handleCORS(NextResponse.json({ upvoted: true }))
    }

    // ---------- USERS ----------
    if (pathArr[0] === 'users' && pathArr[1] && method === 'GET') {
      const u = await dbConn.collection('users').findOne({ username: pathArr[1].toLowerCase() })
      if (!u) return handleCORS(NextResponse.json({ error: 'Not found' }, { status: 404 }))
      const recipeCount = await dbConn.collection('recipes').countDocuments({ author_id: u.id })
      return handleCORS(NextResponse.json({ ...publicUser(u), recipe_count: recipeCount }))
    }

    // ---------- AI ----------
    if (route === '/ai/sessions' && method === 'GET') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json([]))
      const sessions = await dbConn
        .collection('ai_sessions')
        .find({ user_id: user.id })
        .sort({ updated_at: -1 })
        .limit(40)
        .toArray()
      const cleaned = sessions.map(({ _id, messages, ...s }) => ({
        ...s,
        message_count: messages?.length || 0,
      }))
      return handleCORS(NextResponse.json(cleaned))
    }

    if (pathArr[0] === 'ai' && pathArr[1] === 'sessions' && pathArr[2] && method === 'GET') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const session = await dbConn
        .collection('ai_sessions')
        .findOne({ id: pathArr[2], user_id: user.id })
      if (!session) return handleCORS(NextResponse.json({ error: 'Not found' }, { status: 404 }))
      const { _id, ...clean } = session
      return handleCORS(NextResponse.json(clean))
    }

    if (route === '/ai/chat' && method === 'POST') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      const { session_id, message } = await request.json()
      if (!message) return handleCORS(NextResponse.json({ error: 'Message required' }, { status: 400 }))

      let session
      if (session_id) {
        session = await dbConn
          .collection('ai_sessions')
          .findOne({ id: session_id, user_id: user.id })
      }
      if (!session) {
        session = {
          id: uuidv4(),
          user_id: user.id,
          title: message.slice(0, 60),
          messages: [],
          created_at: new Date(),
          updated_at: new Date(),
        }
        await dbConn.collection('ai_sessions').insertOne(session)
      }

      const history = session.messages || []
      const aiText = await callAI({ history, message })

      const userMsg = { role: 'user', text: message, ts: new Date() }
      const aiMsg = { role: 'assistant', text: aiText, ts: new Date() }
      await dbConn.collection('ai_sessions').updateOne(
        { id: session.id },
        {
          $push: { messages: { $each: [userMsg, aiMsg] } },
          $set: { updated_at: new Date() },
        }
      )

      return handleCORS(
        NextResponse.json({ session_id: session.id, reply: aiText })
      )
    }

    if (pathArr[0] === 'ai' && pathArr[1] === 'sessions' && pathArr[2] && method === 'DELETE') {
      const user = await getUserFromRequest(request)
      if (!user) return handleCORS(NextResponse.json({ error: 'Unauthorized' }, { status: 401 }))
      await dbConn.collection('ai_sessions').deleteOne({ id: pathArr[2], user_id: user.id })
      return handleCORS(NextResponse.json({ ok: true }))
    }

    // ---------- ROOT ----------
    if ((route === '/' || route === '/root') && method === 'GET') {
      return handleCORS(NextResponse.json({ message: 'Coffee Hub API ☕' }))
    }

    return handleCORS(NextResponse.json({ error: `Route ${route} not found` }, { status: 404 }))
  } catch (error) {
    console.error('API Error:', error)
    return handleCORS(
      NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
    )
  }
}

export const GET = handleRoute
export const POST = handleRoute
export const PUT = handleRoute
export const DELETE = handleRoute
export const PATCH = handleRoute
