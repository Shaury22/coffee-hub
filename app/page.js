'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Coffee, Search, Sparkles, PlusCircle, Bookmark, ArrowUp, LogOut, User, Home, Compass, MessageCircle, LayoutDashboard, Send, Trash2, Edit, X, Loader2, ChefHat, Award, Filter, Heart, Github, Twitter, Instagram, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { toast, Toaster } from 'sonner'

const HERO_IMG = 'https://images.pexels.com/photos/6747870/pexels-photo-6747870.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940'
const BEANS_IMG = 'https://images.pexels.com/photos/33015766/pexels-photo-33015766.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940'
const FEATURE_IMG = 'https://images.pexels.com/photos/4913342/pexels-photo-4913342.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940'
const POUR_IMG = 'https://images.unsplash.com/photo-1582142507449-a6d837657400?crop=entropy&cs=srgb&fm=jpg&w=940&q=85'

const COFFEE_TYPES = ['Espresso','Latte','Cappuccino','Cold Brew','Pour Over','French Press','AeroPress','Turkish Coffee','Iced Coffee','Other']
const DIFFICULTIES = ['Easy','Medium','Hard']
const STRENGTHS = ['Light','Medium','Strong']
const SWEETNESS = ['None','Light','Medium','Sweet']
const MILK_PREFS = ['None','Whole','Skim','Oat','Almond','Soy','Coconut']

// ====================== Utilities ======================
async function api(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = { error: text } }
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

function fileToDataUrl(file) {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result)
    r.onerror = rej
    r.readAsDataURL(file)
  })
}

function renderMarkdown(text) {
  if (!text) return ''
  let html = text
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^### (.*$)/gm, '<h3>$1</h3>')
    .replace(/^## (.*$)/gm, '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/^\* (.*$)/gm, '<li>$1</li>')
    .replace(/^- (.*$)/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.*$)/gm, '<li>$2</li>')
  html = html.replace(/(<li>[\s\S]+?<\/li>)/g, (m) => `<ul>${m}</ul>`)
  html = html.replace(/<\/ul>\s*<ul>/g, '')
  html = html.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br/>')
  return `<p>${html}</p>`
}

