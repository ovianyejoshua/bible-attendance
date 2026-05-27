// Parse a YYYY-MM-DD string as LOCAL date (avoids UTC timezone shift)
export const parseLocalDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// Format a local date to YYYY-MM-DD
export const toDateStr = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const fmt = (d) => parseLocalDate(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
export const fmtShort = (d) => parseLocalDate(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })

export const generateSchedule = (study) => {
  const { start_date, study_days, chapter_start, chapter_end, break_start, break_days } = study
  const sessions = []
  let current = parseLocalDate(start_date)
  let chapter = chapter_start

  while (chapter <= chapter_end) {
    const dow = current.getDay()
    let inBreak = false
    if (break_start && Number(break_days) > 0) {
      const bs = parseLocalDate(break_start)
      const be = new Date(bs)
      be.setDate(bs.getDate() + Number(break_days) - 1)
      if (current >= bs && current <= be) inBreak = true
    }
    if (!inBreak && study_days.includes(dow)) {
      const dateStr = toDateStr(current)
      sessions.push({ chapter, scheduled_date: dateStr, original_date: dateStr })
      chapter++
    }
    current.setDate(current.getDate() + 1)
    if (sessions.length > 500) break
  }
  return sessions
}

export const getDayName = (num) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][num]

export const roundUpHalf = (n) => Math.ceil(n / 2)
