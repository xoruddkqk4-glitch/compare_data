# 텍스트 데이터 비교 (Compare Data)

데이터를 저장하거나 서버로 전송하지 않고, 브라우저 메모리에서만 즉시 동작하는 정적 텍스트 데이터 비교 웹페이지입니다. 별도의 빌드 과정이나 로컬 서버 없이 [index.html](index.html)을 브라우저에서 바로 열어 사용할 수 있습니다.

- **배포 주소 (GitHub Pages)**: https://xoruddkqk4-glitch.github.io/compare_data/

## 주요 기능

- **좌/우 실시간 행 단위 비교**
  - 왼쪽 입력창에 **기준 텍스트 데이터**, 오른쪽 입력창에 **비교 텍스트 데이터**를 붙여넣으면 즉시 행 단위로 비교합니다.
  - `localStorage`, `sessionStorage`, `IndexedDB`, 쿠키 등을 사용하지 않으며 새로고침 시 모든 데이터가 초기화됩니다.
- **직관적인 파스텔톤 행 배경색**
  - 일치하는 행: **파스텔 초록색**(`#e6f4ea`)
  - 서로 다르거나 비교 텍스트가 비어 있는 행: **파스텔 빨간색**(`#fce8e6`)
- **상단 옵션 바 및 비교 모드 제어**
  - `[ ] 비교 데이터 행 이동 허용 (유동적 비교)`: 체크 해제 시 동일 행 번호끼리 1:1 고정 비교하며, 체크 시 다른 행에 있는 동일 텍스트를 기준 행에 맞춰 이동 매칭합니다.
  - `[✓] 결과별 정렬 (양쪽 동일 → 기준에만 있음 → 비교에만 있음)`: 유동적 비교 선택 시 **양쪽 동일 → 기준에만 있음 → 비교에만 있음** 순으로 정렬할지, 아니면 기준 데이터 행 순서를 그대로 유지할지 선택할 수 있습니다.
  - `[✓] 공백·보이지 않는 문자 차이 무시`: 앞뒤 공백, 탭/스페이스 차이, 특수 공백(`\u00A0`, `\u3000`, `\u200B`), 한글 유니코드(NFC/NFD) 형태 차이를 정규화하여 비교합니다(원본 표시 텍스트는 유지).
- **요약 통계, 필터 및 불일치 기준 데이터 복사**
  - 전체 / 일치 / 불일치·누락 / 행 이동 매칭 건수 요약과 보기 필터(`전체` / `일치만` / `불일치만`)를 제공합니다.
  - 필터 우측 **Copy** 버튼 클릭 시 불일치하는 기준 텍스트 데이터 값만 한 줄씩 클립보드로 복사합니다(`file://` 환경 폴백 지원).

## 파일 구조

```text
12-compare_data/
├── index.html            # 메인 UI 마크업
├── styles.css            # 레이아웃 및 파스텔톤 결과 행 스타일
├── compare.js            # 줄 분리, 정규화, 고정/유동적 비교 및 복사 포맷팅 로직
├── app.js                # 실시간 DOM 이벤트 처리 및 테이블 렌더링
├── tests/
│   └── compare.test.js   # Node.js 내장 테스트 러너 기반 단위 테스트
└── README.md             # 프로젝트 안내 및 누적 업데이트 이력
```

## 실행 및 테스트 방법

- **웹페이지 실행**:
  - 배포 페이지 바로 열기: https://xoruddkqk4-glitch.github.io/compare_data/
  - 로컬 실행: 프로젝트 루트의 `index.html` 파일을 브라우저에서 바로 엽니다.
- **정적 구문 검사 및 단위 테스트**:
  ```powershell
  node --check compare.js
  node --check app.js
  node --test tests/compare.test.js
  ```

---

## 변경 이력

## [2026-12-18 09:25] 업데이트 이력 (Commit ID: c2b9930)
- **수정 내용**:
  - 텍스트 데이터 비교 웹페이지(`index.html`, `styles.css`, `compare.js`, `app.js`) 및 단위 테스트(`tests/compare.test.js`) 신규 구현
  - 데이터 미저장(브라우저 메모리 전용), 좌/우 입력창, 파스텔 초록/빨강 행 배경색 표시
  - 상단 옵션 바 배치 및 비교 모드 체크박스 3종 구현: 행 이동 허용(유동적 비교), 결과별 정렬 vs 기준 행 유지, 공백·보이지 않는 문자·한글 유니코드(NFC) 차이 무시
  - 결과 요약/필터(`전체`/`일치만`/`불일치만`) 및 불일치 기준 데이터 값만 줄 단위로 복사하는 `Copy` 버튼 구현
