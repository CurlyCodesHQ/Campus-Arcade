import { useState, useEffect, useRef } from 'react'
import { allGames, loadGame, meta as catalogById, matchesFilter, roomGames } from './registry.js'
import { HowButton } from './HowTo.jsx'
import { Leaderboard, getBest, reportScore } from './scores.jsx'
import { roomCode, uid } from './util.js'
import { backendName } from './net.js'
import Room from './Room.jsx'
import { Toasts, toast } from './toast.jsx'
import { addRecent, getFavs, getRecent } from './store.js'
import { catOf, CAT_LABELS } from './categories.js'
import { Sidebar, TopBar, BottomNav, Hero, Featured, RecentRow, CategoryPills, SearchBox, SurpriseMe, GameGrid, RoomsPanel, GameSkeleton, Filters } from './shell.jsx'

const loadMe = () => {
  // Stable identity per device (survives closed tabs and browser restarts), so
  // dropping off wifi and rejoining a room reattaches you to your old seat
  // instead of adding you as a new, duplicate player.
  let id = null
  try {
    id = localStorage.getItem('pp-id') || sessionStorage.getItem('pp-id')
  } catch {}
  if (!id) id = uid()
  try {
    localStorage.setItem('pp-id', id)
    sessionStorage.setItem('pp-id', id)
  } catch {}
  return { id, name: localStorage.getItem('pp-name') || '' }
}

function SoloScreen({ id, onBack }) {
  const g = catalogById(id)
  const [impl, setImpl] = useState(null)
  const [failed, setFailed] = useState(false)
  const [best, setBest] = useState(() => getBest(id))
  useEffect(() => {
    loadGame(id).then(setImpl).catch(() => setFailed(true))
  }, [id])
  const report = (score) => {
    const r = reportScore(id, score, g.lowerBetter)
    setBest(r.best)
    if (r.isNew) toast(`New best in ${g.name}: ${r.best}${g.unit ? ' ' + g.unit : ''}!`)
    return r
  }
  return (
    <div className="app">
      <header className="top">
        <button className="btn small ghost" onClick={onBack}>← Back</button>
        <b>{g.emoji} {g.name}</b>
        <HowButton id={id} />
      </header>
      {best != null && <p className="muted center">🏆 Your best: {best}{g.unit ? ' ' + g.unit : ''}</p>}
      {impl ? <impl.Solo report={report} /> : failed ? <p className="muted center">Could not load this game. Check your connection and go back.</p> : <GameSkeleton />}
    </div>
  )
}

