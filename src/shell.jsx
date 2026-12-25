import { useEffect, useRef, useState } from 'react'
import { Home, LayoutGrid, Users, Heart, Search, Plus, LogIn, Dices, Sparkles, ChevronLeft, ChevronRight, Play, Clock } from 'lucide-react'
import { allGames, roomGames, meta } from './registry.js'
import { GameArt, Logo, artColors } from './art.jsx'
import { catOf, catsIn, CAT_LABELS } from './categories.js'
import { getFavs, toggleFav, getRecent } from './store.js'
import { toast } from './toast.jsx'

export const FILTERS = [
  ['all', 'All players'],
  ['solo', '1 player'],
  ['two', '2 players'],
  ['group', '3+ players'],
]

export const Filters = ({ value, onChange }) => (
  <div className="filters" role="group" aria-label="Filter by players">
    {FILTERS.map(([k, label]) => (
      <button key={k} className={'tab' + (value === k ? ' on' : '')} onClick={() => onChange(k)}>{label}</button>
    ))}
  </div>
)

export const rangeLabel = (g) => (g.max === 1 ? '1 player' : g.solo && g.max === 2 && g.min === 1 ? '1-2 players (one phone)' : g.solo && g.min === 2 ? '2 players (one phone)' : g.min === g.max ? `${g.min} players` : `${g.min}-${g.max} players`)
export const shortRange = (g) => (g.max === 1 ? 'Solo' : g.min === g.max ? `${g.min} players` : `${g.min}-${g.max} players`)

// Configurable featured list (ids from the catalog).
export const FEATURED = ['uno', 'rummy', 'teenpatti', 'chess', 'quiz', 'ludo']

const NAV = [
  ['home', 'Home', Home],
  ['games', 'Games', LayoutGrid],
  ['rooms', 'Rooms', Users],
  ['favs', 'Favorites', Heart],
]

