import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import hamburger from '../assets/hamburger.png'
import logo from '../assets/logo.png'

const priorityStyles = {
  High: { bg: '#fff5f5', text: '#e53e3e', dot: '#e53e3e' },
  Medium: { bg: '#fffaf0', text: '#dd6b20', dot: '#ed8936' },
  Low: { bg: '#f0fff4', text: '#38a169', dot: '#48bb78' },
}

const sentimentEmoji = { Positive: '😊', Negative: '😞', Neutral: '😐' }

const LeftSideBar = {
  display: 'flex',
  flexDirection: 'column',
  height: '100vh',
  width: '15vw',
  minWidth: '200px',
  backgroundColor: '#1a1f2e',
  position: 'fixed',
  left: '0',
  top: 0,
  zIndex: 1000,
  overflow: 'hidden',
}

const UpperDivImg = {
  paddingTop: '10px',
  width: '100%',
  maxWidth: '255px',
  height: 'auto',
}

const MiddleDiv = {
  paddingTop: '20px',
  display: 'flex',
  flexDirection: 'column',
}

const activeButton = {
  backgroundColor: '#4C7CF3',
}

const MiddleDivButton = {
  backgroundColor: '#1a1f2e',
}

const LeftSideInnerDiv1 = {
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
}

const LeftSideInnerDiv2 = {
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  marginTop: 'auto',
}

const LowerDiv = {
  display: 'flex',
  alignItems: 'center',
  marginTop: '15px',
  marginLeft: '30px',
  gap: '10px',
  paddingBottom: '20px',
}

const LowerInnerDiv1 = {
  width: '40px',
  height: '40px',
  borderRadius: '50%',
  backgroundColor: '#4A90E2',
  color: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 'bold',
  fontSize: '14px',
  flexShrink: 0,
}

const hrLine = {
  border: 'none',
  height: '1px',
  backgroundColor: 'rgba(255,255,255,0.2)',
  width: '100%',
}

const hamburgerBtn = {
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  width: '40px',
  height: '40px',
  padding: 0,
  flexShrink: 0,
}