export default function App() {
  const [me, setMe] = useState(loadMe)
  const urlRoom = new URLSearchParams(location.search).get('room')?.toUpperCase().slice(0, 4) || ''
  const saved = (() => {
    try {
      return JSON.parse(sessionStorage.getItem('pp-session') || 'null')
    } catch {
      return null
    }
  })()
  const urlPlay = new URLSearchParams(location.search).get('play')
  const [screen, setScreen] = useState(saved && saved.code ? { mode: 'room', ...saved } : urlPlay && catalogById(urlPlay)?.solo ? { mode: 'solo', id: urlPlay } : { mode: 'home' })
  const urlView = new URLSearchParams(location.search).get('view')
  const [view, setViewRaw] = useState(['home', 'games', 'rooms', 'favs'].includes(urlView) ? urlView : 'home')
  const setView = (v) => {
    setViewRaw(v)
    const p = new URLSearchParams(location.search)
    if (v === 'home') p.delete('view')
    else p.set('view', v)
    p.delete('play')
    const qs = p.toString()
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''))
  }
  const [filter, setFilter] = useState('all')
  const [cat, setCat] = useState('all')
  const [search, setSearch] = useState('')
  const [joinCode, setJoinCode] = useState(urlRoom)
  const [wish, setWish] = useState(null)
  const [err, setErr] = useState('')
  const [favs, setFavs] = useState(getFavs)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('pp-side') === '1')
  const searchRef = useRef(null)

  const setName = (name) => {
    localStorage.setItem('pp-name', name)
    setMe((m) => ({ ...m, name }))
  }
  const enter = (s) => {
    sessionStorage.setItem('pp-session', JSON.stringify({ code: s.code, role: s.role }))
    setScreen({ mode: 'room', ...s })
  }
  const leaveRoom = () => {
    sessionStorage.removeItem('pp-session')
    sessionStorage.removeItem('pp-host-' + screen.code)
    history.replaceState(null, '', location.pathname + (backendName() === 'local' ? '?local' : ''))
    setScreen({ mode: 'home' })
    setJoinCode('')
    setView('home')
  }
  const needName = () => {
    if (!me.name.trim()) {
      setErr('Type your name first 👆')
      return true
    }
    setErr('')
    return false
  }
  const toggleCollapse = (v) => {
    setCollapsed(v)
    try { localStorage.setItem('pp-side', v ? '1' : '0') } catch {}
  }

  // Launch a game: solo games open right away; room games get picked and the rooms panel opens.
  const play = (g) => {
    if (g.solo) {
      addRecent(g.id)
      setScreen({ mode: 'solo', id: g.id })
    } else if (wish === g.id) {
      setWish(null)
    } else {
      setWish(g.id)
      setView('rooms')
      toast(`${g.name} picked - create a room to play with friends`)
    }
  }
  const goSearch = () => {
    setView('games')
    setTimeout(() => searchRef.current?.focus(), 60)
  }

  if (screen.mode === 'room')
    return (
      <>
        <Room key={screen.code + screen.role} code={screen.code} role={screen.role} me={me} wish={wish} onLeave={leaveRoom} onNewCode={() => enter({ code: roomCode(), role: 'host' })} />
        <Toasts />
      </>
    )

  if (screen.mode === 'solo') return (<><SoloScreen id={screen.id} onBack={() => setScreen({ mode: 'home' })} /><Toasts /></>)

  const q = search.trim().toLowerCase()
  const list = allGames
    .filter((g) => matchesFilter(g, filter))
    .filter((g) => cat === 'all' || catOf(g.id) === cat)
    .filter((g) => !q || g.name.toLowerCase().includes(q) || g.blurb.toLowerCase().includes(q))
  const favList = favs.map((id) => catalogById(id)).filter(Boolean)

  return (
    <div className={'shell' + (collapsed ? ' side-collapsed' : '')}>
      <Sidebar view={view} setView={setView} collapsed={collapsed} setCollapsed={toggleCollapse} />
      <TopBar onSearch={goSearch} />
      <main className="main">
        {view === 'home' && (
          <>
            <Hero onExplore={() => setView('games')} onCreate={() => setView('rooms')} />
            <Featured onPlay={play} favs={favs} setFavs={setFavs} />
            <RecentRow onPlay={play} favs={favs} setFavs={setFavs} />
            <section>
              <div className="sect-head">
                <h2>All games</h2>
                <button className="linkbtn" onClick={() => setView('games')}>Search & filter →</button>
              </div>
              <CategoryPills cat={cat} setCat={setCat} />
              <GameGrid list={list} onPlay={play} favs={favs} setFavs={setFavs} wish={wish} />
            </section>
          </>
        )}
        {view === 'games' && (
          <>
            <div className="sect-head"><h2>Explore games</h2><SurpriseMe list={list} onPlay={play} /></div>
            <SearchBox value={search} onChange={setSearch} inputRef={searchRef} />
            <CategoryPills cat={cat} setCat={setCat} />
            <div className="sect-sub"><Filters value={filter} onChange={setFilter} /></div>
            <p className="muted small count-line">{list.length} of {allGames.length} games</p>
            <GameGrid list={list} onPlay={play} favs={favs} setFavs={setFavs} wish={wish} />
          </>
        )}
        {view === 'rooms' && (
          <>
            <div className="sect-head"><h2>Multiplayer rooms</h2></div>
            <RoomsPanel
              me={me}
              setName={setName}
              err={err}
              joinCode={joinCode}
              setJoinCode={setJoinCode}
              wish={wish}
              onCreate={() => !needName() && enter({ code: roomCode(), role: 'host' })}
              onJoin={() => !needName() && enter({ code: joinCode, role: 'client' })}
            />
            <p className="muted center small">Mode: {backendName() === 'supabase' ? 'direct + online relay (works on mobile data and strict wifi)' : backendName() === 'local' ? 'same-browser test' : 'direct phone-to-phone (best on same wifi or hotspot)'}</p>
            <Leaderboard />
          </>
        )}
        {view === 'favs' && (
          <>
            <div className="sect-head"><h2>Favorites</h2></div>
            {favList.length ? (
              <GameGrid list={favList} onPlay={play} favs={favs} setFavs={setFavs} wish={wish} />
            ) : (
              <div className="empty card">
                <p><b>No favorites yet.</b></p>
                <p className="muted small">Tap the heart on any game to pin it here.</p>
                <button className="btn ghost" onClick={() => setView('games')}>Browse games</button>
              </div>
            )}
          </>
        )}
      </main>
      <BottomNav view={view} setView={setView} />
      <Toasts />
    </div>
  )
}
