import { useState, useEffect } from 'react'
import { G } from './constants/theme'
import Members from './pages/Members'
import Study from './pages/Study'
import Attendance from './pages/Attendance'
import Report from './pages/Report'
import { BottomNav } from './components/UI'

const ADMIN_PIN = '1234' // change this to whatever pin you want

export default function App() {
  const [page, setPage] = useState('attendance')
  const [isAdmin, setIsAdmin] = useState(false)
  const [study, setStudy] = useState(null)
  const [sessions, setSessions] = useState([])
  const [pinModal, setPinModal] = useState(false)
  const [pin, setPin] = useState('')
  const [pinErr, setPinErr] = useState('')

  useEffect(() => {
    const saved = localStorage.getItem('bs_admin')
    if (saved === 'true') setIsAdmin(true)
  }, [])

  const handleStudyChange = (s, sess) => {
    setStudy(s)
    setSessions(sess)
  }

  const enterAdmin = () => {
    if (pin === ADMIN_PIN) {
      setIsAdmin(true)
      localStorage.setItem('bs_admin', 'true')
      setPinModal(false)
      setPin('')
      setPinErr('')
    } else {
      setPinErr('Wrong PIN.')
    }
  }

  const exitAdmin = () => {
    setIsAdmin(false)
    localStorage.removeItem('bs_admin')
  }

  const pages = {
    members: <Members isAdmin={isAdmin} />,
    study: <Study isAdmin={isAdmin} onStudyChange={handleStudyChange} />,
    attendance: <Attendance study={study} sessions={sessions} />,
    report: <Report study={study} sessions={sessions} />,
  }

  return (
    <div style={{ minHeight: '100vh', background: G.bg, paddingBottom: 80, fontFamily: "'Outfit', sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700;800&display=swap" rel="stylesheet" />

      <div style={{ maxWidth: 540, margin: '0 auto', padding: '20px 16px 0' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 32, height: 32, background: G.primary, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>📖</div>
            <span style={{ fontWeight: 800, fontSize: 15, color: G.text }}>Bible Study</span>
          </div>
          <div>
            {isAdmin ? (
              <button onClick={exitAdmin} style={{ background: G.redLight, border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: G.red, fontFamily: 'inherit' }}>
                Exit Admin
              </button>
            ) : (
              <button onClick={() => setPinModal(true)} style={{ background: G.grayLight, border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: G.textLight, fontFamily: 'inherit' }}>
                Admin
              </button>
            )}
          </div>
        </div>

        {isAdmin && (
          <div style={{ background: G.amberLight, borderRadius: 10, padding: '8px 14px', marginBottom: 16, fontSize: 12, fontWeight: 700, color: '#92400e' }}>
            🔑 Admin mode active
          </div>
        )}

        {pages[page]}
      </div>

      <BottomNav page={page} setPage={setPage} />

      {/* PIN Modal */}
      {pinModal && (
        <div onClick={e => e.target === e.currentTarget && setPinModal(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: 20 }}>
          <div style={{ background: G.white, borderRadius: 20, padding: 28, width: '100%', maxWidth: 320 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 17, fontWeight: 700 }}>Enter Admin PIN</h3>
            <input
              type="password"
              value={pin}
              onChange={e => { setPin(e.target.value); setPinErr('') }}
              onKeyDown={e => e.key === 'Enter' && enterAdmin()}
              placeholder="PIN"
              autoFocus
              style={{ width: '100%', padding: '12px 14px', borderRadius: 10, border: `1.5px solid ${pinErr ? G.red : G.border}`, fontSize: 18, outline: 'none', boxSizing: 'border-box', textAlign: 'center', letterSpacing: 8, fontFamily: 'inherit' }}
            />
            {pinErr && <p style={{ color: G.red, fontSize: 13, marginTop: 8 }}>{pinErr}</p>}
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button onClick={enterAdmin} style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: G.primary, color: G.white, fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>Enter</button>
              <button onClick={() => { setPinModal(false); setPin(''); setPinErr('') }} style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: G.grayLight, color: G.text, fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
