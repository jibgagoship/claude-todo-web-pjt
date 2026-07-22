# Daily ToDo

간단한 카테고리 기반 할 일 관리(Todo List) 웹 애플리케이션입니다. 순수 HTML/CSS/JavaScript로 작성되었으며 별도의 빌드 과정이나 프레임워크 없이 바로 실행할 수 있습니다.

## 주요 기능

- 로그인 / 회원가입 (로그인해야 할 일 목록 화면 이용 가능, 계정 정보는 `localStorage`에 저장)
- 할 일 추가 / 수정 / 삭제
- 완료 여부 체크 및 진행률(%) 표시
- 카테고리(개인, 공부, 업무, 취미)별 분류 및 필터링
- 완료된 항목 숨기기 토글
- Supabase 데이터베이스(`todo_tbl` 테이블)를 이용한 데이터 저장 (새로고침해도, 다른 기기에서도 목록 유지)

## 실행 방법

별도 설치 과정 없이 `index.html` 파일을 브라우저로 열면 바로 사용할 수 있습니다.

```
git clone https://github.com/edu600-bit/claude-todo-web-pjt.git
cd claude-todo-web-pjt
```

이후 `index.html`을 브라우저에서 실행하세요.

## 파일 구성

| 파일 | 설명 |
| --- | --- |
| `index.html` | 앱의 기본 마크업 구조 |
| `style.css` | 레이아웃 및 스타일 |
| `script.js` | 할 일 추가/수정/삭제, 필터링, Supabase 연동 등 동작 로직 |
| `config.js` | Supabase 프로젝트 URL 및 publishable key 설정 |

## 인증 (로그인 / 회원가입)

현재 단계에서는 계정 정보(아이디/비밀번호)를 Supabase가 아닌 브라우저의 `localStorage`에 저장합니다. 데모 목적의 간단한 구현이며, 비밀번호가 평문으로 저장되므로 실제 서비스에는 적합하지 않습니다. 로그인에 성공해야 할 일 목록 화면으로 전환되며, 할 일 데이터 자체는 계속 Supabase의 `todo_tbl`을 통해 공유됩니다(사용자별로 분리되어 있지 않음).

## 데이터베이스 (Supabase)

할 일 데이터는 Supabase 프로젝트의 `todo_tbl` 테이블에 저장됩니다.

| 컬럼 | 타입 | 설명 |
| --- | --- | --- |
| `id` | bigint (identity) | 기본 키 |
| `text` | text | 할 일 내용 |
| `category` | text | 카테고리 (personal / study / work / hobby) |
| `completed` | boolean | 완료 여부 |
| `created_at` | timestamptz | 생성 시각 (기본값 now()) |

`config.js`의 키는 RLS(Row Level Security) 정책 하에서 클라이언트에 노출되도록 설계된 공개(anon/publishable) 키입니다.

## 기술 스택

- HTML5
- CSS3
- Vanilla JavaScript (프레임워크 미사용)
- Supabase (Postgres + `@supabase/supabase-js`)
