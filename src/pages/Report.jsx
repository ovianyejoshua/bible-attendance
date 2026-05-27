import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { G } from '../constants/theme'
import { Card, Button, Input, Label } from '../components/UI'
import { roundUpHalf } from '../utils/helpers'

export default function Report({ study, sessions }) {
  const [members, setMembers] = useState([])
  const [attendance, setAttendance] = useState([])
  const [rangeStart, setRangeStart] = useState('')
  const [rangeEnd, setRangeEnd] = useState('')
  const [passMark, setPassMark] = useState(null)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (study) loadData()
    else setLoading(false)
  }, [study])

  useEffect(() => {
    if (sessions.length > 0 && !rangeStart && !rangeEnd) {
      setRangeStart(String(sessions[0]?.chapter || ''))
      setRangeEnd(String(sessions[sessions.length - 1]?.chapter || ''))
    }
  }, [sessions])

  const loadData = async () => {
    const [{ data: mem }, { data: att }] = await Promise.all([
      supabase.from('bs_members').select('*').order('name'),
      supabase.from('bs_attendance').select('*').eq('study_id', study.id),
    ])
    setMembers(mem || [])
    setAttendance(att || [])
    setLoading(false)
  }

  // Compute report for selected range
  const chStart = parseInt(rangeStart) || sessions[0]?.chapter || 1
  const chEnd = parseInt(rangeEnd) || sessions[sessions.length - 1]?.chapter || 1
  const rangeSessions = sessions.filter(s => s.chapter >= chStart && s.chapter <= chEnd)
  const total = rangeSessions.length
  const autoPassMark = roundUpHalf(total)
  const effectivePassMark = passMark !== null ? passMark : autoPassMark

  const memberStats = members.map(m => {
    const attended = attendance.filter(a => a.member_id === m.id && a.chapter >= chStart && a.chapter <= chEnd).length
    const pct = total > 0 ? Math.round((attended / total) * 100) : 0
    const status = attended >= effectivePassMark ? 'pass' : attended >= Math.ceil(effectivePassMark * 0.6) ? 'probation' : 'risk'
    return { ...m, attended, pct, status }
  }).sort((a, b) => b.attended - a.attended)

  const groupAvg = memberStats.length > 0 ? Math.round(memberStats.reduce((s, m) => s + m.pct, 0) / memberStats.length) : 0

  const generateText = () => {
    const lines = [
      `📖 *${study?.book_name} Attendance Report*`,
      `Chapters ${chStart}–${chEnd} (${total} sessions)`,
      `Pass mark: ${effectivePassMark}/${total}`,
      ``,
      ...memberStats.map(m => {
        const icon = m.status === 'pass' ? '✅' : m.status === 'probation' ? '⚠️' : '❌'
        const label = m.status === 'probation' ? ' — Probation' : m.status === 'risk' ? ' — At risk' : ''
        return `${icon} ${m.name}: ${m.attended}/${total} (${m.pct}%)${label}`
      }),
      ``,
      `📊 Group Average: ${groupAvg}%`,
    ]
    return lines.join('\n')
  }

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(generateText())
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // fallback
      const ta = document.createElement('textarea')
      ta.value = generateText()
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  if (loading) return <p style={{ color: G.textLight, textAlign: 'center', padding: 48 }}>Loading...</p>

  if (!study || sessions.length === 0) return (
    <Card style={{ textAlign: 'center', padding: 48 }}>
      <div style={{ fontSize: 36, marginBottom: 10 }}>📊</div>
      <p style={{ color: G.textLight }}>No study set up yet.</p>
    </Card>
  )

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Report</h2>
        <p style={{ fontSize: 13, color: G.textLight, marginTop: 3 }}>{study.book_name}</p>
      </div>

      {/* Range selector */}
      <Card style={{ marginBottom: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12 }}>Report Range</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <div><Label>From Ch.</Label><Input type="number" value={rangeStart} onChange={e => setRangeStart(e.target.value)} placeholder={String(sessions[0]?.chapter || '')} /></div>
          <div><Label>To Ch.</Label><Input type="number" value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} placeholder={String(sessions[sessions.length - 1]?.chapter || '')} /></div>
          <div>
            <Label>Pass Mark</Label>
            <Input type="number" value={passMark !== null ? passMark : autoPassMark}
              onChange={e => setPassMark(e.target.value === '' ? null : parseInt(e.target.value))}
              placeholder={String(autoPassMark)} />
          </div>
        </div>
        <div style={{ fontSize: 11, color: G.textLight, marginTop: 8 }}>
          {total} sessions · Auto pass mark: {autoPassMark}/{total}
        </div>
      </Card>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 16 }}>
        <Card padding={12}>
          <div style={{ fontSize: 11, fontWeight: 700, color: G.textLight, textTransform: 'uppercase', marginBottom: 4 }}>Passing</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: G.green }}>{memberStats.filter(m => m.status === 'pass').length}</div>
        </Card>
        <Card padding={12}>
          <div style={{ fontSize: 11, fontWeight: 700, color: G.textLight, textTransform: 'uppercase', marginBottom: 4 }}>Probation</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: G.amber }}>{memberStats.filter(m => m.status === 'probation').length}</div>
        </Card>
        <Card padding={12}>
          <div style={{ fontSize: 11, fontWeight: 700, color: G.textLight, textTransform: 'uppercase', marginBottom: 4 }}>At Risk</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: G.red }}>{memberStats.filter(m => m.status === 'risk').length}</div>
        </Card>
      </div>

      {/* Member breakdown */}
      <Card padding={0} style={{ marginBottom: 16 }}>
        {memberStats.map((m, i) => (
          <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: i < memberStats.length - 1 ? `1px solid ${G.border}` : 'none' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{m.name}</div>
              <div style={{ marginTop: 4 }}>
                <div style={{ height: 5, borderRadius: 3, background: G.grayMid, overflow: 'hidden' }}>
                  <div style={{ height: '100%', borderRadius: 3, width: `${m.pct}%`, background: m.status === 'pass' ? G.green : m.status === 'probation' ? G.amber : G.red, transition: 'width 0.4s' }} />
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{m.attended}/{total}</div>
              <div style={{ fontSize: 11, color: G.textLight }}>{m.pct}%</div>
            </div>
            <div style={{ fontSize: 18 }}>
              {m.status === 'pass' ? '✅' : m.status === 'probation' ? '⚠️' : '❌'}
            </div>
          </div>
        ))}
        <div style={{ padding: '12px 16px', background: G.grayLight, borderRadius: '0 0 14px 14px', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 700, fontSize: 13 }}>Group Average</span>
          <span style={{ fontWeight: 800, fontSize: 13, color: groupAvg >= (effectivePassMark / total * 100) ? G.green : G.amber }}>{groupAvg}%</span>
        </div>
      </Card>

      {/* Preview */}
      <Card style={{ marginBottom: 16, background: G.grayLight }}>
        <div style={{ fontWeight: 700, fontSize: 12, color: G.textLight, marginBottom: 8, textTransform: 'uppercase' }}>WhatsApp Preview</div>
        <pre style={{ fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-wrap', fontFamily: 'inherit', color: G.text }}>{generateText()}</pre>
      </Card>

      <Button onClick={copyReport} variant={copied ? 'light' : 'primary'} style={{ width: '100%', justifyContent: 'center', padding: '14px' }}>
        {copied ? '✓ Copied to Clipboard' : '📋 Copy Report for WhatsApp'}
      </Button>
    </div>
  )
}
