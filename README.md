# Daily ToDo

간단한 카테고리 기반 할 일 관리(Todo List) 웹 애플리케이션입니다. 순수 HTML/CSS/JavaScript로 작성되었으며 별도의 빌드 과정이나 프레임워크 없이 바로 실행할 수 있습니다.

## 주요 기능

- Supabase Auth를 이용한 로그인 / 회원가입 (로그인해야 할 일 목록 화면 이용 가능)
- 할 일 추가 / 수정 / 삭제
- 완료 여부 체크 및 진행률(%) 표시
- 사용자별 커스텀 카테고리 생성 / 삭제 (이름 + 색상 지정), 카테고리별 분류 및 필터링
- 완료된 항목 숨기기 토글
- Supabase 데이터베이스(`user_tbl`, `category_tbl`, `todo_tbl`)를 이용한 데이터 저장, 사용자별 데이터 분리 (새로고침해도, 다른 기기에서도 목록 유지)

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

회원가입/로그인은 Supabase Auth(`auth.signUp`, `auth.signInWithPassword`)를 사용합니다. 이메일/비밀번호로 가입하면 Supabase가 `auth.users`에 계정을 생성하고, 트리거(`handle_new_user`)가 `public.user_tbl`에 프로필 행을 자동으로 만듭니다. 로그인에 성공해야 할 일 목록 화면으로 전환됩니다.

> Supabase 프로젝트의 이메일 확인(Confirm email) 설정이 켜져 있다면, 회원가입 후 이메일 인증을 완료해야 로그인할 수 있습니다. 즉시 로그인 테스트가 필요하다면 Supabase 대시보드의 Authentication > Providers > Email에서 해당 옵션을 꺼주세요.

## 카테고리 (커스텀)

카테고리는 하드코딩되어 있지 않고 사용자별로 `category_tbl`에 저장됩니다. 회원가입 시 트리거(`handle_new_user`)가 기본 카테고리 4종(개인/공부/업무/취미)을 자동 생성하며, 앱의 "카테고리 관리" 영역에서 이름과 색상을 지정해 카테고리를 추가하거나 삭제할 수 있습니다.

- 할 일은 카테고리의 `key` 값(text)을 저장합니다. 카테고리를 삭제해도 기존 할 일은 유지되며, 대응되는 카테고리가 없으면 회색 배지로 표시됩니다.
- 카테고리가 하나도 없으면 할 일을 추가할 수 없으며, 먼저 카테고리를 추가하도록 안내합니다.

## 데이터베이스 (Supabase)

| 테이블 | 컬럼 | 설명 |
| --- | --- | --- |
| `user_tbl` | `id` (uuid, PK, `auth.users.id` 참조) | 사용자 프로필 |
| | `email` (text) | 가입 이메일 |
| | `created_at` (timestamptz) | 생성 시각 |
| `category_tbl` | `id` (bigint, identity, PK) | 카테고리 ID |
| | `user_id` (uuid, `user_tbl.id` 참조, 기본값 `auth.uid()`) | 소유자 (1:N 관계) |
| | `key` (text) | 할 일과 매칭되는 식별자 (`user_id`와 함께 unique) |
| | `label` (text) | 표시 이름 |
| | `color` (text) | 배지 색상 (hex) |
| | `created_at` (timestamptz) | 생성 시각 |
| `todo_tbl` | `id` (bigint, identity, PK) | 할 일 ID |
| | `user_id` (uuid, `user_tbl.id` 참조, 기본값 `auth.uid()`) | 작성자 (1:N 관계) |
| | `text` (text) | 할 일 내용 |
| | `category` (text) | 카테고리 `key` 값 |
| | `completed` (boolean) | 완료 여부 |
| | `created_at` (timestamptz) | 생성 시각 |

세 테이블 모두 RLS(Row Level Security)가 활성화되어 있으며, `category_tbl`/`todo_tbl`은 `auth.uid() = user_id` 조건으로 본인 소유 데이터만 조회/추가/수정/삭제할 수 있습니다. `config.js`의 키는 RLS 하에서 클라이언트에 노출되도록 설계된 공개(anon/publishable) 키입니다.

## 기술 스택

- HTML5
- CSS3
- Vanilla JavaScript (프레임워크 미사용)
- Supabase (Postgres + `@supabase/supabase-js`)