// Parse AI markdown recipe into structured object
function parseAIRecipe(text) {
  const get = (re) => { const m = text.match(re); return m ? m[1].trim() : '' }
  const title = get(/###\s*Recipe:\s*(.+)/i)
  if (!title) return null
  const coffee_type = get(/\*\*Coffee Type:\*\*\s*(.+)/i)
  const brew_time = get(/\*\*Brew Time:\*\*\s*(.+)/i)
  const difficulty = get(/\*\*Difficulty:\*\*\s*(.+)/i)
  const serving_size = parseInt(get(/\*\*Serving Size:\*\*\s*(\d+)/i)) || 1
  const strength = get(/\*\*Strength:\*\*\s*(.+)/i)
  const grab = (label) => {
    const re = new RegExp(`\\*\\*${label}:\\*\\*([\\s\\S]+?)(?=\\n\\*\\*|$)`, 'i')
    const m = text.match(re); return m ? m[1].trim() : ''
  }
  return {
    title,
    coffee_type: COFFEE_TYPES.find(t => t.toLowerCase() === coffee_type.toLowerCase()) || 'Other',
    brew_time,
    difficulty: DIFFICULTIES.find(d => d.toLowerCase() === difficulty.toLowerCase()) || 'Easy',
    serving_size,
    strength: STRENGTHS.find(s => s.toLowerCase() === strength.toLowerCase()) || 'Medium',
    ingredients: grab('Ingredients'),
    equipment: grab('Equipment'),
    instructions: grab('Instructions'),
    description: grab('Tasting Notes') || 'AI-generated coffee recipe',
    tags: ['ai-generated'],
    sweetness: 'Medium',
    milk_preference: 'None',
    image_url: '',
  }
}

// ====================== App ======================
export default function App() {
  const [user, setUser] = useState(null)
  const [view, setView] = useState({ name: 'discover' })
  const [authOpen, setAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState('login')
  const [loadingUser, setLoadingUser] = useState(true)

  useEffect(() => {
    api('/auth/me').then((d) => { setUser(d.user); setLoadingUser(false) }).catch(() => setLoadingUser(false))
  }, [])

  const requireAuth = (then) => {
    if (!user) { setAuthMode('login'); setAuthOpen(true); return false }
    then?.(); return true
  }

  return (
    <div className="min-h-screen bg-background">
      <Toaster richColors position="top-center" />
      <TopNav user={user} view={view} setView={setView} onSignIn={() => { setAuthMode('login'); setAuthOpen(true) }} onSignOut={async () => { await api('/auth/logout', { method: 'POST' }); setUser(null); setView({ name: 'discover' }); toast.success('Signed out') }} requireAuth={requireAuth} />

      <main className="container mx-auto px-4 py-6 max-w-6xl">
        {view.name === 'discover' && <DiscoverView user={user} setView={setView} requireAuth={requireAuth} />}
        {view.name === 'recipe' && <RecipeView id={view.id} setView={setView} user={user} requireAuth={requireAuth} />}
        {view.name === 'ai' && <AIView user={user} requireAuth={requireAuth} setView={setView} />}
        {view.name === 'create' && <CreateRecipeView user={user} setView={setView} initial={view.initial} editingId={view.editingId} />}
        {view.name === 'dashboard' && <DashboardView user={user} setView={setView} requireAuth={requireAuth} />}
        {view.name === 'profile' && <ProfileView username={view.username} setView={setView} currentUser={user} setUser={setUser} />}
        {view.name === 'about' && <AboutView setView={setView} requireAuth={requireAuth} />}
      </main>

      <Footer setView={setView} />

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} mode={authMode} setMode={setAuthMode} onSuccess={(u) => { setUser(u); setAuthOpen(false); toast.success('Welcome to Coffee Hub ☕') }} />
    </div>
  )
}

// ====================== Top Nav ======================
function TopNav({ user, view, setView, onSignIn, onSignOut, requireAuth }) {
  const navItem = (name, label, Icon) => (
    <button onClick={() => setView({ name })} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition ${view.name === name ? 'bg-primary text-primary-foreground' : 'text-foreground/70 hover:bg-muted hover:text-foreground'}`}>
      <Icon className="w-4 h-4" /> <span className="hidden md:inline">{label}</span>
    </button>
  )
  return (
    <header className="sticky top-0 z-40 backdrop-blur bg-background/85 border-b border-border">
      <div className="container mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
        <button onClick={() => setView({ name: 'discover' })} className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-xl coffee-gradient flex items-center justify-center shadow-md">
            <Coffee className="w-5 h-5 text-amber-100" />
          </div>
          <div className="flex flex-col items-start leading-none">
            <span className="font-display font-bold text-xl tracking-tight">Coffee Hub</span>
            <span className="text-[10px] text-muted-foreground hidden sm:inline">by Shaury</span>
          </div>
        </button>
        <nav className="flex items-center gap-1">
          {navItem('discover', 'Discover', Compass)}
          {navItem('ai', 'AI Assistant', Sparkles)}
          <button onClick={() => requireAuth(() => setView({ name: 'create' }))} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-foreground/70 hover:bg-muted hover:text-foreground transition">
            <PlusCircle className="w-4 h-4" /> <span className="hidden md:inline">Create</span>
          </button>
          {user && navItem('dashboard', 'Dashboard', LayoutDashboard)}
          {navItem('about', 'About', Info)}
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-2">
              <button onClick={() => setView({ name: 'profile', username: user.username })} className="flex items-center gap-2 hover:bg-muted rounded-lg p-1 pr-2 transition">
                <Avatar className="w-8 h-8"><AvatarImage src={user.profile_photo} /><AvatarFallback className="bg-accent text-accent-foreground text-xs">{user.display_name?.[0]?.toUpperCase() || 'C'}</AvatarFallback></Avatar>
                <span className="text-sm font-medium hidden sm:inline">{user.display_name}</span>
              </button>
              <Button variant="ghost" size="icon" onClick={onSignOut}><LogOut className="w-4 h-4" /></Button>
            </div>
          ) : (
            <Button onClick={onSignIn} className="bg-primary hover:bg-primary/90">Sign in</Button>
          )}
        </div>
      </div>
    </header>
  )
}

// ====================== Auth Dialog ======================
function AuthDialog({ open, onOpenChange, mode, setMode, onSuccess }) {
  const [form, setForm] = useState({ username: '', email: '', password: '', displayName: '' })
  const [loading, setLoading] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/signup'
      const data = await api(path, { method: 'POST', body: JSON.stringify(form) })
      onSuccess(data.user)
    } catch (err) { toast.error(err.message) } finally { setLoading(false) }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{mode === 'login' ? 'Welcome back' : 'Join Coffee Hub'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          {mode === 'signup' && (
            <>
              <Input placeholder="Username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
              <Input placeholder="Display name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
            </>
          )}
          <Input placeholder={mode === 'login' ? 'Email or username' : 'Email'} type={mode === 'login' ? 'text' : 'email'} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <Input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <Button type="submit" disabled={loading} className="w-full bg-primary">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : mode === 'login' ? 'Sign in' : 'Create account'}</Button>
          <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')} className="w-full text-sm text-muted-foreground hover:text-foreground transition">
            {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ====================== Discover ======================
function DiscoverView({ user, setView, requireAuth }) {
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [coffeeType, setCoffeeType] = useState('all')
  const [difficulty, setDifficulty] = useState('all')
  const [sort, setSort] = useState('trending')

  const load = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (q) params.set('q', q)
      if (coffeeType !== 'all') params.set('coffee_type', coffeeType)
      if (difficulty !== 'all') params.set('difficulty', difficulty)
      params.set('sort', sort)
      const data = await api('/recipes?' + params.toString())
      setRecipes(data)
    } catch (e) { toast.error(e.message) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [coffeeType, difficulty, sort])
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t) }, [q])

  return (
    <div className="space-y-8 fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl coffee-gradient text-amber-50">
        <div className="absolute inset-0 opacity-30">
          <img src={HERO_IMG} alt="" className="w-full h-full object-cover" />
        </div>
        <div className="relative z-10 grid md:grid-cols-2 gap-6 p-8 md:p-12 items-center">
          <div>
            <Badge className="bg-amber-200/20 text-amber-100 border-amber-200/30 mb-4">☕ Where coffee lovers brew together</Badge>
            <h1 className="font-display text-4xl md:text-5xl font-bold leading-tight mb-3">Discover, brew & share the perfect cup.</h1>
            <p className="text-amber-100/80 mb-6 text-lg">Personalized recipes from our AI Coffee Hub Assistant, plus thousands of recipes crafted by passionate baristas.</p>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => setView({ name: 'ai' })} className="bg-amber-200 text-stone-900 hover:bg-amber-300 font-semibold"><Sparkles className="w-4 h-4 mr-2" />Try AI Assistant</Button>
              <Button variant="outline" onClick={() => requireAuth(() => setView({ name: 'create' }))} className="border-amber-200/40 text-amber-100 hover:bg-amber-100/10 bg-transparent">Share your recipe</Button>
            </div>
          </div>
          <div className="hidden md:block relative">
            <img src={FEATURE_IMG} alt="Latte" className="w-full h-64 object-cover rounded-xl shadow-2xl" />
          </div>
        </div>
      </section>

      {/* Filters */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search recipes, ingredients, creators..." className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select value={coffeeType} onValueChange={setCoffeeType}>
            <SelectTrigger className="md:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All coffee types</SelectItem>
              {COFFEE_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={difficulty} onValueChange={setDifficulty}>
            <SelectTrigger className="md:w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any difficulty</SelectItem>
              {DIFFICULTIES.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Tabs value={sort} onValueChange={setSort}>
          <TabsList>
            <TabsTrigger value="trending">🔥 Trending</TabsTrigger>
            <TabsTrigger value="recent">✨ New</TabsTrigger>
            <TabsTrigger value="engagement">💬 Engagement</TabsTrigger>
          </TabsList>
        </Tabs>
      </section>

      {/* Recipes */}
      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : recipes.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {recipes.map(r => <RecipeCard key={r.id} recipe={r} onOpen={() => setView({ name: 'recipe', id: r.id })} onAuthor={() => setView({ name: 'profile', username: r.author.username })} user={user} requireAuth={requireAuth} onUpdated={load} />)}
        </div>
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <Card className="text-center py-16 border-dashed">
      <CardContent className="space-y-3">
        <Coffee className="w-12 h-12 mx-auto text-muted-foreground" />
        <h3 className="font-display text-xl">No recipes found</h3>
        <p className="text-muted-foreground text-sm">Try adjusting your filters or be the first to share a recipe.</p>
      </CardContent>
    </Card>
  )
}

// ====================== Recipe Card ======================
function RecipeCard({ recipe, onOpen, onAuthor, user, requireAuth, onUpdated }) {
  const [r, setR] = useState(recipe)
  useEffect(() => setR(recipe), [recipe])
  const toggleUpvote = async (e) => {
    e.stopPropagation()
    if (!requireAuth()) return
    try {
      const d = await api(`/upvotes/${r.id}`, { method: 'POST' })
      setR(s => ({ ...s, is_upvoted: d.upvoted, upvote_count: s.upvote_count + (d.upvoted ? 1 : -1) }))
    } catch (e) { toast.error(e.message) }
  }
  const toggleBookmark = async (e) => {
    e.stopPropagation()
    if (!requireAuth()) return
    try {
      const d = await api(`/bookmarks/${r.id}`, { method: 'POST' })
      setR(s => ({ ...s, is_bookmarked: d.bookmarked, bookmark_count: s.bookmark_count + (d.bookmarked ? 1 : -1) }))
      toast.success(d.bookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks')
    } catch (e) { toast.error(e.message) }
  }
  const bg = r.image_url || (r.coffee_type === 'Cold Brew' || r.coffee_type === 'Iced Coffee' ? POUR_IMG : FEATURE_IMG)
  return (
    <Card onClick={onOpen} className="recipe-card overflow-hidden cursor-pointer group">
      <div className="relative h-44 bg-muted overflow-hidden">
        <img src={bg} alt={r.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
        <Badge className="absolute top-3 left-3 bg-stone-900/70 text-amber-100 border-0 backdrop-blur">{r.coffee_type}</Badge>
        <button onClick={toggleBookmark} className={`absolute top-3 right-3 w-9 h-9 rounded-full backdrop-blur flex items-center justify-center transition ${r.is_bookmarked ? 'bg-accent text-accent-foreground' : 'bg-stone-900/50 text-white hover:bg-stone-900/70'}`}>
          <Bookmark className={`w-4 h-4 ${r.is_bookmarked ? 'fill-current' : ''}`} />
        </button>
      </div>
      <CardContent className="p-4 space-y-3">
        <h3 className="font-display font-bold text-lg leading-tight line-clamp-2 group-hover:text-primary transition">{r.title}</h3>
        <p className="text-sm text-muted-foreground line-clamp-2">{r.description}</p>
        <div className="flex items-center justify-between pt-1">
          <button onClick={(e) => { e.stopPropagation(); onAuthor() }} className="flex items-center gap-2 hover:text-primary transition">
            <Avatar className="w-6 h-6"><AvatarImage src={r.author?.profile_photo} /><AvatarFallback className="text-[10px] bg-secondary">{r.author?.display_name?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
            <span className="text-xs font-medium">{r.author?.display_name}</span>
          </button>
          <div className="flex items-center gap-3 text-xs">
            <button onClick={toggleUpvote} className={`flex items-center gap-1 transition ${r.is_upvoted ? 'text-accent font-semibold' : 'text-muted-foreground hover:text-foreground'}`}>
              <ArrowUp className={`w-4 h-4 ${r.is_upvoted ? 'fill-current' : ''}`} /> {r.upvote_count}
            </button>
            <span className="flex items-center gap-1 text-muted-foreground"><Bookmark className="w-3.5 h-3.5" /> {r.bookmark_count}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ====================== Recipe Detail ======================
function RecipeView({ id, setView, user, requireAuth }) {
  const [r, setR] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => { api(`/recipes/${id}`).then(d => { setR(d); setLoading(false) }).catch(e => { toast.error(e.message); setLoading(false) }) }, [id])
  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
  if (!r) return <div>Recipe not found</div>
  const isOwner = user?.id === r.author_id
  const upvote = async () => { if (!requireAuth()) return; try { const d = await api(`/upvotes/${r.id}`, { method: 'POST' }); setR(s => ({ ...s, is_upvoted: d.upvoted, upvote_count: s.upvote_count + (d.upvoted ? 1 : -1) })) } catch (e) { toast.error(e.message) } }
  const bookmark = async () => { if (!requireAuth()) return; try { const d = await api(`/bookmarks/${r.id}`, { method: 'POST' }); setR(s => ({ ...s, is_bookmarked: d.bookmarked, bookmark_count: s.bookmark_count + (d.bookmarked ? 1 : -1) })); toast.success(d.bookmarked ? 'Saved' : 'Removed') } catch (e) { toast.error(e.message) } }
  const del = async () => { if (!confirm('Delete this recipe?')) return; try { await api(`/recipes/${r.id}`, { method: 'DELETE' }); toast.success('Deleted'); setView({ name: 'discover' }) } catch (e) { toast.error(e.message) } }
  const img = r.image_url || FEATURE_IMG
  return (
    <article className="space-y-6 fade-in max-w-4xl mx-auto">
      <button onClick={() => setView({ name: 'discover' })} className="text-sm text-muted-foreground hover:text-foreground transition">← Back</button>
      <div className="rounded-2xl overflow-hidden h-72 md:h-96 bg-muted">
        <img src={img} alt={r.title} className="w-full h-full object-cover" />
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge className="mb-2">{r.coffee_type}</Badge>
          <h1 className="font-display text-4xl font-bold leading-tight">{r.title}</h1>
          <p className="text-muted-foreground mt-2 text-lg">{r.description}</p>
          <button onClick={() => setView({ name: 'profile', username: r.author?.username })} className="flex items-center gap-2 mt-4 hover:text-primary transition">
            <Avatar className="w-8 h-8"><AvatarImage src={r.author?.profile_photo} /><AvatarFallback className="bg-secondary">{r.author?.display_name?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
            <span className="font-medium">{r.author?.display_name}</span>
          </button>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Button onClick={upvote} variant={r.is_upvoted ? 'default' : 'outline'} className={r.is_upvoted ? 'bg-accent text-accent-foreground hover:bg-accent/90' : ''}><ArrowUp className="w-4 h-4 mr-1" /> {r.upvote_count}</Button>
            <Button onClick={bookmark} variant={r.is_bookmarked ? 'default' : 'outline'} className={r.is_bookmarked ? 'bg-primary' : ''}><Bookmark className="w-4 h-4 mr-1" />{r.bookmark_count}</Button>
          </div>
          {isOwner && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setView({ name: 'create', editingId: r.id, initial: r })}><Edit className="w-3.5 h-3.5 mr-1" />Edit</Button>
              <Button size="sm" variant="outline" onClick={del} className="text-destructive hover:bg-destructive/10"><Trash2 className="w-3.5 h-3.5 mr-1" />Delete</Button>
            </div>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Stat label="Brew Time" value={r.brew_time || '—'} />
        <Stat label="Difficulty" value={r.difficulty} />
        <Stat label="Serves" value={r.serving_size} />
        <Stat label="Strength" value={r.strength} />
        <Stat label="Sweetness" value={r.sweetness} />
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <Card><CardContent className="p-6"><h3 className="font-display text-xl font-bold mb-3 flex items-center gap-2"><ChefHat className="w-5 h-5 text-accent" />Ingredients</h3><div className="whitespace-pre-wrap text-sm leading-relaxed">{r.ingredients || '—'}</div></CardContent></Card>
        <Card><CardContent className="p-6"><h3 className="font-display text-xl font-bold mb-3">Equipment</h3><div className="whitespace-pre-wrap text-sm leading-relaxed">{r.equipment || '—'}</div></CardContent></Card>
      </div>
      <Card><CardContent className="p-6"><h3 className="font-display text-xl font-bold mb-3">Instructions</h3><div className="whitespace-pre-wrap leading-relaxed">{r.instructions || '—'}</div></CardContent></Card>
    </article>
  )
}

function Stat({ label, value }) {
  return <div className="bg-muted rounded-lg p-3 text-center"><div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div><div className="font-display font-bold text-lg">{value}</div></div>
}

// ====================== AI Assistant ======================
function AIView({ user, requireAuth, setView }) {
  const [sessions, setSessions] = useState([])
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef(null)

  const loadSessions = async () => { if (!user) return; try { setSessions(await api('/ai/sessions')) } catch {} }
  useEffect(() => { loadSessions() }, [user])
  useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight }, [messages, loading])

  const openSession = async (sid) => {
    try { const s = await api(`/ai/sessions/${sid}`); setCurrentSessionId(s.id); setMessages(s.messages || []) }
    catch (e) { toast.error(e.message) }
  }
  const newChat = () => { setCurrentSessionId(null); setMessages([]) }

  const send = async () => {
    if (!input.trim()) return
    if (!requireAuth()) return
    const msg = input.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', text: msg }])
    setLoading(true)
    try {
      const data = await api('/ai/chat', { method: 'POST', body: JSON.stringify({ session_id: currentSessionId, message: msg }) })
      setCurrentSessionId(data.session_id)
      setMessages(m => [...m, { role: 'assistant', text: data.reply }])
      loadSessions()
    } catch (e) { toast.error(e.message); setMessages(m => [...m, { role: 'assistant', text: '⚠️ Sorry, something went wrong. Try again.' }]) } finally { setLoading(false) }
  }

  const saveAsRecipe = (text) => {
    const parsed = parseAIRecipe(text)
    if (!parsed) { toast.error('No recipe found in this message'); return }
    setView({ name: 'create', initial: parsed })
  }

  const suggestions = [
    'Make me a creamy iced latte for hot summer',
    'Best pour-over recipe for fruity Ethiopian beans',
    'My espresso tastes sour, what should I fix?',
    'Suggest equipment for a $200 home setup',
  ]

  return (
    <div className="grid md:grid-cols-[260px_1fr] gap-6 fade-in h-[calc(100vh-7rem)]">
      <aside className="hidden md:flex flex-col gap-3">
        <Button onClick={newChat} className="bg-primary"><PlusCircle className="w-4 h-4 mr-2" />New chat</Button>
        <Card className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-2 space-y-1">
              {sessions.length === 0 ? <p className="text-xs text-muted-foreground p-3">No chats yet</p> : sessions.map(s => (
                <button key={s.id} onClick={() => openSession(s.id)} className={`w-full text-left p-3 rounded-lg text-sm transition ${currentSessionId === s.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>
                  <div className="font-medium line-clamp-1">{s.title}</div>
                  <div className={`text-xs mt-0.5 ${currentSessionId === s.id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{s.message_count} msgs</div>
                </button>
              ))}
            </div>
          </ScrollArea>
        </Card>
      </aside>
      <Card className="flex flex-col overflow-hidden">
        <div className="p-4 border-b bg-gradient-to-r from-primary/5 to-accent/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl coffee-gradient flex items-center justify-center"><Sparkles className="w-5 h-5 text-amber-100" /></div>
            <div>
              <h2 className="font-display font-bold text-lg">Coffee Hub Assistant</h2>
              <p className="text-xs text-muted-foreground">Personalized recipes • Brewing help • Coffee education</p>
            </div>
          </div>
        </div>
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
          {messages.length === 0 && (
            <div className="text-center py-10 space-y-6">
              <div className="w-16 h-16 rounded-2xl coffee-gradient mx-auto flex items-center justify-center"><Coffee className="w-8 h-8 text-amber-100" /></div>
              <div>
                <h3 className="font-display text-2xl font-bold">What can I brew for you?</h3>
                <p className="text-muted-foreground text-sm mt-1">Ask for a recipe, brewing tips, or troubleshooting help.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2 max-w-xl mx-auto">
                {suggestions.map(s => (
                  <button key={s} onClick={() => setInput(s)} className="text-left text-sm p-3 rounded-lg border border-border hover:border-primary hover:bg-muted transition">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {m.role === 'assistant' && <div className="w-8 h-8 rounded-lg coffee-gradient flex items-center justify-center shrink-0"><Sparkles className="w-4 h-4 text-amber-100" /></div>}
              <div className={`rounded-2xl px-4 py-3 max-w-[85%] ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                {m.role === 'assistant' ? (
                  <>
                    <div className="prose-coffee text-sm" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.text) }} />
                    {m.text.includes('### Recipe:') && (
                      <Button size="sm" onClick={() => saveAsRecipe(m.text)} className="mt-3 bg-accent text-accent-foreground hover:bg-accent/90">
                        <Bookmark className="w-3.5 h-3.5 mr-1" /> Save as recipe
                      </Button>
                    )}
                  </>
                ) : (
                  <div className="whitespace-pre-wrap text-sm">{m.text}</div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg coffee-gradient flex items-center justify-center shrink-0"><Sparkles className="w-4 h-4 text-amber-100 animate-pulse" /></div>
              <div className="bg-muted rounded-2xl px-4 py-3 flex gap-1.5">
                <span className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
        </div>
        <div className="p-4 border-t bg-card">
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
              placeholder="Ask about coffee... (Enter to send)"
              className="resize-none min-h-[44px] max-h-32"
              rows={1}
            />
            <Button onClick={send} disabled={loading || !input.trim()} className="bg-primary px-4"><Send className="w-4 h-4" /></Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

// ====================== Create / Edit Recipe ======================
function CreateRecipeView({ user, setView, initial, editingId }) {
  const [form, setForm] = useState({
    title: '', description: '', coffee_type: 'Espresso', ingredients: '', equipment: '',
    instructions: '', brew_time: '', difficulty: 'Easy', serving_size: 1,
    strength: 'Medium', sweetness: 'Medium', milk_preference: 'None',
    tags: [], image_url: '', published: true, ...(initial || {})
  })
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const uploadImage = async (file) => {
    setUploading(true)
    try {
      const dataUrl = await fileToDataUrl(file)
      const d = await api('/upload', { method: 'POST', body: JSON.stringify({ dataUrl }) })
      setForm(f => ({ ...f, image_url: d.url }))
      toast.success('Image uploaded')
    } catch (e) { toast.error(e.message) } finally { setUploading(false) }
  }

  const save = async (publish = true) => {
    setSaving(true)
    try {
      const body = { ...form, published: publish }
      if (editingId) {
        await api(`/recipes/${editingId}`, { method: 'PUT', body: JSON.stringify(body) })
        toast.success('Recipe updated')
        setView({ name: 'recipe', id: editingId })
      } else {
        const r = await api('/recipes', { method: 'POST', body: JSON.stringify(body) })
        toast.success(publish ? 'Recipe published!' : 'Draft saved')
        setView({ name: 'recipe', id: r.id })
      }
    } catch (e) { toast.error(e.message) } finally { setSaving(false) }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 fade-in">
      <div>
        <button onClick={() => setView({ name: 'discover' })} className="text-sm text-muted-foreground hover:text-foreground transition">← Back</button>
        <h1 className="font-display text-3xl font-bold mt-2">{editingId ? 'Edit recipe' : 'Share a new recipe'}</h1>
        <p className="text-muted-foreground">Inspire fellow coffee lovers with your craft.</p>
      </div>
      <Card><CardContent className="p-6 space-y-4">
        <div>
          <label className="text-sm font-medium">Cover image</label>
          <div className="mt-2 flex gap-3 items-center">
            <div className="w-32 h-24 rounded-lg overflow-hidden bg-muted flex items-center justify-center">
              {form.image_url ? <img src={form.image_url} alt="" className="w-full h-full object-cover" /> : <Coffee className="w-8 h-8 text-muted-foreground" />}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => e.target.files?.[0] && uploadImage(e.target.files[0])} />
            <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Upload image'}</Button>
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Title</label>
          <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Velvety Vanilla Oat Latte" className="mt-1" />
        </div>
        <div>
          <label className="text-sm font-medium">Description</label>
          <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What makes this recipe special?" className="mt-1" />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Coffee Type"><Select value={form.coffee_type} onValueChange={v => setForm({ ...form, coffee_type: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{COFFEE_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="Difficulty"><Select value={form.difficulty} onValueChange={v => setForm({ ...form, difficulty: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{DIFFICULTIES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="Brew Time"><Input value={form.brew_time} onChange={e => setForm({ ...form, brew_time: e.target.value })} placeholder="5 minutes" /></Field>
          <Field label="Serving Size"><Input type="number" min="1" value={form.serving_size} onChange={e => setForm({ ...form, serving_size: parseInt(e.target.value) || 1 })} /></Field>
          <Field label="Strength"><Select value={form.strength} onValueChange={v => setForm({ ...form, strength: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STRENGTHS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="Sweetness"><Select value={form.sweetness} onValueChange={v => setForm({ ...form, sweetness: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{SWEETNESS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></Field>
          <Field label="Milk preference"><Select value={form.milk_preference} onValueChange={v => setForm({ ...form, milk_preference: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{MILK_PREFS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></Field>
        </div>
        <Field label="Ingredients"><Textarea rows={4} value={form.ingredients} onChange={e => setForm({ ...form, ingredients: e.target.value })} placeholder="- 18g coffee beans&#10;- 200ml water at 94°C" /></Field>
        <Field label="Equipment"><Textarea rows={3} value={form.equipment} onChange={e => setForm({ ...form, equipment: e.target.value })} placeholder="- Espresso machine&#10;- Milk frother" /></Field>
        <Field label="Instructions"><Textarea rows={6} value={form.instructions} onChange={e => setForm({ ...form, instructions: e.target.value })} placeholder="1. Heat water to 94°C&#10;2. ..." /></Field>
        <div className="flex gap-3 pt-2">
          <Button onClick={() => save(true)} disabled={saving || !form.title} className="bg-primary">{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : (editingId ? 'Save changes' : 'Publish recipe')}</Button>
          {!editingId && <Button variant="outline" onClick={() => save(false)} disabled={saving || !form.title}>Save as draft</Button>}
        </div>
      </CardContent></Card>
    </div>
  )
}

function Field({ label, children }) {
  return <div><label className="text-sm font-medium mb-1 block">{label}</label>{children}</div>
}

// ====================== Dashboard ======================
function DashboardView({ user, setView, requireAuth }) {
  const [myRecipes, setMyRecipes] = useState([])
  const [drafts, setDrafts] = useState([])
  const [bookmarks, setBookmarks] = useState([])
  const [sessions, setSessions] = useState([])
  useEffect(() => {
    if (!user) return
    api(`/recipes?author_id=${user.id}`).then(rs => {
      setMyRecipes(rs.filter(r => r.published))
      setDrafts(rs.filter(r => !r.published))
    })
    api('/bookmarks').then(setBookmarks)
    api('/ai/sessions').then(setSessions)
  }, [user])
  if (!user) { requireAuth(); return null }

  return (
    <div className="space-y-6 fade-in">
      <header className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Your Coffee Hub</h1>
          <p className="text-muted-foreground">Manage your recipes, bookmarks and AI chats.</p>
        </div>
        <Button onClick={() => setView({ name: 'create' })} className="bg-primary"><PlusCircle className="w-4 h-4 mr-2" />New recipe</Button>
      </header>

      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard label="Published" value={myRecipes.length} icon={Coffee} />
        <StatCard label="Drafts" value={drafts.length} icon={Edit} />
        <StatCard label="Bookmarks" value={bookmarks.length} icon={Bookmark} />
        <StatCard label="Upvotes received" value={user.upvotes_received || 0} icon={ArrowUp} />
      </div>

      <Tabs defaultValue="published">
        <TabsList>
          <TabsTrigger value="published">Published ({myRecipes.length})</TabsTrigger>
          <TabsTrigger value="drafts">Drafts ({drafts.length})</TabsTrigger>
          <TabsTrigger value="bookmarks">Bookmarks ({bookmarks.length})</TabsTrigger>
          <TabsTrigger value="chats">AI Chats ({sessions.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="published" className="mt-4"><RecipeGrid recipes={myRecipes} setView={setView} user={user} requireAuth={requireAuth} /></TabsContent>
        <TabsContent value="drafts" className="mt-4"><RecipeGrid recipes={drafts} setView={setView} user={user} requireAuth={requireAuth} /></TabsContent>
        <TabsContent value="bookmarks" className="mt-4"><RecipeGrid recipes={bookmarks} setView={setView} user={user} requireAuth={requireAuth} /></TabsContent>
        <TabsContent value="chats" className="mt-4">
          {sessions.length === 0 ? <EmptyState /> : (
            <div className="space-y-2">
              {sessions.map(s => (
                <Card key={s.id} onClick={() => setView({ name: 'ai' })} className="cursor-pointer hover:bg-muted transition">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Sparkles className="w-5 h-5 text-accent" />
                      <div>
                        <div className="font-medium">{s.title}</div>
                        <div className="text-xs text-muted-foreground">{s.message_count} messages</div>
                      </div>
                    </div>
                    <MessageCircle className="w-4 h-4 text-muted-foreground" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function StatCard({ label, value, icon: Icon }) {
  return (
    <Card><CardContent className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="font-display text-3xl font-bold mt-1">{value}</p>
        </div>
        <Icon className="w-8 h-8 text-accent" />
      </div>
    </CardContent></Card>
  )
}

function RecipeGrid({ recipes, setView, user, requireAuth }) {
  if (recipes.length === 0) return <EmptyState />
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {recipes.map(r => <RecipeCard key={r.id} recipe={r} onOpen={() => setView({ name: 'recipe', id: r.id })} onAuthor={() => setView({ name: 'profile', username: r.author?.username })} user={user} requireAuth={requireAuth} />)}
    </div>
  )
}

// ====================== Profile ======================
function ProfileView({ username, setView, currentUser, setUser }) {
  const [profile, setProfile] = useState(null)
  const [recipes, setRecipes] = useState([])
  const [editing, setEditing] = useState(false)
  const isMe = currentUser?.username === username
  useEffect(() => {
    api(`/users/${username}`).then(setProfile).catch(e => toast.error(e.message))
  }, [username])
  useEffect(() => {
    if (profile?.id) api(`/recipes?author_id=${profile.id}`).then(r => setRecipes(r.filter(x => x.published)))
  }, [profile?.id])

  if (!profile) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin" /></div>

  return (
    <div className="space-y-6 fade-in max-w-4xl mx-auto">
      <Card className="overflow-hidden">
        <div className="h-32 coffee-gradient" />
        <CardContent className="p-6 -mt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <Avatar className="w-24 h-24 ring-4 ring-background"><AvatarImage src={profile.profile_photo} /><AvatarFallback className="text-3xl bg-secondary">{profile.display_name?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
              <div className="pb-2">
                <h1 className="font-display text-3xl font-bold">{profile.display_name}</h1>
                <p className="text-muted-foreground">@{profile.username}</p>
              </div>
            </div>
            {isMe && <Button variant="outline" onClick={() => setEditing(true)}><Edit className="w-4 h-4 mr-2" />Edit profile</Button>}
          </div>
          {profile.bio && <p className="mt-4">{profile.bio}</p>}
          <div className="flex gap-6 mt-4 text-sm">
            <div><span className="font-bold">{profile.recipe_count}</span> <span className="text-muted-foreground">recipes</span></div>
            <div><span className="font-bold">{profile.upvotes_received || 0}</span> <span className="text-muted-foreground">upvotes</span></div>
            <div><span className="font-bold">{(profile.achievements || []).length}</span> <span className="text-muted-foreground">achievements</span></div>
          </div>
          {(profile.achievements || []).length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.achievements.map(a => {
                const meta = { first_recipe: ['☕', 'First Recipe'], first_bookmark: ['🔖', 'First Bookmark'], first_upvote: ['⬆️', 'First Upvote'], coffee_explorer: ['🗺️', 'Explorer'], coffee_expert: ['🎓', 'Expert'], coffee_master: ['👑', 'Master'], community_favorite: ['⭐', 'Favorite'] }[a] || ['🏅', a]
                return <Badge key={a} variant="secondary" className="text-sm py-1">{meta[0]} {meta[1]}</Badge>
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="font-display text-2xl font-bold mb-4">Recipes by {profile.display_name}</h2>
        <RecipeGrid recipes={recipes} setView={setView} user={currentUser} requireAuth={() => true} />
      </div>

      {editing && <EditProfile profile={profile} onClose={() => setEditing(false)} onSaved={(u) => { setProfile(p => ({ ...p, ...u })); setUser(u); setEditing(false); toast.success('Profile updated') }} />}
    </div>
  )
}

function EditProfile({ profile, onClose, onSaved }) {
  const [form, setForm] = useState({ display_name: profile.display_name, bio: profile.bio || '', profile_photo: profile.profile_photo || '' })
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)
  const uploadPhoto = async (file) => {
    setUploading(true)
    try { const dataUrl = await fileToDataUrl(file); const d = await api('/upload', { method: 'POST', body: JSON.stringify({ dataUrl }) }); setForm(f => ({ ...f, profile_photo: d.url })); toast.success('Photo uploaded') }
    catch (e) { toast.error(e.message) } finally { setUploading(false) }
  }
  const save = async () => {
    try { const d = await api('/auth/profile', { method: 'PUT', body: JSON.stringify(form) }); onSaved(d.user) }
    catch (e) { toast.error(e.message) }
  }
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader><DialogTitle>Edit profile</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="w-20 h-20"><AvatarImage src={form.profile_photo} /><AvatarFallback>{form.display_name?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Change photo'}</Button>
          </div>
          <Field label="Display name"><Input value={form.display_name} onChange={e => setForm({ ...form, display_name: e.target.value })} /></Field>
          <Field label="Bio"><Textarea rows={3} value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} placeholder="Coffee lover from..." /></Field>
          <Button onClick={save} className="bg-primary w-full">Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ====================== About ======================
function AboutView({ setView, requireAuth }) {
  return (
    <div className="max-w-4xl mx-auto space-y-10 fade-in py-6">
      {/* Hero */}
      <section className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted text-xs font-medium">
          <Coffee className="w-3.5 h-3.5" /> About Coffee Hub
        </div>
        <h1 className="font-display text-5xl md:text-6xl font-bold leading-tight">
          Where coffee lovers <br />
          <span className="text-primary">brew together.</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Coffee Hub is the ultimate online destination for coffee enthusiasts —
          combining community recipe sharing, AI-powered brewing guidance, and the
          warmth of your favorite local café.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Button onClick={() => setView({ name: 'ai' })} className="bg-primary"><Sparkles className="w-4 h-4 mr-2" />Try the AI Assistant</Button>
          <Button variant="outline" onClick={() => setView({ name: 'discover' })}>Browse recipes</Button>
        </div>
      </section>

      {/* Features */}
      <section className="grid md:grid-cols-3 gap-4">
        {[
          { icon: Sparkles, title: 'AI Coffee Assistant', text: 'Powered by Google Gemini. Asks one question at a time and crafts a recipe just for you.' },
          { icon: Compass, title: 'Discover & Trending', text: 'Find recipes by coffee type, difficulty, or ingredients. Sort by trending, new, or engagement.' },
          { icon: Bookmark, title: 'Save & Sync', text: 'Bookmark recipes once, access them everywhere. Your hub syncs instantly across devices.' },
          { icon: ChefHat, title: 'Share Your Craft', text: 'Publish your own recipes with photos, ratios, equipment, and step-by-step instructions.' },
          { icon: ArrowUp, title: 'Earn Recognition', text: 'Upvotes and bookmarks lift great recipes. Unlock badges as you build your coffee legacy.' },
          { icon: LayoutDashboard, title: 'Personal Dashboard', text: 'See your drafts, published recipes, bookmarks, and AI chat history in one calm space.' },
        ].map((f, i) => (
          <Card key={i} className="recipe-card">
            <CardContent className="p-6 space-y-2">
              <div className="w-10 h-10 rounded-lg bg-accent/15 text-accent flex items-center justify-center mb-2">
                <f.icon className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-lg">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.text}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {/* Story */}
      <section className="grid md:grid-cols-2 gap-8 items-center">
        <div>
          <Badge variant="secondary" className="mb-3">The Story</Badge>
          <h2 className="font-display text-3xl font-bold mb-3">Built for the love of coffee.</h2>
          <p className="text-muted-foreground leading-relaxed mb-4">
            Coffee Hub was created by <strong>Shaury</strong> — a coffee enthusiast who
            believes the best recipes come from real people, and the best
            guidance shouldn&apos;t be locked behind paywalls. So Coffee Hub is open,
            free, and powered by a community that cares about craft.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Whether you&apos;re pulling your first shot of espresso or perfecting a
            ten-year-old pour-over ritual, this is your home.
          </p>
        </div>
        <div className="relative">
          <img
            src="https://images.pexels.com/photos/4913342/pexels-photo-4913342.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
            alt="Latte art"
            className="rounded-2xl shadow-xl"
          />
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          ['9', 'Coffee types'],
          ['7', 'Achievement badges'],
          ['∞', 'Recipes possible'],
          ['1', 'Made with love'],
        ].map(([n, l]) => (
          <div key={l} className="text-center p-6 rounded-2xl bg-muted">
            <div className="font-display text-4xl font-bold text-primary">{n}</div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground mt-1">{l}</div>
          </div>
        ))}
      </section>

      {/* CTA */}
      <section className="rounded-2xl coffee-gradient text-amber-50 p-10 text-center">
        <h2 className="font-display text-3xl md:text-4xl font-bold mb-3">Ready to brew?</h2>
        <p className="text-amber-100/80 mb-6 max-w-xl mx-auto">Join the community. Discover recipes. Get your personalized AI coffee guide. Free forever.</p>
        <div className="flex justify-center gap-3 flex-wrap">
          <Button onClick={() => requireAuth(() => setView({ name: 'create' }))} className="bg-amber-200 text-stone-900 hover:bg-amber-300 font-semibold">Get started</Button>
          <Button variant="outline" onClick={() => setView({ name: 'ai' })} className="border-amber-200/40 text-amber-100 hover:bg-amber-100/10 bg-transparent">Chat with AI</Button>
        </div>
      </section>
    </div>
  )
}

// ====================== Footer ======================
function Footer({ setView }) {
  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="container mx-auto max-w-6xl px-4 py-10">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-xl coffee-gradient flex items-center justify-center shadow-md">
                <Coffee className="w-5 h-5 text-amber-100" />
              </div>
              <span className="font-display font-bold text-xl">Coffee Hub</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
              The ultimate online destination for coffee enthusiasts. Discover, brew, and share — together.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-3">Explore</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><button onClick={() => setView({ name: 'discover' })} className="hover:text-foreground transition">Discover</button></li>
              <li><button onClick={() => setView({ name: 'ai' })} className="hover:text-foreground transition">AI Assistant</button></li>
              <li><button onClick={() => setView({ name: 'about' })} className="hover:text-foreground transition">About</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-3">Connect</h4>
            <div className="flex gap-2">
              <a href="#" className="w-9 h-9 rounded-lg bg-muted hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition"><Github className="w-4 h-4" /></a>
              <a href="#" className="w-9 h-9 rounded-lg bg-muted hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition"><Twitter className="w-4 h-4" /></a>
              <a href="#" className="w-9 h-9 rounded-lg bg-muted hover:bg-primary hover:text-primary-foreground flex items-center justify-center transition"><Instagram className="w-4 h-4" /></a>
            </div>
          </div>
        </div>
        <div className="border-t border-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Coffee Hub. All rights reserved.</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            Made with <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" /> and ☕ by <span className="font-semibold text-foreground">Shaury</span>
          </p>
        </div>
      </div>
    </footer>
  )
}
