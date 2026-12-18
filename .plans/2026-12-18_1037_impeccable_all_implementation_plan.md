# Impeccable 25대 전수 검증 리포트 및 리팩토링 구현 계획

- **검증 대상**: `index.html`, `styles.css`, `app.js`, `compare.js`
- **검증 일시**: 2026-12-18 10:37 (KST)
- **정적 스캔 결과 (`impeccable detect .` / `doctor`)**:
  - `detect`: 2건 안티패턴 탐지 (`[low-contrast]` 3.2:1 `#8c9099` on `#ffffff`, `[cramped-padding]` `.table-wrapper` 내부 여백 부재)
  - `doctor`: No drift found
  - `context`: `PRODUCT.md` / `DESIGN.md` 미작성 상태 (기존 UI 구현이 디자인 권위 역할 수행)

---

## 1. 25대 전수 검증 스코어카드 (6대 핵심 도메인)

| # | 도메인 | 항목 (Command) | 판정 | 주요 발견 사항 |
| :-: | :--- | :--- | :-: | :--- |
| 1 | 1. 시스템 & 컨텍스트 | `detect` | ❌ FAIL | `[low-contrast]` (3.2:1, `opacity: 0.48` 비활성 라벨 등) 및 `[cramped-padding]` (`.table-wrapper` 보더 밀착) 2건 검출; `:root` 외부 하드코딩 색상 다수 존재 |
| 2 | 1. 시스템 & 컨텍스트 | `doctor` | ✅ PASS | 아티팩트 드리프트 없음 (`No drift found`) |
| 3 | 1. 시스템 & 컨텍스트 | `init` | ⚠️ WARN | `PRODUCT.md` 부재로 대상 사용자·운영(Operate) 모드 원칙이 문서화되지 않음 |
| 4 | 1. 시스템 & 컨텍스트 | `document` | ⚠️ WARN | `DESIGN.md` 부재로 파스텔 비교 색상 체계·컴포넌트 규격이 CSS에만 암묵적으로 존재 |
| 5 | 1. 시스템 & 컨텍스트 | `extract` | ⚠️ WARN | 색상/타이포/간격/그림자 토큰 일부 미추출 (`#fcfdff`, `#fafcff`, `#1d4ed8`, `#1e40af`, `rgba(...)` 인라인 하드코딩) |
| 6 | 2. 사용성 & 접근성 | `critique` | ⚠️ WARN | 닐슨 휴리스틱 약 31/40: 복사 실패 시 무응답, `전체 초기화`/`지우기` 실행 취소(Undo) 부재, 긴 테이블 스크롤 시 `thead` 고정 미적용 |
| 7 | 2. 사용성 & 접근성 | `audit` | ❌ FAIL | WCAG AA 대비 미달(3.2:1), 모바일/터치 타깃 44px 미달(`.btn-sm`, `.filter-btn`, 체크박스), `<th scope="col">` 및 복사 결과 `aria-live` 알림 누락, `prefers-reduced-motion` 미지원 |
| 8 | 2. 사용성 & 접근성 | `clarify` | ⚠️ WARN | `Copy` 버튼 복사 대상 건수/상태의 스크린리더 안내 보강 필요, 필터 빈 상태에서 즉시 `전체 보기` 복귀 동선 부재 |
| 9 | 3. 시각 & 타이포그래피 | `typeset` | ⚠️ WARN | Windows/macOS 한글 가독성 폰트 스택 보강 필요(`Pretendard`, `Apple SD Gothic Neo`, `Malgun Gothic` 우선 배치); `.moved-badge` 폰트 크기 `0.7rem`(11.2px)로 최소 가독선(12px) 미달 |
| 10 | 3. 시각 & 타이포그래피 | `colorize` | ✅ PASS | 파스텔 초록(`#e6f4ea`/`#1b4332`, 10.2:1)·빨강(`#fce8e6`/`#7a1c1c`, 8.1:1) 역할 분리 우수; 파란 강조·비활성 색상은 토큰화 권장 |
| 11 | 3. 시각 & 타이포그래피 | `layout` | ⚠️ WARN | 4/8pt 그리드 이탈 수치 혼재(`5/7/9/11/13/14px`), `.table-wrapper` 보더 밀착, 입력창 `min-height: 210px`로 노트북 화면에서 결과 테이블 초기 노출 지연 |
| 12 | 3. 시각 & 타이포그래피 | `bolder` | ⚠️ WARN | `샘플 데이터`, `전체 초기화`, `Copy` 버튼이 모두 동일한 `.btn-secondary`로 시각 위계 약함 (`Copy` 활성 시 강조 필요) |
| 13 | 3. 시각 & 타이포그래피 | `quieter` | ✅ PASS | 차분한 Operate 모드 톤 유지; 상단 `.control-bar` 내 체크박스와 우측 액션 간 시각적 구분감만 미세 보강 권장 |
| 14 | 4. 디테일 & 인터랙션 | `polish` | ⚠️ WARN | 곡률 체계(`6/8/12px`) 및 중첩 코너 비율 정비 필요, 버튼 `:active` 피드백 부재, `tab-size: 4` 미지정으로 엑셀 붙여넣기 탭 간격 과도함 |
| 15 | 4. 디테일 & 인터랙션 | `animate` | ⚠️ WARN | 행 호버·모드 배지·복사 성공 전환 트랜지션 보강 및 `@media (prefers-reduced-motion: reduce)` 대응 필요 |
| 16 | 4. 디테일 & 인터랙션 | `delight` | ⚠️ WARN | `Copy` 버튼 인라인 SVG 아이콘(복사/체크 전환) 및 복사/초기화 되돌리기 토스트 피드백 추가 시 완성도 향상 |
| 17 | 4. 디테일 & 인터랙션 | `overdrive` | ✅ PASS | 데이터 비교 도구(Operate 모드)에 적합한 절제된 표현 유지 |
| 18 | 5. 견고성 & 상태 처리 | `harden` | ⚠️ WARN | 클립보드 복사 실패 시 오류 피드백 누락, `전체 초기화`/`지우기` 실수 복구(1단계 Undo) 부재, 초장문 문자열 오버플로 방어(`overflow-wrap: anywhere`) 보강 필요 |
| 19 | 5. 견고성 & 상태 처리 | `onboard` | ⚠️ WARN | 빈 상태가 텍스트 1줄로 단순함 — 색상 범례(초록=일치, 빨강=불일치/비어있음) 및 원클릭 `샘플 데이터로 체험` 버튼 추가 권장 |
| 20 | 5. 견고성 & 상태 처리 | `distill` | ✅ PASS | 단일 화면 핵심 기능 집중도 우수 (`@media (max-width: 768px)` 내 중복 `.option-help { padding-left: 0; }`만 정리 필요) |
| 21 | 5. 견고성 & 상태 처리 | `adapt` | ⚠️ WARN | `768px` 단일 브레이크포인트만 존재; 태블릿(`769~1024px`) 구간 컬럼 폭 조정 및 모바일 터치 타깃 44px 확보 필요 |
| 22 | 5. 견고성 & 상태 처리 | `optimize` | ⚠️ WARN | 대용량(500행 이상) 입력 시 매 키입력 동기 렌더링 부하 — `requestAnimationFrame` / 대용량 디바운스 및 테이블 행 `content-visibility: auto` 적용 권장 |
| 23 | 6. 구조 & 대안 탐색 | `shape` | ✅ PASS | `헤더 → 상단 옵션 바 → 좌/우 입력 → 요약·필터·Copy → 결과 테이블` 정보 아키텍처가 실사용 흐름에 적합 |
| 24 | 6. 구조 & 대안 탐색 | `live` | ✅ PASS | 정적 `file://` 및 GitHub Pages 무빌드 배포 구조 완벽 호환 |
| 25 | 6. 구조 & 대안 탐색 | `generate` | ✅ PASS | 순수 비교 엔진(`compare.js`)과 UI 컨트롤러(`app.js`) 분리가 명확해 향후 변형 확장에 유리 |