- **검증 결과**: `node --check compare.js`, `node --check app.js` 통과 및 `node --test tests/compare.test.js` 9개 테스트 전부 통과 (pass 9, fail 0)

## [2026-12-18 09:33] 업데이트 이력 (Commit ID: 391d30c)
- **수정 내용**: `README.md` 상단 소개 및 실행 방법에 GitHub Pages 배포 주소(`https://xoruddkqk4-glitch.github.io/compare_data/`) 추가
- **검증 결과**: 마크다운 문서 반영 확인 (소스 코드 변경 없음)

## [2026-12-18 10:41] 업데이트 이력 (Commit ID: 9a64534)
- **수정 내용**:
  - Impeccable 25대 전수 검증 기반 UI/UX·접근성·성능 리팩토링 (`styles.css`, `index.html`, `app.js`) 및 계획서(`.plans/2026-12-18_1037_impeccable_all_implementation_plan.md`) 추가
  - 비활성/플레이스홀더 고대비 토큰 적용 및 `.table-wrapper` 내부 여백·스티키 헤더 추가로 정적 탐지 결함(`[low-contrast]`, `[cramped-padding]`) 해소
  - 디자인 토큰 통합, 한글 폰트 스택 및 `tab-size: 4`, 모바일 44px 터치 타깃, `prefers-reduced-motion`, `<th scope="col">`·`aria-live` 접근성 보강
  - 메모리 기반 1단계 초기화 되돌리기(Undo) 배너, `Copy` 버튼 SVG 아이콘 및 성공/실패 피드백, 빈 상태 범례/원클릭 액션, 대용량 입력(300줄 초과) 80ms 디바운스 적용
- **검증 결과**: `node --check compare.js` / `app.js` 통과, `node --test tests/compare.test.js` 9개 테스트 전부 통과 (pass 9, fail 0), `impeccable detect --json index.html styles.css app.js` 0건(`[]`) 통과

## [2026-12-18 10:50] 업데이트 이력 (Commit ID: 55c097e)
- **수정 내용**:
  - 상단 옵션 바(`.control-bar`)에서 대분류(`비교 데이터 행 이동 허용`, `공백·보이지 않는 문자 차이 무시`)를 1px 구분선으로 분리하고, 하위 소분류(`결과별 정렬`)를 들여쓰기·L자 트리 연결선·작은 체크박스로 계층 시각화 (`index.html`, `styles.css`)
  - `#modeBadge` 최소 폭(`176px`) 고정, 하단 전체 폭 안내 영역(`.control-bar-footer`) 및 `#whitespaceHelp` 분리를 통해 체크박스 전환 시 패널 크기 변동 제거 (`styles.css`, `app.js`)
- **검증 결과**: `node --check compare.js` / `app.js` 통과, `node --test tests/compare.test.js` 9개 테스트 전부 통과 (pass 9, fail 0), `impeccable detect --json index.html styles.css app.js` 0건(`[]`) 통과

## [2026-12-18 10:58] 업데이트 이력 (Commit ID: b847a2b)
- **수정 내용**:
  - 상단 옵션 패널(`.control-bar`)에 파스텔톤 옅은 녹색 팔레트(`#f0f9f4` / `#c6e6d4`)를 적용하여 흰색 입력·결과 패널과 시각적으로 명확히 구분 (`styles.css`)
  - 내부 구분선, L자 트리 연결선, 보조 안내 문구, 모드 배지 및 버튼 테두리·호버 색상을 녹색 톤에 맞춰 통일
- **검증 결과**: `node --test tests/compare.test.js` 9개 테스트 전부 통과 (pass 9, fail 0), `impeccable detect --json index.html styles.css app.js` 0건(`[]`) 통과

## [2026-12-18 11:03] 업데이트 이력 (Commit ID: 6234012)
- **수정 내용**: `index.html`의 브라우저 탭 제목(`<title>`)과 페이지 상단 제목(`<h1>`)을 `텍스트 데이터 비교`에서 `텍스트 비교`로 변경
- **검증 결과**: `impeccable detect --json index.html styles.css app.js` 0건(`[]`) 통과