export function Sidebar({ view, setView, collapsed, setCollapsed }) {
  return (
    <aside className={'sidebar' + (collapsed ? ' collapsed' : '')}>
      <button className="side-logo" onClick={() => setView('home')} aria-label="Campus Arcade home">
        <Logo size={36} />
        {!collapsed && <span className="side-title">Campus<br />Arcade</span>}
      </button>
      <nav className="side-nav">
        {NAV.map(([k, label, Icon]) => (
          <button key={k} className={'side-link' + (view === k ? ' on' : '')} onClick={() => setView(k)} aria-label={label} title={label}>
            <Icon size={20} strokeWidth={2.2} />
            {!collapsed && <span>{label}</span>}
          </button>
        ))}
      </nav>
      <button className="side-link side-collapse" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
        {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        {!collapsed && <span>Collapse</span>}
      </button>
    </aside>
  )
}

export function TopBar({ onSearch }) {
  return (
    <header className="topbar">
      <span className="topbar-brand"><Logo size={30} /><b>Campus Arcade</b></span>
      <button className="iconbtn" onClick={onSearch} aria-label="Search games"><Search size={20} /></button>
    </header>
  )
}

export function BottomNav({ view, setView }) {
  return (
    <nav className="bottomnav" aria-label="Main navigation">
      {NAV.map(([k, label, Icon]) => (
        <button key={k} className={'bnlink' + (view === k ? ' on' : '')} onClick={() => setView(k)} aria-label={label} aria-current={view === k ? 'page' : undefined}>
          <Icon size={21} strokeWidth={2.2} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}

export function Hero({ onExplore, onCreate }) {
  return (
    <section className="hero2">
      <div className="glow glow-a" aria-hidden="true" />
      <div className="glow glow-b" aria-hidden="true" />
      <h1>Your Campus. Your Friends. Your Games.</h1>
      <p className="hero-sub">Discover exciting games, challenge your friends, and make every gaming session unforgettable.</p>
      <div className="hero-cta">
        <button className="btn" onClick={onExplore}><LayoutGrid size={18} /> Explore Games</button>
        <button className="btn ghost" onClick={onCreate}><Plus size={18} /> Create Room</button>
      </div>
      <p className="hero-stats muted small">{allGames.length} games · {roomGames.length} with room multiplayer · free, no sign-up</p>
    </section>
  )
}

export function FavButton({ id, favs, setFavs, small }) {
  const on = favs.includes(id)
  return (
    <button
      className={'favbtn' + (on ? ' on' : '') + (small ? ' small' : '')}
      aria-label={on ? 'Remove from favorites' : 'Add to favorites'}
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation()
        const nowOn = toggleFav(id)
        setFavs(getFavs())
        toast(nowOn ? `Added ${meta(id)?.name} to favorites` : `Removed ${meta(id)?.name} from favorites`)
      }}
    >
      <Heart size={small ? 15 : 17} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}

export function GameCard({ g, onPlay, favs, setFavs, picked }) {
  return (
    <div
      className={'gamecard' + (picked ? ' picked' : '')}
      role="button"
      tabIndex={0}
      onClick={() => onPlay(g)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPlay(g))}
      aria-label={`Play ${g.name}`}
    >
      <div className="gc-art">
        <GameArt id={g.id} />
        <FavButton id={g.id} favs={favs} setFavs={setFavs} small />
      </div>
      <div className="gc-body">
        <span className="gc-blurb">{g.blurb}</span>
        <div className="gc-meta">
          <span className="badge">{CAT_LABELS[catOf(g.id)]}</span>
          <span className="gc-players">{shortRange(g)}</span>
        </div>
        <button className="gc-play" onClick={(e) => (e.stopPropagation(), onPlay(g))} aria-label={g.solo ? `Play ${g.name}` : `Create a room for ${g.name}`}>
          <Play size={15} fill="currentColor" /> {g.solo ? 'Play' : picked ? 'Picked - create a room' : 'Play'}
        </button>
      </div>
    </div>
  )
}

export function GameGrid({ list, onPlay, favs, setFavs, wish }) {
  if (!list.length)
    return (
      <div className="empty card">
        <Sparkles size={26} />
        <p><b>No games match.</b></p>
        <p className="muted small">Try another search, category or player count.</p>
      </div>
    )
  return (
    <div className="ggrid">
      {list.map((g) => (
        <GameCard key={g.id} g={g} onPlay={onPlay} favs={favs} setFavs={setFavs} picked={wish === g.id} />
      ))}
    </div>
  )
}

export function Featured({ onPlay, favs, setFavs }) {
  const feats = FEATURED.map((id) => meta(id)).filter(Boolean)
  const [big, ...rest] = feats
  return (
    <section className="featured">
      <div className="sect-head">
        <h2>Featured</h2>
      </div>
      <div className="feat-mobile">
        {feats.map((g) => (
          <div key={g.id} className="feat-card" role="button" tabIndex={0} onClick={() => onPlay(g)} onKeyDown={(e) => e.key === 'Enter' && onPlay(g)} aria-label={`Play ${g.name}`}>
            <GameArt id={g.id} />
            <div className="feat-info">
              <span className="badge">{CAT_LABELS[catOf(g.id)]}</span>
              <span className="muted small">{g.blurb}</span>
              <span className="muted small">{shortRange(g)}</span>
              <div className="feat-actions">
                <button className="gc-play" onClick={(e) => (e.stopPropagation(), onPlay(g))}><Play size={14} fill="currentColor" /> Play Now</button>
                <FavButton id={g.id} favs={favs} setFavs={setFavs} small />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="feat-desk">
        {big && (
          <div className="feat-big" role="button" tabIndex={0} onClick={() => onPlay(big)} onKeyDown={(e) => e.key === 'Enter' && onPlay(big)} aria-label={`Play ${big.name}`}>
            <div className="feat-big-art" aria-hidden="true">
              <div className="blurbg" style={{ background: `linear-gradient(135deg, ${artColors(big.id)[0]}, ${artColors(big.id)[1]})` }} />
              <GameArt id={big.id} className="fg" fit="meet" />
            </div>
            <div className="feat-big-info">
              <span className="badge">{CAT_LABELS[catOf(big.id)]}</span>
              <span className="muted">{big.blurb}</span>
              <span className="muted small">{rangeLabel(big)}</span>
              <div className="feat-actions">
                <button className="btn small" onClick={(e) => (e.stopPropagation(), onPlay(big))}><Play size={15} fill="currentColor" /> Play Now</button>
                <FavButton id={big.id} favs={favs} setFavs={setFavs} small />
              </div>
            </div>
          </div>
        )}
        <div className="feat-rest">
          {rest.map((g) => (
            <div key={g.id} className="feat-mini" role="button" tabIndex={0} onClick={() => onPlay(g)} onKeyDown={(e) => e.key === 'Enter' && onPlay(g)} aria-label={`Play ${g.name}`}>
              <GameArt id={g.id} titled={false} />
              <div className="feat-mini-info">
                <b>{g.name}</b>
                <span className="muted small">{CAT_LABELS[catOf(g.id)]} · {shortRange(g)}</span>
              </div>
              <FavButton id={g.id} favs={favs} setFavs={setFavs} small />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CategoryPills({ cat, setCat }) {
  const cats = catsIn(allGames)
  return (
    <div className="catpills" role="group" aria-label="Game categories">
      <button className={'tab' + (cat === 'all' ? ' on' : '')} onClick={() => setCat('all')}>All Games</button>
      {cats.map((c) => (
        <button key={c} className={'tab' + (cat === c ? ' on' : '')} onClick={() => setCat(c)}>{CAT_LABELS[c]}</button>
      ))}
    </div>
  )
}

export function SearchBox({ value, onChange, inputRef }) {
  return (
    <div className="searchbox">
      <Search size={17} aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        className="searchinput"
        placeholder="Search games..."
        aria-label="Search games"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

export function SurpriseMe({ list, onPlay }) {
  const ref = useRef(null)
  return (
    <button
      ref={ref}
      className="btn ghost surprise"
      onClick={() => {
        if (!list.length) return toast('No games match those filters')
        const g = list[Math.floor(Math.random() * list.length)]
        toast(`Surprise: ${g.name}!`)
        onPlay(g)
      }}
    >
      <Dices size={17} /> Surprise Me!
    </button>
  )
}

export function RecentRow({ onPlay, favs, setFavs }) {
  const recents = getRecent().map((id) => meta(id)).filter(Boolean)
  if (!recents.length) return null
  return (
    <section>
      <div className="sect-head"><h2><Clock size={17} /> Recently played</h2></div>
      <div className="recentrow">
        {recents.map((g) => (
          <button key={g.id} className="recentchip" onClick={() => onPlay(g)}>
            <GameArt id={g.id} titled={false} />
            <span>{g.name}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

export function RoomsPanel({ me, setName, err, onCreate, onJoin, joinCode, setJoinCode, wish }) {
  const [codeErr, setCodeErr] = useState('')
  const tryJoin = () => {
    if (joinCode.trim().length !== 4) {
      setCodeErr('Room codes are 4 letters.')
      return
    }
    setCodeErr('')
    onJoin()
  }
  return (
    <div className="roomspanels">
      <div className="card rpanel">
        <h3><Plus size={17} /> Create a room</h3>
        <p className="muted small">Host a game and invite friends with a code. Works on the same wifi or hotspot, or anywhere with the online relay.</p>
        <label className="muted small" htmlFor="rp-name">Your name</label>
        <input id="rp-name" className="input" value={me.name} maxLength={14} placeholder="e.g. Bhagyesh" onChange={(e) => setName(e.target.value)} />
        {err && <p className="bad-text" role="alert">{err}</p>}
        <button className="btn" onClick={onCreate}>
          <Plus size={17} /> Create room{wish ? ` for ${meta(wish)?.name}` : ''}
        </button>
        {wish && <p className="muted small center">Picked game: {meta(wish)?.name} (you can change it in the room)</p>}
      </div>
      <div className="card rpanel">
        <h3><LogIn size={17} /> Join a room</h3>
        <p className="muted small">A friend hosting? Type the 4-letter code from their screen, or open their invite link.</p>
        <label className="muted small" htmlFor="rp-code">Room code</label>
        <div className="hrow">
          <input id="rp-code" className="input code" value={joinCode} maxLength={4} placeholder="CODE" aria-label="Room code" onChange={(e) => { setJoinCode(e.target.value.toUpperCase()); setCodeErr('') }} onKeyDown={(e) => e.key === 'Enter' && joinCode.length === 4 && tryJoin()} />
          <button className="btn ghost" disabled={joinCode.length !== 4} onClick={tryJoin}>Join</button>
        </div>
        {codeErr && <p className="bad-text" role="alert">{codeErr}</p>}
      </div>
    </div>
  )
}

// Skeleton shown while a lazy game bundle loads.
export function GameSkeleton() {
  return (
    <div className="card skel-wrap" aria-label="Loading game">
      <div className="skel skel-line w40" />
      <div className="skel skel-block" />
      <div className="skel skel-line w70" />
      <div className="skel skel-line w55" />
    </div>
  )
}
