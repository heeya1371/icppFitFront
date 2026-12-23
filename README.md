# ICPP Fit 프론트엔드

비교과 프로그램을 내 시간표에 맞춰 찾아 주는 웹앱의 화면입니다.
서버는 [icppFitBackend](https://github.com/heeya1371/icppFitBackend)에 있습니다.

> 프로그램 데이터는 모두 시연용으로 만든 **가상 데이터**입니다.

기술: React(JavaScript), Vite, Tailwind CSS

## 실행 방법

1. [백엔드](https://github.com/heeya1371/icppFitBackend#실행-방법)를 먼저 `localhost:8080`에서 실행합니다.
2. Node.js 22.12 이상을 설치하고 아래 명령을 실행합니다.

```bash
npm install
npm run dev
```

3. http://localhost:5173/signup 에서 가입합니다.

`/api` 요청은 개발 서버가 `localhost:8080`으로 전달합니다(`vite.config.js`).

## 화면

| 경로 | 화면 |
|---|---|
| `/login`, `/signup` | 학생 로그인, 회원가입 |
| `/` | 학생 대시보드 (점수, 추천 프로그램) |
| `/planner` | AI 플래너 (말로 요청, 관심 태그) |
| `/programs`, `/programs/{id}` | 프로그램 탐색과 판정, 상세, 신청 예정 |
| `/timetable` | 내 시간표 (강의·아르바이트·개인일정) |
| `/score` | 내 점수, 이수 처리 |
| `/me` | 내 정보 수정 |
| `/admin/login` | 관리자 로그인 |
| `/admin` | 관리자 대시보드 (프로그램별 학생 활동) |
| `/admin/programs`, `/admin/programs/{id}` | 프로그램 검색, 상세, 삭제 |
| `/admin/notices`, `/admin/notices/{id}` | 공지 등록, 수정 |

관리자 계정을 만드는 방법은 백엔드 README에 있습니다.

## 검사와 빌드

```bash
npm run lint
npm run build
```
