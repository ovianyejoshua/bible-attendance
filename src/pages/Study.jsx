import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { G } from '../constants/theme'
import { Card, Button, Input, Label, Modal, Badge } from '../components/UI'
import { generateSchedule, getDayName, fmtShort, fmt, parseLocalDate, toDateStr } from '../utils/helpers'

const DAYS = [0, 1, 2, 3, 4, 5, 6]

export default function Study({ isAdmin, onStudyChange }) {
  const [study, setStudy] = useState(null)
  const [sessions, setSessions] = useState([])
  const [modal, setModal] = useState(false)
  const [editModal, setEditModal] = useState(null)
  const [newDate, setNewDate] = useState('')
  const [editMode, setEditMode] = useState('single')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({
    book_name: '', chapter_start: '', chapter_end: '',
    start_date: '', study_days: [],
    break_start: '', break_days: '0',
  })

  useEffect(() => { load() }, [])

  const load = async () => {
    const { data: studies } = await supabase.from('bs_studies').select('*').order('created_at', { ascending: false }).limit(1)
    if (studies && studies.length > 0) {
      setStudy(studies[0])
      const { data: sess } = await supabase.from('bs_sessions').select('*').eq('study_id', studies[0].id).order('chapter')
      setSessions(sess || [])
      onStudyChange && onStudyChange(studies[0], sess || [])
    }
    setLoading(false)
  }

  const toggleDay = (d) => setForm(p => ({
    ...p,
    study_days: p.study_days.includes(d) ? p.study_days.filter(x => x !== d) : [...p.study_days, d].sort()
  }))

  const createStudy = async () => {
    if (!form.book_name || !form.chapter_start || !form.chapter_end || !form.start_date || form.study_days.length === 0) return
    setSaving(true)
    if (study) await supabase.from('bs_studies').update({ archived: true }).eq('id', study.id)
    const studyData = {
      book_name: form.book_name,
      chapter_start: parseInt(form.chapter_start),
      chapter_end: parseInt(form.chapter_end),
      start_date: form.start_date,
      study_days: form.study_days,
      break_start: form.break_start || null,
      break_days: parseInt(form.break_days) || 0,
      archived: false,
    }
    const { data: newStudy, error } = await supabase.from('bs_studies').insert(studyData).select().single()
    if (error) { setSaving(false); return }
    const schedule = generateSchedule(studyData)
    const sessionRows = schedule.map(s => ({ study_id: newStudy.id, ...s }))
    await supabase.from('bs_sessions').insert(sessionRows)
    const { data: sess } = await supabase.from('bs_sessions').select('*').eq('study_id', newStudy.id).order('chapter')
    setStudy(newStudy)
    setSessions(sess || [])
    onStudyChange && onStudyChange(newStudy, sess || [])
    setModal(false)
    setForm({ book_name: '', chapter_start: '', chapter_end: '', start_date: '', study_days: [], break_start: '', break_days: '0' })
    setSaving(false)
  }

  const openEdit = (session) => {
    setEditModal(session)
    setNewDate(session.scheduled_date)
    setEditMode('single')
  }

  const saveEdit = async () => {
    if (!newDate || !editModal) return
    setSaving(true)

    const oldDate = parseLocalDate(editModal.scheduled_date)
    const nDate = parseLocalDate(newDate)
    const diffDays = Math.round((nDate - oldDate) / (1000 * 60 * 60 * 24))

    if (diffDays === 0) { setEditModal(null); setNewDate(''); setSaving(false); return }

    if (editMode === 'single') {
      // Only update this session
      await supabase.from('bs_sessions').update({ scheduled_date: newDate }).eq('id', editModal.id)
      const updated = sessions.map(s => s.id === editModal.id ? { ...s, scheduled_date: newDate } : s)
      setSessions(updated)
      onStudyChange && onStudyChange(study, updated)
    } else {
      // Cascade: shift this session and all subsequent ones
      const updated = sessions.map(s => {
        if (s.chapter < editModal.chapter) return s
        const d = parseLocalDate(s.scheduled_date)
        d.setDate(d.getDate() + diffDays)
        return { ...s, scheduled_date: toDateStr(d) }
      })
      const toUpdate = updated.filter(s => s.chapter >= editModal.chapter)
      await Promise.all(toUpdate.map(s =>
        supabase.from('bs_sessions').update({ scheduled_date: s.scheduled_date }).eq('id', s.id)
      ))
      setSessions(updated)
      onStudyChange && onStudyChange(study, updated)
    }

    setEditModal(null)
    setNewDate('')
    setSaving(false)
  }

  const today = toDateStr(new Date())

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Study</h2>
          <p style={{ fontSize: 13, color: G.textLight, marginTop: 3 }}>{study ? study.book_name : 'No active study'}</p>
        </div>
        {isAdmin && <Button onClick={() => setModal(true)}>{study ? 'New Study' : '+ Create Study'}</Button>}
      </div>

      {loading ? (
        <p style={{ color: G.textLight, textAlign: 'center', padding: 32 }}>Loading...</p>
      ) : !study ? (
        <Card style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>📖</div>
          <p style={{ color: G.textLight }}>No study set up yet.</p>
        </Card>
      ) : (
        <>
          <Card style={{ marginBottom: 16, background: G.primaryLight, border: `1px solid ${G.primary}20` }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: G.primaryDark, marginBottom: 6 }}>{study.book_name}</div>
            <div style={{ fontSize: 13, color: G.primaryDark, opacity: 0.8 }}>
              Chapters {study.chapter_start}–{study.chapter_end} · {sessions.length} sessions
            </div>
            <div style={{ fontSize: 13, color: G.primaryDark, opacity: 0.8, marginTop: 2 }}>
              Study days: {study.study_days.map(d => getDayName(d)).join(', ')}
            </div>
          </Card>

          <div style={{ fontSize: 13, fontWeight: 700, color: G.textLight, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>Schedule</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sessions.map(s => {
              const isPast = s.scheduled_date < today
              const isToday = s.scheduled_date === today
              return (
                <Card key={s.id} padding={12} style={{ border: isToday ? `2px solid ${G.primary}` : `1px solid ${G.border}`, opacity: isPast && !isToday ? 0.7 : 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, background: isToday ? G.primary : G.grayLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: isToday ? G.white : G.text }}>
                        {s.chapter}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>Chapter {s.chapter}</div>
                        <div style={{ fontSize: 12, color: G.textLight }}>
                          {fmtShort(s.scheduled_date)}
                          {s.scheduled_date !== s.original_date && <span style={{ color: G.amber, marginLeft: 4 }}>(edited)</span>}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {isToday && <Badge color="green">Today</Badge>}
                      {isAdmin && (
                        <button onClick={() => openEdit(s)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: G.textLight, fontSize: 18 }}>✏️</button>
                      )}
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {/* Create Study Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={study ? 'Start New Study' : 'Create Study'}>
        {study && <div style={{ background: G.amberLight, borderRadius: 10, padding: 12, marginBottom: 16, fontSize: 13, color: '#92400e' }}>This will archive the current study ({study.book_name}) and start a new one.</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><Label>Book Name *</Label><Input value={form.book_name} onChange={e => setForm(p => ({ ...p, book_name: e.target.value }))} placeholder="e.g. Psalms" /></div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div><Label>From Chapter *</Label><Input type="number" value={form.chapter_start} onChange={e => setForm(p => ({ ...p, chapter_start: e.target.value }))} placeholder="1" /></div>
            <div><Label>To Chapter *</Label><Input type="number" value={form.chapter_end} onChange={e => setForm(p => ({ ...p, chapter_end: e.target.value }))} placeholder="50" /></div>
          </div>
          <div><Label>Start Date *</Label><Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} /></div>
          <div>
            <Label>Study Days *</Label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {DAYS.map(d => (
                <button key={d} onClick={() => toggleDay(d)} style={{ padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600, fontSize: 12, background: form.study_days.includes(d) ? G.primary : G.grayLight, color: form.study_days.includes(d) ? G.white : G.text }}>
                  {getDayName(d)}
                </button>
              ))}
            </div>
          </div>
          <div style={{ borderTop: `1px solid ${G.border}`, paddingTop: 14 }}>
            <Label>Midway Break (optional)</Label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div><Label>Break Start Date</Label><Input type="date" value={form.break_start} onChange={e => setForm(p => ({ ...p, break_start: e.target.value }))} /></div>
              <div><Label>Number of Days</Label><Input type="number" value={form.break_days} onChange={e => setForm(p => ({ ...p, break_days: e.target.value }))} placeholder="0" /></div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Button onClick={createStudy} disabled={saving} style={{ flex: 1, justifyContent: 'center' }}>{saving ? 'Creating...' : 'Create Study'}</Button>
            <Button variant="light" onClick={() => setModal(false)} style={{ flex: 1, justifyContent: 'center' }}>Cancel</Button>
          </div>
        </div>
      </Modal>

      {/* Edit Date Modal */}
      <Modal open={!!editModal} onClose={() => { setEditModal(null); setNewDate('') }} title={`Edit Chapter ${editModal?.chapter}`}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><Label>New Date</Label><Input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} /></div>

          <div>
            <Label>Edit Mode</Label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div onClick={() => setEditMode('single')} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, border: `2px solid ${editMode === 'single' ? G.primary : G.border}`, cursor: 'pointer', background: editMode === 'single' ? G.primaryLight : G.white }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${editMode === 'single' ? G.primary : G.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {editMode === 'single' && <div style={{ width: 10, height: 10, borderRadius: '50%', background: G.primary }} />}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>This session only</div>
                  <div style={{ fontSize: 12, color: G.textLight }}>Only Chapter {editModal?.chapter} moves. Others stay.</div>
                </div>
              </div>
              <div onClick={() => setEditMode('cascade')} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, border: `2px solid ${editMode === 'cascade' ? G.primary : G.border}`, cursor: 'pointer', background: editMode === 'cascade' ? G.primaryLight : G.white }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${editMode === 'cascade' ? G.primary : G.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {editMode === 'cascade' && <div style={{ width: 10, height: 10, borderRadius: '50%', background: G.primary }} />}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>Shift from here</div>
                  <div style={{ fontSize: 12, color: G.textLight }}>Chapter {editModal?.chapter} and all following sessions shift by the same number of days.</div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <Button onClick={saveEdit} disabled={saving} style={{ flex: 1, justifyContent: 'center' }}>{saving ? 'Saving...' : 'Save'}</Button>
            <Button variant="light" onClick={() => { setEditModal(null); setNewDate('') }} style={{ flex: 1, justifyContent: 'center' }}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
