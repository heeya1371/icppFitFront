/** 화면 제목. children은 오른쪽에 놓이는 버튼이다. */
export function PageHead({ title, desc, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {desc && <p className="mt-1 text-[15px] text-muted">{desc}</p>}
      </div>
      {children}
    </header>
  )
}

export function ErrorBox({ children, onRetry }) {
  return (
    <div role="alert" className="my-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-danger/25 bg-danger/5 px-4 py-2.5 text-sm text-danger">
      <span>{children}</span>
      {onRetry && <button type="button" className="btn" onClick={onRetry}>다시 시도</button>}
    </div>
  )
}

export const Loading = ({ children = '불러오고 있어요.' }) => (
  <p role="status" className="py-10 text-center text-sm text-muted">{children}</p>
)

export const Empty = ({ children }) => (
  <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">{children}</div>
)

export function Stat({ label, value, strong = false }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${strong ? 'text-brand' : ''}`}>{value}</p>
    </div>
  )
}

export function Field({ label, children, className = '' }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>
}
