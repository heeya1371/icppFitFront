import { useEffect, useRef, useState } from 'react'
import { addBusyTime, deleteBusyTime, listBusyTimes, updateBusyTime } from '../api/busyTimes.js'
import { getToken } from '../api/client.js'
import './TimetablePage.css'

const DAYS = [
  ['MONDAY', '월'], ['TUESDAY', '화'], ['WEDNESDAY', '수'], ['THURSDAY', '목'],
  ['FRIDAY', '금'], ['SATURDAY', '토'], ['SUNDAY', '일'],
]
const DAY_LABEL = Object.fromEntries(DAYS)
// 백엔드 BusyType과 같은 값이다. 공인출석은 CLASS에만 적용된다.
const TYPES = [
  { value: 'CLASS', label: '강의', placeholder: '예: 자료구조' },
  { value: 'WORK', label: '아르바이트', placeholder: '예: 카페 알바' },
  { value: 'ETC', label: '개인일정', placeholder: '예: 동아리 모임' },
]
const TYPE_LABEL = Object.fromEntries(TYPES.map((t) => [t.value, t.label]))
const SNAP = 30
const LAST_MINUTE = 23 * 60 + 59   // 백엔드 LocalTime은 24:00을 받지 않는다

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
const toTime = (minutes) => {
  const m = Math.min(minutes, LAST_MINUTE)
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
const nameOf = (item) => item.title || TYPE_LABEL[item.type]
const today = () => new Date().toLocaleDateString('sv-SE')   // YYYY-MM-DD

function periodText({ validFrom, validTo }) {
  return validFrom || validTo ? `${validFrom ?? ''} ~ ${validTo ?? ''}`.trim() : ''
}

function overlaps(a, b) {
  return a.dayOfWeek === b.dayOfWeek
    && toMinutes(a.startTime) < toMinutes(b.endTime) && toMinutes(a.endTime) > toMinutes(b.startTime)
    && (!a.validTo || !b.validFrom || a.validTo >= b.validFrom)
    && (!b.validTo || !a.validFrom || b.validTo >= a.validFrom)
}

/** 시간이 겹치는 일정끼리 칸을 나눠 나란히 놓는다. */
function layout(items) {
  const placed = []
  let group = [], groupEnd = -1
  const flush = () => {
    const lanes = Math.max(0, ...group.map((g) => g.lane + 1))
    placed.push(...group.map((g) => ({ ...g, lanes })))
    group = []
  }
  for (const item of [...items].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))) {
    const start = toMinutes(item.startTime), end = toMinutes(item.endTime)
    if (start >= groupEnd) { flush(); groupEnd = -1 }
    let lane = 0
    while (group.some((g) => g.lane === lane && g.end > start)) lane++
    group.push({ item, start, end, lane })
    groupEnd = Math.max(groupEnd, end)
  }
  flush()
  return placed
}

export default function TimetablePage() {
  const [items, setItems] = useState(null)
  const [needLogin, setNeedLogin] = useState(() => !getToken())
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)

  function failed(e) {
    if (e.status === 401) setNeedLogin(true)
    else setError(e.message)
  }

  async function reload() {
    setError('')
    try { setItems(await listBusyTimes()) } catch (e) { failed(e) }
  }

  useEffect(() => {
    if (!getToken()) return
    let ignore = false
    listBusyTimes()
      .then((list) => { if (!ignore) setItems(list) })
      .catch((e) => { if (!ignore) failed(e) })
    return () => { ignore = true }
  }, [])

  if (needLogin) {
    return (
      <main className="tt">
        <p role="alert">로그인하면 시간표를 볼 수 있어요.</p>
        <a href="/login">로그인 화면으로</a>
      </main>
    )
  }

  const openNew = (dayOfWeek = 'MONDAY', startTime = '09:00', endTime = '10:00') =>
    setEditing({ id: null, type: 'CLASS', title: '', validFrom: '', validTo: '',
      slots: [{ key: 0, dayOfWeek, startTime, endTime }] })
  const openEdit = (b) =>
    setEditing({ id: b.id, type: b.type, title: b.title ?? '', validFrom: b.validFrom ?? '', validTo: b.validTo ?? '',
      slots: [{ key: 0, dayOfWeek: b.dayOfWeek, startTime: b.startTime.slice(0, 5), endTime: b.endTime.slice(0, 5) }] })

  return (
    <main className="tt">
      <header className="tt-head">
        <h2>내 시간표</h2>
        <a href="/planner">AI 플래너</a>
        <a href="/programs">프로그램</a>
        <a href="/score">내 점수</a>
        <a href="/login">내 정보</a>
        <button type="button" className="tt-primary" disabled={!items} onClick={() => openNew()}>+ 일정 추가</button>
      </header>
      <ul className="tt-legend" aria-label="일정 구분">
        {TYPES.map((t) => <li key={t.value} className={`tt-${t.value}`}>{t.label}</li>)}
      </ul>
      {error && <p role="alert" className="tt-error">{error} <button type="button" onClick={reload}>다시 시도</button></p>}
      {!items && !error && <p>시간표를 불러오고 있어요.</p>}
      {items && (
        <>
          <p className="tt-hint">
            {items.length === 0 ? '아직 일정이 없어요. ' : ''}빈칸을 누르거나 끌어서 추가하고, 일정을 누르면 고칠 수 있어요.
          </p>
          <Grid items={items} onPick={openNew} onOpen={openEdit} />
        </>
      )}
      {editing && (
        <EventDialog initial={editing} items={items} onClose={() => setEditing(null)}
          onChanged={reload} onUnauthorized={() => setNeedLogin(true)} />
      )}
    </main>
  )
}

