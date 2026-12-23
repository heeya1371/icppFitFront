// 백엔드 NoticeExtractionService.DEPARTMENTS와 같은 표기를 쓴다. 대상 판정이 문자열 일치로 이뤄진다.
export const DEPARTMENTS = ['컴퓨터공학과', '경영학과', '전자공학과', '기계공학과']
export const OTHER = 'OTHER'

/** 회원가입과 내 정보에서 함께 쓰는 입력값. me가 없으면 빈 값이다. */
export function profileForm(me) {
  const listed = !me?.department || DEPARTMENTS.includes(me.department)
  return {
    nickname: me?.nickname ?? '', department: listed ? me?.department ?? '' : OTHER,
    otherDepartment: listed ? '' : me.department, grade: me?.grade ?? '', targetScore: me?.targetScore ?? '',
  }
}

export const profileBody = (form) => ({
  nickname: form.nickname.trim(),
  department: form.department === OTHER ? form.otherDepartment.trim() : form.department,
  grade: Number(form.grade),
  targetScore: Number(form.targetScore),
})
