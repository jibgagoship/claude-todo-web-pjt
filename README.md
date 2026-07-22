# Daily ToDo

간단한 카테고리 기반 할 일 관리(Todo List) 웹 애플리케이션입니다. 순수 HTML/CSS/JavaScript로 작성되었으며 별도의 빌드 과정이나 프레임워크 없이 바로 실행할 수 있습니다.

## 주요 기능

- 할 일 추가 / 수정 / 삭제
- 완료 여부 체크 및 진행률(%) 표시
- 카테고리(개인, 공부, 업무, 취미)별 분류 및 필터링
- 완료된 항목 숨기기 토글
- `localStorage`를 이용한 데이터 저장 (새로고침해도 목록 유지)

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
| `script.js` | 할 일 추가/수정/삭제, 필터링, 로컬 저장 등 동작 로직 |

## 기술 스택

- HTML5
- CSS3
- Vanilla JavaScript (프레임워크 미사용)
