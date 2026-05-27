import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { G } from '../constants/theme'
import { Card, Button, Input, Label, Modal, Badge } from '../components/UI'

export default function Members({ isAdmin }) {
  const [members, setMembers] = useState([])
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ name: '', whatsapp: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [])

  const load = async () => {
    const { data } = await supabase.from('bs_members').select('*').order('name')
    setMembers(data || [])
    setLoading(false)
  }

  const save = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    const { data, error } = await supabase.from('bs_members').insert({ name: form.name.trim(), whatsapp: form.whatsapp.trim() }).select().single()
    if (!error) setMembers(p => [...p, data].sort((a, b) => a.name.localeCompare(b.name)))
    setForm({ name: '', whatsapp: '' })
    setModal(false)
    setSaving(false)
  }

  const remove = async (id) => {
    if (!confirm('Remove this member?')) return
    await supabase.from('bs_members').delete().eq('id', id)
    setMembers(p => p.filter(m => m.id !== id))
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Members</h2>
          <p style={{ fontSize: 13, color: G.textLight, marginTop: 3 }}>{members.length} registered</p>
        </div>
        {isAdmin && <Button onClick={() => setModal(true)}>+ Add Member</Button>}
      </div>

      {loading ? (
        <p style={{ color: G.textLight, textAlign: 'center', padding: 32 }}>Loading...</p>
      ) : members.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: 36, marginBottom: 10 }}>👥</div>
          <p style={{ color: G.textLight }}>No members yet.</p>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {members.map((m, i) => (
            <Card key={m.id} padding={14}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 38, height: 38, borderRadius: '50%', background: G.primaryLight, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, color: G.primary, flexShrink: 0 }}>
                  {m.name[0].toUpperCase()}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{m.name}</div>
                  {m.whatsapp && <div style={{ fontSize: 12, color: G.textLight }}>{m.whatsapp}</div>}
                </div>
                {isAdmin && (
                  <button onClick={() => remove(m.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: G.red, fontSize: 18, padding: 4 }}>✕</button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Add Member">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div><Label>Full Name *</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. John Doe" /></div>
          <div><Label>WhatsApp Number</Label><Input value={form.whatsapp} onChange={e => setForm(p => ({ ...p, whatsapp: e.target.value }))} placeholder="+234..." type="tel" /></div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Button onClick={save} disabled={saving} style={{ flex: 1, justifyContent: 'center' }}>{saving ? 'Saving...' : 'Add Member'}</Button>
            <Button variant="light" onClick={() => setModal(false)} style={{ flex: 1, justifyContent: 'center' }}>Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