**종합 집계**: `✅ PASS` 9개 · `⚠️ WARN` 14개 · `❌ FAIL` 2개 (정적 검출 안티패턴 2건 포함)

---

## 2. 우선순위별 핵심 개선 과제

### 🔴 P1 (Critical — 접근성 미달 · 정적 탐지 결함 · 기능 방어)
1. **WCAG AA 명도 대비(4.5:1 이상) 확보 (`detect`, `audit`)**
   - `.checkbox-sub.is-disabled`의 `opacity: 0.48` 및 `.btn-copy:disabled`의 `opacity: 0.45`, `.placeholder-text`의 `opacity: 0.65` 제거.
   - 대신 명시적 고대비 비활성/보조 토큰(`--text-disabled: #526071` on `#ffffff` → 6.3:1, `--bg-disabled: #f1f5f9`)을 적용해 정적 `[low-contrast]` 검출 0건 달성.
2. **`.table-wrapper` 내부 여백 결함 해소 (`detect`, `layout`)**
   - `[cramped-padding]` 원인인 `.table-wrapper`의 보더 밀착 구조를 개선하여 `padding: 8px; background-color: var(--bg-surface);` 또는 보더-내부 인셋 구조 적용 + `th`/`td` 여백 `12px 14px` 확보.
3. **시맨틱·키보드·스크린리더 접근성 및 `prefers-reduced-motion` (`audit`, `harden`)**
   - 테이블 헤더에 `scope="col"` 추가, `#optionHelp`와 체크박스 `aria-describedby` 연결.
   - 복사 성공/실패 및 초기화 알림용 `aria-live="polite"` 상태 영역(`#statusAnnouncer`) 추가, 복사 실패 시 `"복사 실패"` 피드백 표시.
   - `@media (prefers-reduced-motion: reduce)`에서 모든 트랜지션 비활성화.
   - `.moved-badge` 최소 폰트 크기 `0.75rem`(12px) 이상 보장.

