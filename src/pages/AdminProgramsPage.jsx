import { useEffect, useState } from 'react'
import { deleteProgram } from '../api/admin.js'
import { listPrograms } from '../api/programs.js'
import { navigate } from '../nav.js'
import { Empty, ErrorBox, Loading, PageHead } from '../ui.jsx'
import ProgramCard, { Badges, ProgramInfo } from './ProgramCard.jsx'
import { matchesSearch } from './programText.js'

/** 관리자의 프로그램 목록과 상세. 학생별 판정은 없다. */
export default function AdminProgramsPage({ id = null }) {
  const [programs, setPrograms] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let ignore = false
    listPrograms()
      .then((list) => { if (!ignore) setPrograms([...list].sort((a, b) => b.id - a.id)) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [])

  if (error) return <ErrorBox onRetry={() => window.location.reload()}>{error}</ErrorBox>
  if (!programs) return <Loading>프로그램을 불러오고 있어요.</Loading>
  if (id !== null) {
    const program = programs.find((p) => p.id === id)
    return program ? <Detail program={program} />
      : <Empty>프로그램을 찾을 수 없어요. <a className="link" href="/admin/programs">목록으로</a></Empty>
  }

  const shown = programs.filter((p) => matchesSearch(p, search))
  return (
    <>
      <PageHead title="프로그램 탐색" desc={`등록된 프로그램 ${programs.length}개`}>
        <a className="btn-primary" href="/admin/notices">공지 등록</a>
      </PageHead>
      <input className="input mb-5" type="search" aria-label="프로그램 검색" placeholder="프로그램 이름, 주관, 태그로 검색"
        value={search} onChange={(e) => setSearch(e.target.value)} />
      {shown.length === 0 && <Empty>{programs.length === 0 ? '등록된 프로그램이 없어요.' : '검색 결과가 없어요.'}</Empty>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((program) => <li key={program.id}><ProgramCard item={{ program }} base="/admin/programs" /></li>)}
      </ul>
    </>
  )
}

function Detail({ program: p }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function remove() {
    if (!window.confirm(`'${p.title}' 프로그램을 삭제할까요? 되돌릴 수 없어요.`)) return
    setBusy(true); setError('')
    try {
      await deleteProgram(p.id)
      navigate('/admin/programs', { replace: true })
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  return (
    <>
      <a href="/admin/programs" className="link text-sm">← 목록으로</a>
      <article className="card mt-3 p-6 md:p-8">
        <Badges item={{ program: p }} />
        <h1 className="mt-3 text-2xl font-bold wrap-anywhere">{p.title}</h1>
        <ProgramInfo program={p} />
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="mt-6 flex gap-2">
          <a className="btn-primary" href={`/admin/notices/${p.id}`}>수정</a>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={remove}>{busy ? '삭제 중...' : '삭제'}</button>
        </div>
      </article>
    </>
  )
}