function Grid({ items, onPick, onOpen }) {
  const [drag, setDrag] = useState(null)
  const firstHour = Math.min(9, ...items.map((b) => Math.floor(toMinutes(b.startTime) / 60)))
  const lastHour = Math.max(22, ...items.map((b) => Math.ceil(toMinutes(b.endTime) / 60)))
  const base = firstHour * 60, total = (lastHour - firstHour) * 60
  const hours = Array.from({ length: lastHour - firstHour }, (_, i) => firstHour + i)
  const place = (start, end) => ({ top: `${((start - base) / total) * 100}%`, height: `${((end - start) / total) * 100}%` })

  /** 포인터 위치의 30분 칸 시작 시각(분) */
  function slotAt(e) {
    const r = e.currentTarget.getBoundingClientRect()
    const cell = Math.floor((((e.clientY - r.top) / r.height) * total) / SNAP)
    return base + Math.min(Math.max(cell, 0), total / SNAP - 1) * SNAP
  }
  const range = (d) => [Math.min(d.from, d.to), Math.max(d.from, d.to) + SNAP]

  function finish(day) {
    if (!drag) return
    const [start, end] = range(drag)
    setDrag(null)
    onPick(day, toTime(start), toTime(drag.from === drag.to ? start + 60 : end))
  }

  return (
    <div className="tt-grid" style={{ '--hours': hours.length }}>
      <div />
      {DAYS.map(([day, label]) => <div key={day} className="tt-day">{label}</div>)}
      <div className="tt-hours">{hours.map((h) => <span key={h}>{h}</span>)}</div>
      {DAYS.map(([day, label]) => (
        <div key={day} className="tt-col" data-day={day}
          // 마우스는 끌어서 범위를 고르고, 터치는 화면 스크롤을 막지 않도록 누른 칸만 쓴다
          onPointerDown={(e) => {
            if (e.pointerType !== 'mouse' || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            const at = slotAt(e)
            setDrag({ day, from: at, to: at })
          }}
          onPointerMove={(e) => { if (drag?.day === day) setDrag({ ...drag, to: slotAt(e) }) }}
          onPointerUp={() => finish(day)}
          onPointerCancel={() => setDrag(null)}
          onClick={(e) => {
            if (e.nativeEvent.pointerType === 'mouse') return
            const at = slotAt(e)
            onPick(day, toTime(at), toTime(at + 60))
          }}>
          {drag?.day === day && (
            <div className="tt-drag" style={place(...range(drag))}>{range(drag).map(toTime).join('~')}</div>
          )}
          {layout(items.filter((b) => b.dayOfWeek === day)).map(({ item, start, end, lane, lanes }) => (
            <button key={item.id} type="button"
              className={`tt-block tt-${item.type}${item.validTo && item.validTo < today() ? ' tt-ended' : ''}`}
              style={{ ...place(start, end), left: `${(lane / lanes) * 100}%`, width: `${100 / lanes}%` }}
              title={[nameOf(item), periodText(item)].filter(Boolean).join('\n')}
              aria-label={`${label}요일 ${toTime(start)}~${toTime(end)} ${TYPE_LABEL[item.type]} ${nameOf(item)} 수정`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); onOpen(item) }}>
              <b>{nameOf(item)}</b>
              <span>{toTime(start)}~{toTime(end)}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

function EventDialog({ initial, items, onClose, onChanged, onUnauthorized }) {
  const ref = useRef(null)
  const nextKey = useRef(1)
  const [form, setForm] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isNew = form.id === null

  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  const set = (name, value) => setForm({ ...form, [name]: value })
  const setSlot = (key, name, value) =>
    set('slots', form.slots.map((s) => (s.key === key ? { ...s, [name]: value } : s)))
  const addSlot = () => set('slots', [...form.slots, { ...form.slots.at(-1), key: nextKey.current++ }])

  const bodyOf = (s) => ({
    dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime,
    type: form.type, title: form.title.trim() || null,
    validFrom: form.validFrom || null, validTo: form.validTo || null,
  })
  const complete = form.slots.filter((s) => s.startTime && s.endTime).map(bodyOf)
  const conflicts = [...new Set(items.filter((b) => b.id !== form.id && complete.some((s) => overlaps(s, b))).map(nameOf))]

  function check() {
    if (form.slots.some((s) => s.endTime <= s.startTime)) {
      return '종료 시각은 시작보다 늦어야 해요. 자정을 넘기는 일정은 요일별로 나눠 주세요.'
    }
    if (complete.some((a, i) => complete.some((b, j) => i < j && overlaps(a, b)))) return '입력한 시간끼리 서로 겹쳐요.'
    if (form.validFrom && form.validTo && form.validTo < form.validFrom) return '적용 기간을 확인해 주세요.'
    return ''
  }

  function failed(e) {
    if (e.status === 401) onUnauthorized()
    else setError(e.message)
    setBusy(false)
  }

  async function save(e) {
    e.preventDefault()
    const problem = check()
    setError(problem)
    if (problem) return
    setBusy(true)
    let saved = 0
    try {
      if (isNew) {
        for (const s of form.slots) { await addBusyTime(bodyOf(s)); saved++ }
      } else {
        await updateBusyTime(form.id, bodyOf(form.slots[0]))
      }
    } catch (err) {
      // 이미 저장된 시간은 빼서 다시 눌러도 중복 저장되지 않게 한다
      if (saved > 0) {
        set('slots', form.slots.slice(saved))
        await onChanged()
      }
      failed(err)
      return
    }
    await onChanged()
    onClose()
  }

  async function remove() {
    if (!window.confirm(`'${nameOf(form)}' 일정을 삭제할까요?`)) return
    setBusy(true); setError('')
    try { await deleteBusyTime(form.id) } catch (err) { failed(err); return }
    await onChanged()
    onClose()
  }

  return (
    <dialog ref={ref} className="tt-dialog" aria-labelledby="tt-dialog-title"
      onCancel={(e) => { e.preventDefault(); if (!busy) onClose() }}>
      <form onSubmit={save}>
        <h3 id="tt-dialog-title">{isNew ? '일정 추가' : '일정 수정'}</h3>

        <fieldset className="tt-types">
          <legend>구분</legend>
          {TYPES.map((t) => (
            <label key={t.value} className={`tt-${t.value}`}>
              <input type="radio" name="type" value={t.value} checked={form.type === t.value}
                onChange={() => set('type', t.value)} /> {t.label}
            </label>
          ))}
        </fieldset>

        <label className="tt-field">이름
          <input name="title" maxLength={100} value={form.title} onChange={(e) => set('title', e.target.value)}
            placeholder={TYPES.find((t) => t.value === form.type).placeholder} />
        </label>

        <fieldset>
          <legend>요일과 시간</legend>
          {form.slots.map((s) => (
            <div key={s.key} className="tt-slot">
              <select aria-label="요일" value={s.dayOfWeek} onChange={(e) => setSlot(s.key, 'dayOfWeek', e.target.value)}>
                {DAYS.map(([day]) => <option key={day} value={day}>{DAY_LABEL[day]}</option>)}
              </select>
              <input type="time" aria-label="시작 시각" required value={s.startTime}
                onChange={(e) => setSlot(s.key, 'startTime', e.target.value)} />
              ~
              <input type="time" aria-label="종료 시각" required value={s.endTime}
                onChange={(e) => setSlot(s.key, 'endTime', e.target.value)} />
              {form.slots.length > 1 && (
                <button type="button" aria-label="이 시간 빼기"
                  onClick={() => set('slots', form.slots.filter((x) => x.key !== s.key))}>×</button>
              )}
            </div>
          ))}
          {isNew && <button type="button" onClick={addSlot}>+ 시간 추가</button>}
        </fieldset>

        <fieldset>
          <legend>적용 기간 (선택)</legend>
          <div className="tt-slot">
            <input type="date" aria-label="적용 시작일" value={form.validFrom} onChange={(e) => set('validFrom', e.target.value)} />
            ~
            <input type="date" aria-label="적용 종료일" value={form.validTo} onChange={(e) => set('validTo', e.target.value)} />
          </div>
          <small>비워 두면 매주 계속 적용돼요.</small>
        </fieldset>

        {conflicts.length > 0 && <p className="tt-warn">이미 있는 일정과 겹쳐요: {conflicts.join(', ')}</p>}
        {error && <p role="alert" className="tt-error">{error}</p>}

        <div className="tt-actions">
          {!isNew && <button type="button" className="tt-delete" disabled={busy} onClick={remove}>삭제</button>}
          <button type="button" disabled={busy} onClick={onClose}>취소</button>
          <button type="submit" className="tt-primary" disabled={busy}>{busy ? '저장 중...' : '저장'}</button>
        </div>
      </form>
    </dialog>
  )
}