### 🟡 P2 (Important — 레이아웃 · 반응형 · 사용성 · 성능)
4. **디자인 토큰 체계화 & 한글 타이포그래피 보강 (`extract`, `typeset`, `colorize`)**
   - `:root`에 `--bg-input`, `--bg-empty`, `--accent-text`, `--accent-text-strong`, `--text-disabled`, `--shadow-sm`, `--space-*`, `--radius-sm/md/lg` 토큰을 정의하고 인라인 하드코딩 색상 제거.
   - 한글 폰트 스택을 `'Pretendard Variable', 'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', 'Segoe UI', sans-serif`로 개선하고, `tab-size: 4` 적용으로 엑셀 TSV 복사·붙여넣기 간격 정돈.
5. **실행 취소(Undo) 및 스티키 헤더 + 반응형 개선 (`critique`, `harden`, `adapt`, `onboard`)**
   - `전체 초기화` / `지우기` 클릭 시 직전 입력값을 메모리에 보관하고 5초간 `"되돌리기"` 배너 표시(여전히 영구 저장 없음).
   - 결과 테이블에 `max-height: 62vh; overflow: auto;` 및 `thead th { position: sticky; top: 0; z-index: 1; }` 적용.
   - 빈 상태에 색상 범례(파스텔 초록=일치, 파스텔 빨강=불일치/비어있음) 및 원클릭 `샘플 데이터 불러오기` / 필터 빈 상태 `전체 보기` 버튼 추가.
   - 태블릿(`@media (max-width: 1024px)`) 및 모바일(`@media (max-width: 768px)`)에서 버튼·체크박스 최소 터치 높이 `44px` 확보.
6. **대용량 입력 렌더링 최적화 (`optimize`)**
   - `baseInput` / `compareInput` 길이가 300줄을 초과할 경우 80ms 디바운스로 `render()` 호출(소규모 입력은 즉시 반영), 테이블 행에 `overflow-wrap: anywhere` 적용.

### 🟢 P3 (Polish — 위계 · 마이크로 인터랙션 · 문서화)
7. **시각 위계 및 마이크로 디테일 개선 (`bolder`, `polish`, `animate`, `delight`, `distill`)**
   - 활성화된 `Copy` 버튼에 인라인 SVG 복사/체크 아이콘과 미묘한 액센트 강조 스타일(`.btn-copy:not(:disabled)`) 부여, 버튼 `:active` 눌림 피드백 및 행 호버 트랜지션(`0.12s ease`) 추가.
   - 4px/8px 여백 리듬 통일 및 중복 CSS(`.option-help` 모바일 중복 규칙) 제거.
   - 필요 시 후속 작업으로 `PRODUCT.md` / `DESIGN.md` 문서 생성 가능 (`init` / `document`).