export default function FeatureAnalytics() {
  const [sentimentFilter, setSentimentFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [showSendModal, setShowSendModal] = useState(false)
  const [editItem, setEditItem] = useState(null)
  const [editPriority, setEditPriority] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [teamMembers, setTeamMembers] = useState([])
  const tableRef = useRef(null)

  // --- Product Backlog state ---
  const [backlogItems, setBacklogItems] = useState([])
  const [backlogLoading, setBacklogLoading] = useState(true)
  const [backlogError, setBacklogError] = useState(null)

  // --- Sprint Backlog state ---
  const [sprintItems, setSprintItems] = useState([])
  const [sprintLoading, setSprintLoading] = useState(true)
  const [sprintError, setSprintError] = useState(null)
  const [resolving, setResolving] = useState(false)
  const [resolveSuccess, setResolveSuccess] = useState(false)

  // --- All Features table state ---
  const [allFeatures, setAllFeatures] = useState([])
  const [featuresLoading, setFeaturesLoading] = useState(true)
  const [featuresError, setFeaturesError] = useState(null)

  const filteredFeatures = allFeatures.filter((f) => {
    const matchesPriority = priorityFilter === 'All' || f.priority === priorityFilter
    const matchesSentiment = sentimentFilter === 'All' || f.sentiment === sentimentFilter
    const matchesSearch = f.name.toLowerCase().includes(search.toLowerCase())
    return matchesPriority && matchesSentiment && matchesSearch
  })

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('loggedInUser'))
    if (!storedUser) return
    fetch(`/api/admin/teams/${storedUser.id}`)
      .then((res) => res.json())
      .then((data) => {
        const members = []
        data.forEach((team) => {
          team.members.forEach((m) => {
            if (!members.find((x) => x._id === m._id)) members.push(m)
          })
        })
        setTeamMembers(members)
      })
      .catch((err) => console.error(err))
  }, [])

  // --- Fetch all features for table from /api/sentiment ---
  useEffect(() => {
    setFeaturesLoading(true)
    setFeaturesError(null)
    fetch('/api/sentiment')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch features')
        return res.json()
      })
      .then((data) => {
        const raw = Array.isArray(data) ? data : data.results || []
        const items = raw.map((item) => ({
          ...item,
          id: item._id,
          name: item.feedbackText || item.name || 'Untitled',
          mentions: item.mentions ?? 0,
          priority: item.priority || 'Low',
          score: item.score ?? 0,
          date: item.createdAt
            ? new Date(item.createdAt).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : '—',
        }))
        setAllFeatures(items)
        setFeaturesLoading(false)
      })
      .catch((err) => {
        console.error('Features fetch error:', err)
        setFeaturesError('Failed to load features.')
        setFeaturesLoading(false)
      })
  }, [])

  // --- Fetch Product Backlog from /api/sentiment/negative (unresolved only) ---
  const fetchBacklog = () => {
    setBacklogLoading(true)
    setBacklogError(null)
    fetch('/api/sentiment/negative')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch backlog')
        return res.json()
      })
      .then((data) => {
        const items = (data.results || [])
          .filter((item) => !item.resolve)
          .map((item, index) => ({
            ...item,
            rank: index + 1,
            name: item.feedbackText || 'Untitled',
            mentions: item.mentions ?? 0,
            priority: item.priority || 'Low',
          }))
        setBacklogItems(items)
        setBacklogLoading(false)
      })
      .catch((err) => {
        console.error('Product Backlog fetch error:', err)
        setBacklogError('Failed to load backlog.')
        setBacklogLoading(false)
      })
  }

  useEffect(() => {
    fetchBacklog()
  }, [])

  // --- Fetch Sprint Backlog (top 3 unresolved High-priority negatives) ---
  const fetchSprint = () => {
    setSprintLoading(true)
    setSprintError(null)
    fetch('/api/sentiment/negative')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch sprint backlog')
        return res.json()
      })
      .then((data) => {
        const highPriority = (data.results || [])
          .filter((item) => item.priority === 'High' && !item.resolve)
          .slice(0, 3)
          .map((item, index) => ({
            ...item,
            rank: index + 1,
            name: item.feedbackText || 'Untitled',
            mentions: item.mentions ?? 0,
            priority: 'High',
          }))
        setSprintItems(highPriority)
        setSprintLoading(false)
      })
      .catch((err) => {
        console.error('Sprint Backlog fetch error:', err)
        setSprintError('Failed to load sprint backlog.')
        setSprintLoading(false)
      })
  }

  useEffect(() => {
    fetchSprint()
  }, [])

  // --- Mark all sprint items resolved, then refresh both panels ---
  const handleMarkAllResolved = async () => {
    if (sprintItems.length === 0) return
    setResolving(true)
    setResolveSuccess(false)
    try {
      const ids = sprintItems.map((item) => item._id)
      const res = await fetch('/api/sentiment/resolve-sprint', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      })
      if (!res.ok) throw new Error('Resolve failed')
      const data = await res.json()

      // Update sprint backlog with the next top-3 returned by the backend
      const nextSprint = (data.nextSprint || []).map((item, index) => ({
        ...item,
        rank: index + 1,
        name: item.feedbackText || 'Untitled',
        mentions: item.mentions ?? 0,
        priority: 'High',
      }))
      setSprintItems(nextSprint)

      // Refresh product backlog to remove newly resolved items
      fetchBacklog()

      setResolveSuccess(true)
      setTimeout(() => setResolveSuccess(false), 3000)
    } catch (err) {
      console.error('Resolve error:', err)
      setSprintError('Failed to mark items as resolved.')
    }
    setResolving(false)
  }

  const navigate = useNavigate()
  const getInitials = (name) => {
    const words = name.trim().split(' ')
    const first = words[0]?.[0] || ''
    const last = words[1]?.[0] || ''
    return (first + last).toUpperCase()
  }

  const storedUser = JSON.parse(localStorage.getItem('loggedInUser'))
  const name = storedUser ? `${storedUser.firstName} ${storedUser.lastName}` : 'JOE MAX'

  const [activeState, setActiveState] = useState('priority')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const generatePDF = async () => {
    const { default: html2canvas } = await import('html2canvas')
    const { default: jsPDF } = await import('jspdf')
    const element = tableRef.current
    if (!element) return null
    const canvas = await html2canvas(element, {
      scale: 1.5,
      useCORS: true,
      backgroundColor: '#f7f9fc',
      logging: false,
    })
    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageWidth = pdf.internal.pageSize.getWidth()
    const imgWidth = pageWidth - 20
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    pdf.setFontSize(16)
    pdf.setTextColor(26, 26, 46)
    pdf.text('Feature Requests Report', 10, 10)
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.85), 'JPEG', 10, 20, imgWidth, imgHeight)
    return pdf.output('datauristring').split(',')[1]
  }
  const handleEditSave = async () => {
    if (!editItem) return
    setEditSaving(true)
    try {
      await fetch(`/api/sentiment/${editItem._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: editPriority }),
      })
      setAllFeatures((prev) =>
        prev.map((f) => (f._id === editItem._id ? { ...f, priority: editPriority } : f))
      )
      setEditItem(null)
    } catch (err) {
      console.error('Edit save error:', err)
    }
    setEditSaving(false)
  }

  return (
    <div>
      <style>{`
      body:has(.analytics-page) {
        display: block !important;
        background: #f7f9fc !important;
        color: #4a5568 !important;
      }
      body:has(.analytics-page) #root {
        width: 100% !important;
        min-height: 100vh !important;
      }
      body:has(.analytics-page) input,
      body:has(.analytics-page) select {
        color: #4a5568 !important;
        background-color: #fff !important;
      }
      ::-webkit-scrollbar { display: none; }
      * { scrollbar-width: none; ms-overflow-style: none; }
      body:has(.analytics-page) select option {
        background-color: #fff !important;
        color: #4a5568 !important;
      }

      .fa-overlay { display: none; }

      .resolve-btn {
        display: flex;
        align-items: center;
        gap: 7px;
        background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
        color: #fff;
        border: none;
        border-radius: 9px;
        padding: 9px 18px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 2px 8px rgba(34,197,94,0.25);
        transition: opacity 0.15s, transform 0.12s;
        white-space: nowrap;
      }
      .resolve-btn:hover:not(:disabled) { opacity: 0.92; transform: translateY(-1px); }
      .resolve-btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }

      .resolve-success-badge {
        display: flex;
        align-items: center;
        gap: 6px;
        background: #f0fdf4;
        color: #16a34a;
        border: 1px solid #bbf7d0;
        border-radius: 8px;
        padding: 6px 14px;
        font-size: 12px;
        font-weight: 600;
        animation: fadeInUp 0.3s ease;
      }
      @keyframes fadeInUp {
        from { opacity: 0; transform: translateY(6px); }
        to   { opacity: 1; transform: translateY(0); }
      }

      @media (max-width: 900px) {
        .fa-col-date { display: none !important; }
        .fa-col-score { display: none !important; }
        .fa-bottom-grid { grid-template-columns: 1fr !important; }
      }
      @media (max-width: 768px) {
        .fa-overlay {
          display: block;
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.4);
          z-index: 999;
        }
        .fa-sidebar { width: 220px !important; min-width: unset !important; }
        .fa-header { flex-direction: column !important; align-items: flex-start !important; gap: 12px !important; }
        .fa-header-right { width: 100% !important; }
        .fa-search-input { width: 100% !important; }
        .fa-filters { flex-wrap: wrap !important; gap: 12px !important; }
        .fa-filter-group { border-right: none !important; padding-right: 0 !important; flex-wrap: wrap !important; }
        .fa-col-action { display: none !important; }
      }
      @media (max-width: 480px) {
        .fa-main { padding: 12px !important; }
        .fa-filter-buttons { flex-wrap: wrap !important; gap: 4px !important; }
        .fa-table-name { font-size: 12px !important; }
        .fa-table-cell { font-size: 12px !important; padding: 10px 0 !important; }
      }
    `}</style>

      {isSidebarOpen && <div className="fa-overlay" onClick={() => setIsSidebarOpen(false)} />}

      {isSidebarOpen && (
        <div style={LeftSideBar} className="fa-sidebar">
          <div style={LeftSideInnerDiv1}>
            <img style={UpperDivImg} src={logo} alt="logo" />
            <hr style={hrLine} />
            <div style={MiddleDiv}>
              <button
                style={activeState === 'dashboard' ? activeButton : MiddleDivButton}
                onClick={() => {
                  setActiveState('dashboard')
                  navigate('/dashboard')
                }}
              >
                Dashboard
              </button>
              <button
                style={activeState === 'priority' ? activeButton : MiddleDivButton}
                onClick={() => {
                  setActiveState('priority')
                  navigate('/priority')
                }}
              >
                Priority
              </button>
              <button
                style={activeState === 'graph' ? activeButton : MiddleDivButton}
                onClick={() => {
                  setActiveState('graph')
                  navigate('/graph')
                }}
              >
                Graph
              </button>
              <button
                className={activeState === 'Team' ? activeButton : MiddleDivButton}
                onClick={() => {
                  setActiveState('Team')
                  navigate('/createteam')
                }}
              >
                Team
              </button>
            </div>
          </div>
          <div style={LeftSideInnerDiv2}>
            <hr style={hrLine} />
            <div style={LowerDiv}>
              <div style={LowerInnerDiv1}>{getInitials(name)}</div>
              <div className="LowerInnerDiv2" style={{ overflow: 'hidden' }}>
                <h4
                  id="LowerInnerHeading1"
                  style={{
                    color: 'white',
                    margin: 0,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {name}
                </h4>
                <p id="LowerInnerText" style={{ color: 'white', margin: 0 }}>
                  Project Manager
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div
        className="fa-main analytics-page"
        style={{
          background: '#f7f9fc',
          minHeight: '100vh',
          padding: '15px',
          fontFamily: 'Inter, system-ui, sans-serif',
          width: isSidebarOpen ? 'calc(100vw - 15vw)' : '100vw',
          marginLeft: isSidebarOpen ? '15vw' : '0',
          boxSizing: 'border-box',
          transition: 'margin-left 0.2s ease, width 0.2s ease',
        }}
      >
        {/* HEADER */}
        <div
          className="fa-header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '24px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div
            style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px' }}
          >
            <img
              style={hamburgerBtn}
              src={hamburger}
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              alt="toggle sidebar"
            />
            <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#1a202c', margin: 0 }}>
              Feature Analytics
            </h1>
          </div>
          <div
            className="fa-header-right"
            style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}
          >
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                flex: 1,
                minWidth: '140px',
              }}
            >
              <svg
                style={{ position: 'absolute', left: '10px' }}
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#a0aec0"
                strokeWidth="2.5"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                type="text"
                placeholder="Search features..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="fa-search-input"
                style={{
                  padding: '8px 12px 8px 32px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  fontSize: '13px',
                  width: '180px',
                  outline: 'none',
                  color: '#4a5568',
                  background: '#fff',
                }}
              />
            </div>
          </div>
        </div>

        {/* FILTERS */}
        <div
          className="fa-filters"
          style={{
            background: '#fff',
            borderRadius: '12px',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            marginBottom: '24px',
            overflowX: 'auto',
          }}
        >
          <span
            style={{
              fontSize: '12px',
              fontWeight: '700',
              color: '#cbd5e0',
              letterSpacing: '0.05em',
              whiteSpace: 'nowrap',
            }}
          >
            FILTERS
          </span>
          <div
            className="fa-filter-group"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              borderRight: '1px solid #edf2f7',
              paddingRight: '20px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '13px', color: '#718096', whiteSpace: 'nowrap' }}>
              Sentiment:
            </span>
            <div
              className="fa-filter-buttons"
              style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}
            >
              {['All', 'Positive', 'Negative', 'Neutral'].map((s) => (
                <button
                  key={s}
                  onClick={() => setSentimentFilter(s)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '20px',
                    border: sentimentFilter === s ? 'none' : '1px solid #e2e8f0',
                    background:
                      sentimentFilter === s
                        ? s === 'Positive'
                          ? '#c6f6d5'
                          : s === 'Negative'
                            ? '#fed7d7'
                            : s === 'Neutral'
                              ? '#e9d8fd'
                              : '#4299e1'
                        : 'transparent',
                    color:
                      sentimentFilter === s
                        ? s === 'Positive'
                          ? '#276749'
                          : s === 'Negative'
                            ? '#9b2c2c'
                            : s === 'Neutral'
                              ? '#553c9a'
                              : '#fff'
                        : '#4a5568',
                    fontSize: '12px',
                    fontWeight: '500',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {s !== 'All' && <span>{sentimentEmoji[s]}</span>} {s}
                </button>
              ))}
            </div>
          </div>
          <div
            className="fa-filter-group"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              borderRight: '1px solid #edf2f7',
              paddingRight: '20px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '13px', color: '#718096', whiteSpace: 'nowrap' }}>
              Priority:
            </span>
            <div
              className="fa-filter-buttons"
              style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}
            >
              {['All', 'High', 'Medium', 'Low'].map((p) => (
                <button
                  key={p}
                  onClick={() => setPriorityFilter(p)}
                  style={{
                    padding: '4px 12px',
                    borderRadius: '20px',
                    border: priorityFilter === p ? 'none' : '1px solid #e2e8f0',
                    background:
                      priorityFilter === p
                        ? p === 'Low'
                          ? '#c6f6d5'
                          : p === 'High'
                            ? '#fed7d7'
                            : p === 'Medium'
                              ? '#feebc8'
                              : '#4299e1'
                        : 'transparent',
                    color:
                      priorityFilter === p
                        ? p === 'Low'
                          ? '#276749'
                          : p === 'High'
                            ? '#9b2c2c'
                            : p === 'Medium'
                              ? '#9c4221'
                              : '#fff'
                        : '#4a5568',
                    fontSize: '12px',
                    fontWeight: '500',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {p !== 'All' && (
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: priorityStyles[p].dot,
                        flexShrink: 0,
                      }}
                    />
                  )}{' '}
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* FEATURE REQUESTS TABLE */}
        <div
          ref={tableRef}
          style={{
            background: '#fff',
            borderRadius: '12px',
            padding: '24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            marginBottom: '24px',
            overflowX: 'auto',
            maxHeight: '480px',
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '16px', fontWeight: '700', color: '#2d3748', margin: 0 }}>
              Feature Requests
            </h2>
            <span
              style={{
                background: '#edf2f7',
                color: '#718096',
                fontSize: '11px',
                fontWeight: '600',
                padding: '2px 8px',
                borderRadius: '10px',
              }}
            >
              {featuresLoading ? '...' : `${filteredFeatures.length} features`}
            </span>
          </div>
          <span style={{ fontSize: '12px', color: '#cbd5e0' }}>
            Click Edit to manually set priority
          </span>
          {featuresLoading && (
            <div
              style={{ textAlign: 'center', padding: '32px 0', color: '#a0aec0', fontSize: '13px' }}
            >
              Loading features...
            </div>
          )}
          {featuresError && (
            <div
              style={{ textAlign: 'center', padding: '32px 0', color: '#e53e3e', fontSize: '13px' }}
            >
              {featuresError}
            </div>
          )}
          {!featuresLoading && !featuresError && (
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '480px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #edf2f7' }}>
                  <th
                    style={{
                      paddingBottom: '12px',
                      fontSize: '11px',
                      color: '#cbd5e0',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                    }}
                  >
                    FEATURE NAME
                  </th>
                  <th
                    style={{
                      paddingBottom: '12px',
                      fontSize: '11px',
                      color: '#cbd5e0',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                    }}
                  >
                    MENTIONS
                  </th>
                  <th
                    className="fa-col-score"
                    style={{
                      paddingBottom: '12px',
                      fontSize: '11px',
                      color: '#cbd5e0',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                    }}
                  >
                    SENTIMENT SCORE
                  </th>
                  <th
                    style={{
                      paddingBottom: '12px',
                      fontSize: '11px',
                      color: '#cbd5e0',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                    }}
                  >
                    PRIORITY
                  </th>
                  <th
                    className="fa-col-date"
                    style={{
                      paddingBottom: '12px',
                      fontSize: '11px',
                      color: '#cbd5e0',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                    }}
                  >
                    DATE ADDED
                  </th>
                  <th
                    className="fa-col-action"
                    style={{
                      paddingBottom: '12px',
                      fontSize: '11px',
                      color: '#cbd5e0',
                      fontWeight: '700',
                      letterSpacing: '0.05em',
                    }}
                  >
                    ACTION
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredFeatures.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        textAlign: 'center',
                        padding: '32px 0',
                        color: '#a0aec0',
                        fontSize: '13px',
                      }}
                    >
                      No features match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredFeatures.map((f) => (
                    <tr key={f._id || f.id} style={{ borderBottom: '1px solid #f7fafc' }}>
                      <td
                        className="fa-table-cell fa-table-name"
                        style={{
                          padding: '16px 0',
                          fontSize: '14px',
                          color: '#4a5568',
                          fontWeight: '500',
                        }}
                      >
                        <span
                          style={{
                            display: 'inline-block',
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: priorityStyles[f.priority]?.dot ?? '#ccc',
                            marginRight: '10px',
                            flexShrink: 0,
                          }}
                        />
                        {f.name}
                      </td>
                      <td
                        className="fa-table-cell"
                        style={{
                          fontSize: '14px',
                          color: '#4299e1',
                          fontWeight: '700',
                          padding: '16px 8px 16px 0',
                        }}
                      >
                        {f.mentions}
                      </td>
                      <td
                        className="fa-col-score fa-table-cell"
                        style={{ padding: '16px 8px 16px 0' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '80px',
                              height: '6px',
                              background: '#edf2f7',
                              borderRadius: '3px',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${Math.min(f.score, 100)}%`,
                                height: '100%',
                                background: '#ed8936',
                              }}
                            />
                          </div>
                          <span style={{ fontSize: '13px', color: '#ed8936', fontWeight: '700' }}>
                            +{f.score}
                          </span>
                        </div>
                      </td>
                      <td className="fa-table-cell" style={{ padding: '16px 8px 16px 0' }}>
                        <span
                          style={{
                            background: priorityStyles[f.priority]?.bg ?? '#edf2f7',
                            color: priorityStyles[f.priority]?.text ?? '#718096',
                            padding: '4px 12px',
                            borderRadius: '20px',
                            fontSize: '11px',
                            fontWeight: '700',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {f.priority}
                        </span>
                      </td>
                      <td
                        className="fa-col-date fa-table-cell"
                        style={{
                          fontSize: '13px',
                          color: '#718096',
                          padding: '16px 8px 16px 0',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {f.date}
                      </td>
                      <td
                        className="fa-col-action fa-table-cell"
                        style={{ fontSize: '13px', color: '#a0aec0', padding: '16px 0' }}
                      >
                        <span style={{ marginRight: '8px' }}>—</span>
                        <button
                          onClick={() => {
                            setEditItem(f)
                            setEditPriority(f.priority)
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#4299e1',
                            cursor: 'pointer',
                            padding: 0,
                            fontSize: '13px',
                            fontWeight: '500',
                          }}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* BOTTOM PANELS */}
        <div
          className="fa-bottom-grid"
          style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}
        >
          {/* Sprint Backlog */}
          <div
            style={{
              background: '#fff',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              maxHeight: '480px',
              overflowY: 'auto',
            }}
          >
            {/* Sprint header row */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '8px',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#2d3748', margin: 0 }}>
                  Sprint Backlog
                </h2>
                <span
                  style={{
                    background: '#ebf8ff',
                    color: '#3182ce',
                    fontSize: '10px',
                    fontWeight: '800',
                    padding: '2px 8px',
                    borderRadius: '10px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  ACTIVE SPRINT
                </span>
              </div>
              <span style={{ fontSize: '12px', color: '#cbd5e0' }}>
                {sprintLoading ? 'Loading...' : `Top ${sprintItems.length}`}
              </span>
            </div>

            {/* Resolve button row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '16px',
                flexWrap: 'wrap',
              }}
            >
              <button
                className="resolve-btn"
                onClick={handleMarkAllResolved}
                disabled={resolving || sprintLoading || sprintItems.length === 0}
              >
                {resolving ? (
                  <>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      style={{ animation: 'spin 0.8s linear infinite' }}
                    >
                      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                    </svg>
                    Resolving...
                  </>
                ) : (
                  <>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Mark All Resolved
                  </>
                )}
              </button>
              {resolveSuccess && (
                <div className="resolve-success-badge">
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Resolved! Next sprint loaded.
                </div>
              )}
            </div>

            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>

            {sprintLoading && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '24px 0',
                  color: '#a0aec0',
                  fontSize: '13px',
                }}
              >
                Loading sprint backlog...
              </div>
            )}
            {sprintError && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '24px 0',
                  color: '#e53e3e',
                  fontSize: '13px',
                }}
              >
                {sprintError}
              </div>
            )}
            {!sprintLoading && !sprintError && sprintItems.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '24px 0',
                  color: '#a0aec0',
                  fontSize: '13px',
                }}
              >
                🎉 No more high priority items — all resolved!
              </div>
            )}
            {!sprintLoading &&
              !sprintError &&
              sprintItems.map((item) => (
                <div
                  key={item._id || item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 0',
                    borderBottom: '1px solid #f7fafc',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: '#4299e1',
                        color: '#fff',
                        fontSize: '12px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {item.rank}
                    </span>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: '#2d3748' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '12px', color: '#a0aec0' }}>
                        {item.mentions} mentions <span style={{ margin: '0 4px' }}>•</span>
                        <span style={{ color: priorityStyles[item.priority]?.text ?? '#718096' }}>
                          {item.priority}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span style={{ color: '#cbd5e0' }}>—</span>
                </div>
              ))}
          </div>

          {/* Product Backlog */}
          <div
            style={{
              background: '#fff',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
              maxHeight: '480px',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '20px',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <h2 style={{ fontSize: '15px', fontWeight: '700', color: '#2d3748', margin: 0 }}>
                Product Backlog
              </h2>
              <span style={{ color: '#cbd5e0', fontSize: '12px' }}>
                {backlogLoading ? 'Loading...' : `${backlogItems.length} unresolved`}
              </span>
            </div>
            {backlogLoading && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '24px 0',
                  color: '#a0aec0',
                  fontSize: '13px',
                }}
              >
                Loading backlog...
              </div>
            )}
            {backlogError && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '24px 0',
                  color: '#e53e3e',
                  fontSize: '13px',
                }}
              >
                {backlogError}
              </div>
            )}
            {!backlogLoading && !backlogError && backlogItems.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '24px 0',
                  color: '#a0aec0',
                  fontSize: '13px',
                }}
              >
                No negative feedback found.
              </div>
            )}
            {!backlogLoading &&
              !backlogError &&
              backlogItems.map((item) => (
                <div
                  key={item._id || item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 0',
                    borderBottom: '1px solid #f7fafc',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: '#edf2f7',
                        color: '#718096',
                        fontSize: '12px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {item.rank}
                    </span>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: '600', color: '#2d3748' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '12px', color: '#a0aec0' }}>
                        {item.mentions} mentions <span style={{ margin: '0 4px' }}>•</span>
                        <span style={{ color: priorityStyles[item.priority]?.text ?? '#718096' }}>
                          {item.priority}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span style={{ color: '#cbd5e0' }}>—</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      {showSendModal && (
        <SendReportModal
          members={teamMembers}
          onClose={() => setShowSendModal(false)}
          senderName={name}
          generatePDF={generatePDF}
        />
      )}

      {editItem && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              padding: '32px',
              width: '400px',
              maxWidth: '90vw',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            }}
          >
            <h3
              style={{ fontSize: '16px', fontWeight: '700', color: '#2d3748', margin: '0 0 8px' }}
            >
              Edit Priority
            </h3>
            <p style={{ fontSize: '13px', color: '#718096', margin: '0 0 20px', lineHeight: 1.5 }}>
              {editItem.name}
            </p>
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}
            >
              {['High', 'Medium', 'Low'].map((p) => (
                <button
                  key={p}
                  onClick={() => setEditPriority(p)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '8px',
                    border:
                      editPriority === p
                        ? '2px solid ' + priorityStyles[p].dot
                        : '1px solid #e2e8f0',
                    background: editPriority === p ? priorityStyles[p].bg : '#fff',
                    color: editPriority === p ? priorityStyles[p].text : '#4a5568',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: priorityStyles[p].dot,
                      flexShrink: 0,
                    }}
                  />
                  {p}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setEditItem(null)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#fff',
                  color: '#4a5568',
                  fontSize: '13px',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                disabled={editSaving}
                style={{
                  padding: '8px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#2563eb',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  opacity: editSaving ? 0.7 : 1,
                }}
              >
                {editSaving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
