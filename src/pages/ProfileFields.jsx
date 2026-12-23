import { Field } from '../ui.jsx'
import { DEPARTMENTS, OTHER } from './profileForm.js'

export default function ProfileFields({ form, setForm }) {
  const bind = (name) => ({
    name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), className: 'input', required: true,
  })
  return (
    <>
      <Field label="닉네임"><input {...bind('nickname')} autoComplete="nickname" maxLength={20} /></Field>
      <Field label="학과">
        <select {...bind('department')}>
          <option value="">선택해 주세요</option>
          {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          <option value={OTHER}>기타 (직접 입력)</option>
        </select>
      </Field>
      {form.department === OTHER && (
        <Field label="학과명"><input {...bind('otherDepartment')} maxLength={100} placeholder="정식 학과명" /></Field>
      )}
      <Field label="학년">
        <select {...bind('grade')}>
          <option value="">선택해 주세요</option>
          {[1, 2, 3, 4].map((g) => <option key={g} value={g}>{g}학년</option>)}
        </select>
      </Field>
      <Field label="목표 점수"><input {...bind('targetScore')} type="number" min={0} max={2147483647} step={1} /></Field>
    </>
  )
}