---

## 3. 파일별 구체적 코드 리팩토링 지침 (`/apply` 실행 시 적용)

### Step 1: `styles.css` 리팩토링
- `:root`에 누락 토큰(`--bg-input: #fcfdff`, `--bg-empty: #fafcff`, `--text-disabled: #526071`, `--accent-text: #1d4ed8`, `--accent-text-strong: #1e40af`, `--shadow-sm`, `--space-*`) 추가 및 모든 하드코딩 색상 치환.
- 한글 폰트 스택 보강 및 `.data-textarea`, `.cell-text`에 `tab-size: 4` 적용.
- `.checkbox-sub.is-disabled`, `.btn-copy:disabled`, `.placeholder-text`의 저대비 `opacity`를 고대비 색상 토큰으로 교체해 `[low-contrast]` 제거.
- `.table-wrapper`에 `padding: 8px; background-color: var(--bg-surface); max-height: 62vh; overflow: auto;` 적용 및 `.result-table thead th { position: sticky; top: 0; z-index: 1; }` 추가해 `[cramped-padding]` 제거 및 스크롤 시 헤더 유지.
- `.moved-badge` `font-size: 0.75rem`, `.btn-copy` 활성 시 액센트 강조 + `.is-error` 복사 실패 스타일 + `.undo-banner` 스타일 + 빈 상태 범례(`.empty-legend`) 스타일 추가.
- `@media (max-width: 1024px)`, `@media (max-width: 768px)` (터치 타깃 `min-height: 44px`), `@media (prefers-reduced-motion: reduce)` 추가 및 중복 `.option-help` 규칙 정리.

### Step 2: `index.html` 마크업 보강
- 체크박스들에 `aria-describedby="optionHelp"` 연결, 테이블 모든 `<th>`에 `scope="col"` 추가.
- `#copyResultBtn` 내부에 14px 인라인 SVG 아이콘 + `<span id="copyBtnText">Copy</span>` 배치.
- `.result-section` 상단에 숨김 실행 취소 바(`#undoBanner`, `#undoText`, `#undoBtn`) 및 스크린리더 전용 라이브 알림 영역(`<span class="sr-only" id="statusAnnouncer" aria-live="polite"></span>`) 추가.
- `#emptyState` 내부에 안내 문구, 색상 범례(초록=일치, 빨강=불일치·비어있음), 동적 보조 액션 버튼(`#emptyActionBtn`: 빈 입력 시 `샘플 데이터 불러오기`, 필터 0건 시 `전체 보기`) 구성.

### Step 3: `app.js` 인터랙션·견고성·성능 개선
- **Undo(실행 취소) 지원**: `clearBaseBtn`, `clearCompareBtn`, `clearAllBtn` 실행 전 기존 입력값이 비어있지 않으면 메모리 변수 `undoSnapshot = { base, compare, label }`에 저장하고 6초간 `#undoBanner` 노출, `되돌리기` 클릭 시 원복.
- **복사 성공/실패 및 접근성 알림**: `copyResultBtn` 클릭 시 성공하면 `Copied!` + 체크 아이콘 전환 + `#statusAnnouncer`에 `"불일치 기준 데이터 N건이 복사되었습니다."` 출력; 실패 시 `복사 실패`(`.is-error`) 피드백 표시.
- **대용량 입력 최적화**: `scheduleRender()` 도입 — 양쪽 텍스트 줄 수 합이 300줄 초과 시 80ms 디바운스, 이하에서는 즉시 `render()` 실행.
- **빈 상태 액션 연동**: `#emptyActionBtn` 클릭 시 입력이 비었으면 샘플 데이터 로드, 필터 결과가 0건이면 `setFilter('all')` 실행.

### Step 4: 검증 계획 (`/apply` 완료 후 실행)
1. `node --check compare.js`
2. `node --check app.js`
3. `node --test tests/compare.test.js` (기존 9개 테스트 전부 통과 확인)
4. `.\.agents\skills\impeccable\scripts\impeccable.cmd detect .` (기존 `[low-contrast]`, `[cramped-padding]` 2건 모두 해소 확인)
