import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { G } from '../constants/theme'
import { Card, Button, Badge } from '../components/UI'
import { fmtShort, fmt } from '../utils/helpers'

export default function Attendance({ study, sessions }) {
  const [members, setMembers] = useState([])
  const [attendance, setAttendance] = useState({}) // { session_id: Set of member_ids }
  const [activeSession, setActiveSession] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState('current') // 'current' | 'past'

  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    if (study && sessions.length > 0) {
      loadData()
    } else {
      setLoading(false)
    }
  }, [study, sessions])

  const loadData = async () => {
    const [{ data: mem }, { data: att }] = await Promise.all([
      supabase.from('bs_members').select('*').order('name'),
      supabase.from('bs_attendance').select('*').eq('study_id', study.id),
    ])
    setMembers(mem || [])

    // Build attendance map
    const map = {}
    for (const a of att || []) {
      if (!map[a.session_id]) map[a.session_id] = new Set()
      map[a.session_id].add(a.member_id)
    }
    setAttendance(map)

    // Find today's session or most recent past session
    const todaySession = sessions.find(s => s.scheduled_date === today)
    const pastSessions = sessions.filter(s => s.scheduled_date <= today).sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date))
    setActiveSession(todaySession || pastSessions[0] || sessions[0])
    setLoading(false)
  }

  const toggle = (memberId) => {
    if (!activeSession) return
    setAttendance(p => {
      const cur = new Set(p[activeSession.id] || [])
      cur.has(memberId) ? cur.delete(memberId) : cur.add(memberId)
      return { ...p, [activeSession.id]: cur }
    })
    setSaved(false)
  }

  const saveAttendance = async () => {
    if (!activeSession) return
    setSaving(true)
    // Delete existing for this session
    await supabase.from('bs_attendance').delete().eq('session_id', activeSession.id)
    // Insert current
    const present = Array.from(attendance[activeSession.id] || [])
    if (present.length > 0) {
      await supabase.from('bs_attendance').insert(present.map(mid => ({ study_id: study.id, session_id: activeSession.id, member_id: mid, chapter: activeSession.chapter })))
    }
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  const pastSessions = sessions.filter(s => s.scheduled_date <= today).sort((a, b) => b.chapter - a.chapter)
  const presentCount = activeSession ? (attendance[activeSession.id]?.size || 0) : 0

  if (loading) return <p style={{ color: G.textLight, textAlign: 'center', padding: 48 }}>Loading...</p>

  if (!study || sessions.length === 0) return (
    <Card style={{ textAlign: 'center', padding: 48 }}>
      <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
      <p style={{ color: G.textLight }}>No study set up yet. Go to Study to create one.</p>
    </Card>
  )

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Attendance</h2>
        <p style={{ fontSize: 13, color: G.textLight, marginTop: 3 }}>{study.book_name}</p>
      </div>

      {/* Session selector */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <Button variant={view === 'current' ? 'primary' : 'light'} size="sm" onClick={() => setView('current')}>Current</Button>
        <Button variant={view === 'past' ? 'primary' : 'light'} size="sm" onClick={() => setView('past')}>Past Sessions</Button>
      </div>

      {view === 'past' && (
        <div style={{ marginBottom: 16 }}>
          <Card padding={0}>
            {pastSessions.length === 0 ? (
              <p style={{ padding: 16, color: G.textLight, fontSize: 13 }}>No past sessions yet.</p>
            ) : pastSessions.map((s, i) => (
              <div key={s.id} onClick={() => { setActiveSession(s); setView('current') }}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: i < pastSessions.length - 1 ? `1px solid ${G.border}` : 'none', cursor: 'pointer', background: activeSession?.id === s.id ? G.primaryLight : 'transparent' }}>
                <div>
                  <span style={{ fontWeight: 600, fontSize: 14 }}>Chapter {s.chapter}</span>
                  <span style={{ fontSize: 12, color: G.textLight, marginLeft: 8 }}>{fmtShort(s.scheduled_date)}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 12, color: G.textLight }}>{attendance[s.id]?.size || 0}/{members.length}</span>
                  {s.scheduled_date === today && <Badge color="green">Today</Badge>}
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {activeSession && view === 'current' && (
        <>
          {/* Session header */}
          <Card style={{ marginBottom: 16, background: G.primaryLight, border: `1px solid ${G.primary}30` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, color: G.primaryDark }}>Chapter {activeSession.chapter}</div>
                <div style={{ fontSize: 13, color: G.primaryDark, opacity: 0.8 }}>{fmt(activeSession.scheduled_date)}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 800, fontSize: 20, color: G.primary }}>{presentCount}/{members.length}</div>
                <div style={{ fontSize: 11, color: G.primaryDark, opacity: 0.7 }}>present</div>
              </div>
            </div>
          </Card>

          {/* Member list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
            {members.map(m => {
              const present = attendance[activeSession.id]?.has(m.id)
              return (
                <div key={m.id} onClick={() => toggle(m.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', borderRadius: 12, border: `2px solid ${present ? G.primary : G.border}`, background: present ? G.primaryLight : G.white, cursor: 'pointer', transition: 'all 0.15s' }}>
                  <div style={{ width: 36, height: 36, borderRadius: '50%', background: present ? G.primary : G.grayLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, color: present ? G.white : G.text, flexShrink: 0, transition: 'all 0.15s' }}>
                    {m.name[0].toUpperCase()}
                  </div>
                  <span style={{ fontWeight: 600, fontSize: 15, flex: 1 }}>{m.name}</span>
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: present ? G.primary : G.grayMid, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}>
                    {present && <span style={{ color: G.white, fontSize: 14 }}>✓</span>}
                  </div>
                </div>
              )
            })}
          </div>

          <Button onClick={saveAttendance} disabled={saving} variant={saved ? 'light' : 'primary'} style={{ width: '100%', justifyContent: 'center', padding: '14px' }}>
            {saving ? 'Saving...' : saved ? '✓ Saved' : 'Save Attendance'}
          </Button>
        </>
      )}
    </div>
  )
}
