import { G } from '../constants/theme'

export function Card({ children, style = {}, padding = 16 }) {
  return (
    <div style={{ background: G.white, borderRadius: 14, border: `1px solid ${G.border}`, padding, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', ...style }}>
      {children}
    </div>
  )
}

export function Button({ children, variant = 'primary', size = 'md', style = {}, ...props }) {
  const v = {
    primary: { bg: G.primary, color: G.white },
    light: { bg: G.grayLight, color: G.text },
    danger: { bg: G.red, color: G.white },
    amber: { bg: G.amber, color: '#1e293b' },
    ghost: { bg: 'transparent', color: G.textLight },
  }[variant] || { bg: G.primary, color: G.white }
  const pad = size === 'sm' ? '7px 12px' : size === 'lg' ? '14px 24px' : '10px 18px'
  const fs = size === 'sm' ? 12 : 14
  return (
    <button {...props} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: pad, borderRadius: 10, border: 'none', background: v.bg, color: v.color, fontWeight: 600, fontSize: fs, cursor: 'pointer', fontFamily: 'inherit', opacity: props.disabled ? 0.5 : 1, transition: 'opacity 0.15s', ...style }}>
      {children}
    </button>
  )
}

export function Input({ style = {}, ...props }) {
  return <input {...props} style={{ width: '100%', padding: '11px 14px', borderRadius: 10, border: `1.5px solid ${G.border}`, fontSize: 14, outline: 'none', background: G.white, color: G.text, boxSizing: 'border-box', fontFamily: 'inherit', ...style }} />
}

export function Label({ children }) {
  return <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: G.textLight, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>{children}</label>
}

export function Badge({ children, color = 'gray' }) {
  const c = { green: { bg: G.greenLight, color: G.green }, red: { bg: G.redLight, color: G.red }, amber: { bg: G.amberLight, color: '#92400e' }, blue: { bg: G.blueLight, color: G.blue }, gray: { bg: G.grayLight, color: G.gray } }[color] || { bg: G.grayLight, color: G.gray }
  return <span style={{ display: 'inline-block', padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: c.bg, color: c.color }}>{children}</span>
}

export function Modal({ open, onClose, title, children }) {
  if (!open) return null
  return (
    <div onClick={e => e.target === e.currentTarget && onClose()} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 300 }}>
      <div style={{ background: G.white, borderRadius: '20px 20px 0 0', padding: '24px 20px 36px', width: '100%', maxWidth: 540, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 -4px 32px rgba(0,0,0,0.12)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{title}</h3>
          <button onClick={onClose} style={{ background: G.grayLight, border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 14, fontWeight: 700 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function BottomNav({ page, setPage }) {
  const tabs = [
    { id: 'members', label: 'Members', emoji: '👥' },
    { id: 'study', label: 'Study', emoji: '📖' },
    { id: 'attendance', label: 'Attendance', emoji: '✅' },
    { id: 'report', label: 'Report', emoji: '📊' },
  ]
  return (
    <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: G.white, borderTop: `1px solid ${G.border}`, display: 'flex', justifyContent: 'space-around', padding: '8px 0 12px', zIndex: 200, boxShadow: '0 -2px 12px rgba(0,0,0,0.06)' }}>
      {tabs.map(t => {
        const active = page === t.id
        return (
          <button key={t.id} onClick={() => setPage(t.id)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, background: 'none', border: 'none', cursor: 'pointer', color: active ? G.primary : G.textLight, padding: '4px 8px', minWidth: 60 }}>
            <div style={{ background: active ? G.primaryLight : 'transparent', borderRadius: 8, padding: '4px 12px', fontSize: 18 }}>{t.emoji}</div>
            <span style={{ fontSize: 10, fontWeight: active ? 700 : 500 }}>{t.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
