const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseLines,
  normalizeForCompare,
  compareTexts,
  formatRowsAsTsv,
  formatMismatchedBaseText,
} = require('../compare.js');

test('parseLines: handles empty input, CRLF/CR, trailing single newline, and internal blank lines', () => {
  assert.deepEqual(parseLines(''), []);
  assert.deepEqual(parseLines('\n'), []);
  assert.deepEqual(parseLines('a\r\nb\rc\n'), ['a', 'b', 'c']);
  assert.deepEqual(parseLines('a\n\nb\n'), ['a', '', 'b']);
  assert.deepEqual(parseLines('a\n\n'), ['a', '']);
});

test('fixed mode: matches identical rows and marks different, empty, or extra rows as mismatched', () => {
  const base = '사과\n바나나\n포도\n오렌지';
  const compare = '사과\n키위\n\n오렌지\n망고';

  const result = compareTexts(base, compare, { allowRowMove: false });

  assert.equal(result.allowRowMove, false);
  assert.equal(result.rows.length, 5);

  assert.equal(result.rows[0].matched, true);
  assert.equal(result.rows[0].category, 'matched');

  assert.equal(result.rows[1].matched, false);
  assert.equal(result.rows[1].category, 'mismatch');

  assert.equal(result.rows[2].matched, false);
  assert.equal(result.rows[2].category, 'base-only');
  assert.equal(result.rows[2].isCompareEmpty, true);

  assert.equal(result.rows[3].matched, true);
  assert.equal(result.rows[3].category, 'matched');

  assert.equal(result.rows[4].matched, false);
  assert.equal(result.rows[4].category, 'compare-only');
  assert.equal(result.rows[4].baseIndex, null);
  assert.equal(result.rows[4].compareIndex, 5);
});

test('fixed mode: does not match when both lines are empty and never moves rows across indices', () => {
  const base = 'A\n\nB';
  const compare = 'B\n\nA';

  const result = compareTexts(base, compare, { allowRowMove: false });

  assert.equal(result.rows.length, 3);
  assert.equal(result.rows[0].matched, false);
  assert.equal(result.rows[1].matched, false);
  assert.equal(result.rows[2].matched, false);
  assert.equal(result.summary.matchedCount, 0);
  assert.equal(result.summary.mismatchedCount, 3);
});

test('flexible mode: moves matching compare rows to align with base and orders matched -> base-only -> compare-only', () => {
  const base = '1행\n2행\n3행\n4행\n5행';
  const compare = '5행\n추가A\n3행\n추가B\n1행';

  const result = compareTexts(base, compare, { allowRowMove: true });
  const rows = result.rows;

  assert.equal(rows.length, 7);

  // Group 1: matched rows in base order (1행, 3행, 5행)
  assert.deepEqual(
    rows.slice(0, 3).map((r) => ({
      baseIndex: r.baseIndex,
      compareIndex: r.compareIndex,
      baseText: r.baseText,
      matched: r.matched,
      moved: r.moved,
      category: r.category,
    })),
    [
      { baseIndex: 1, compareIndex: 5, baseText: '1행', matched: true, moved: true, category: 'matched' },
      { baseIndex: 3, compareIndex: 3, baseText: '3행', matched: true, moved: false, category: 'matched' },
      { baseIndex: 5, compareIndex: 1, baseText: '5행', matched: true, moved: true, category: 'matched' },
    ]
  );

  // Group 2: base-only rows in base order (2행, 4행)
  assert.deepEqual(
    rows.slice(3, 5).map((r) => ({
      baseIndex: r.baseIndex,
      compareIndex: r.compareIndex,
      baseText: r.baseText,
      matched: r.matched,
      category: r.category,
    })),
    [
      { baseIndex: 2, compareIndex: null, baseText: '2행', matched: false, category: 'base-only' },
      { baseIndex: 4, compareIndex: null, baseText: '4행', matched: false, category: 'base-only' },
    ]
  );

  // Group 3: compare-only rows in compare order (추가A, 추가B)
  assert.deepEqual(
    rows.slice(5, 7).map((r) => ({
      baseIndex: r.baseIndex,
      compareIndex: r.compareIndex,
      compareText: r.compareText,
      matched: r.matched,
      category: r.category,
    })),
    [
      { baseIndex: null, compareIndex: 2, compareText: '추가A', matched: false, category: 'compare-only' },
      { baseIndex: null, compareIndex: 4, compareText: '추가B', matched: false, category: 'compare-only' },
    ]
  );

  assert.deepEqual(result.summary, {
    totalRows: 7,
    baseLineCount: 5,
    compareLineCount: 5,
    matchedCount: 3,
    mismatchedCount: 4,
    movedCount: 2,
    baseOnlyCount: 2,
    compareOnlyCount: 2,
  });
});

test('flexible mode: prioritizes same-row match for duplicates and handles 1-to-1 matching & empty lines', () => {
  const result = compareTexts('A\nB\nA\n\nZ', 'X\nB\nA\n\nW', { allowRowMove: true });

  assert.deepEqual(
    result.rows.map((r) => ({
      rowNumber: r.rowNumber,
      baseIndex: r.baseIndex,
      compareIndex: r.compareIndex,
      baseText: r.baseText,
      compareText: r.compareText,
      matched: r.matched,
      moved: r.moved,
      category: r.category,
    })),
    [
      {
        rowNumber: 1,
        baseIndex: 2,
        compareIndex: 2,
        baseText: 'B',
        compareText: 'B',
        matched: true,
        moved: false,
        category: 'matched',
      },
      {
        rowNumber: 2,
        baseIndex: 3,
        compareIndex: 3,
        baseText: 'A',
        compareText: 'A',
        matched: true,
        moved: false,
        category: 'matched',
      },
      {
        rowNumber: 3,
        baseIndex: 1,
        compareIndex: null,
        baseText: 'A',
        compareText: '',
        matched: false,
        moved: false,
        category: 'base-only',
      },
      {
        rowNumber: 4,
        baseIndex: 4,
        compareIndex: null,
        baseText: '',
        compareText: '',
        matched: false,
        moved: false,
        category: 'base-only',
      },
      {
        rowNumber: 5,
        baseIndex: 5,
        compareIndex: null,
        baseText: 'Z',
        compareText: '',
        matched: false,
        moved: false,
        category: 'base-only',
      },
      {
        rowNumber: 6,
        baseIndex: null,
        compareIndex: 1,
        baseText: '',
        compareText: 'X',
        matched: false,
        moved: false,
        category: 'compare-only',
      },
      {
        rowNumber: 7,
        baseIndex: null,
        compareIndex: 4,
        baseText: '',
        compareText: '',
        matched: false,
        moved: false,
        category: 'compare-only',
      },
      {
        rowNumber: 8,
        baseIndex: null,
        compareIndex: 5,
        baseText: '',
        compareText: 'W',
        matched: false,
        moved: false,
        category: 'compare-only',
      },
    ]
  );
});

test('flexible mode (groupByStatus: false): preserves base row order and appends compare-only rows at the bottom', () => {
  const base = '1행\n2행\n3행\n4행\n5행';
  const compare = '5행\n추가A\n3행\n추가B\n1행';

  const result = compareTexts(base, compare, {
    allowRowMove: true,
    groupByStatus: false,
  });

  assert.equal(result.allowRowMove, true);
  assert.equal(result.groupByStatus, false);
  assert.equal(result.rows.length, 7);

  assert.deepEqual(
    result.rows.map((r) => ({
      rowNumber: r.rowNumber,
      baseIndex: r.baseIndex,
      compareIndex: r.compareIndex,
      baseText: r.baseText,
      compareText: r.compareText,
      matched: r.matched,
      moved: r.moved,
      category: r.category,
    })),
    [
      {
        rowNumber: 1,
        baseIndex: 1,
        compareIndex: 5,
        baseText: '1행',
        compareText: '1행',
        matched: true,
        moved: true,
        category: 'matched',
      },
      {
        rowNumber: 2,
        baseIndex: 2,
        compareIndex: null,
        baseText: '2행',
        compareText: '',
        matched: false,
        moved: false,
        category: 'base-only',
      },
      {
        rowNumber: 3,
        baseIndex: 3,
        compareIndex: 3,
        baseText: '3행',
        compareText: '3행',
        matched: true,
        moved: false,
        category: 'matched',
      },
      {
        rowNumber: 4,
        baseIndex: 4,
        compareIndex: null,
        baseText: '4행',
        compareText: '',
        matched: false,
        moved: false,
        category: 'base-only',
      },
      {
        rowNumber: 5,
        baseIndex: 5,
        compareIndex: 1,
        baseText: '5행',
        compareText: '5행',
        matched: true,
        moved: true,
        category: 'matched',
      },
      {
        rowNumber: 6,
        baseIndex: null,
        compareIndex: 2,
        baseText: '',
        compareText: '추가A',
        matched: false,
        moved: false,
        category: 'compare-only',
      },
      {
        rowNumber: 7,
        baseIndex: null,
        compareIndex: 4,
        baseText: '',
        compareText: '추가B',
        matched: false,
        moved: false,
        category: 'compare-only',
      },
    ]
  );

  assert.deepEqual(result.summary, {
    totalRows: 7,
    baseLineCount: 5,
    compareLineCount: 5,
    matchedCount: 3,
    mismatchedCount: 4,
    movedCount: 2,
    baseOnlyCount: 2,
    compareOnlyCount: 2,
  });
});

test('formatRowsAsTsv: formats filtered rows with proper tab escaping and moved labels', () => {
  assert.equal(formatRowsAsTsv([], false), '');

  const base = '20309\t박주희\n1행\n2행';
  const compare = '2행\n99999\t김철수';
  const result = compareTexts(base, compare, {
    allowRowMove: true,
    groupByStatus: true,
  });

  const tsv = formatRowsAsTsv(result.rows, result.allowRowMove);
  const lines = tsv.split('\n');

  assert.equal(lines.length, 5);
  assert.equal(
    lines[0],
    '결과 행\t기준 행\t기준 텍스트 데이터\t비교 행\t비교 텍스트 데이터\t상태'
  );
  assert.equal(lines[1], '1\t3\t2행\t1 (이동)\t2행\t일치 (행 이동)');
  assert.equal(lines[2], '2\t1\t"20309\t박주희"\t\t\t기준에만 있음');
  assert.equal(lines[3], '3\t2\t1행\t\t\t기준에만 있음');
  assert.equal(lines[4], '4\t\t\t2\t"99999\t김철수"\t비교에만 있음');
});

test('ignoreWhitespace: matches trailing spaces, tabs vs spaces, NBSP/zero-width chars, and Hangul NFD/NFC while preserving display text', () => {
  const nfdName = '김성은'.normalize('NFD');
  const base = [
    '20405\t김성은',
    '20406\t이민서',
    '20407\t박하윤',
    '20408\t최서준',
  ].join('\n');
  const compare = [
    '20408\t최서준\u200B',
    '20407\u00A0박하윤',
    '20406   이민서',
    '20405\t' + nfdName + ' ',
  ].join('\n');

  const flexibleResult = compareTexts(base, compare, {
    allowRowMove: true,
    groupByStatus: true,
    ignoreWhitespace: true,
  });

  assert.equal(flexibleResult.ignoreWhitespace, true);
  assert.equal(flexibleResult.summary.matchedCount, 4);
  assert.equal(flexibleResult.summary.mismatchedCount, 0);
  assert.equal(flexibleResult.rows[0].baseText, '20405\t김성은');
  assert.equal(flexibleResult.rows[0].compareText, '20405\t' + nfdName + ' ');
  assert.equal(flexibleResult.rows[0].compareIndex, 4);
  assert.equal(flexibleResult.rows[0].moved, true);

  const strictResult = compareTexts(base, compare, {
    allowRowMove: true,
    groupByStatus: true,
    ignoreWhitespace: false,
  });
  assert.equal(strictResult.summary.matchedCount, 0);
  assert.equal(strictResult.summary.mismatchedCount, 8);

  const fixedWhitespaceOnly = compareTexts('20405 김성은', '  \t ', {
    allowRowMove: false,
    ignoreWhitespace: true,
  });
  assert.equal(fixedWhitespaceOnly.rows[0].matched, false);
  assert.equal(fixedWhitespaceOnly.rows[0].isCompareEmpty, true);
  assert.equal(fixedWhitespaceOnly.rows[0].category, 'base-only');
  assert.equal(normalizeForCompare(' 20405\u00A0김성은\u200B ', true), '20405 김성은');
  assert.equal(normalizeForCompare(' 20405 김성은 ', false), ' 20405 김성은 ');
});

test('formatMismatchedBaseText: copies only mismatched non-empty base values one per line without quotes or headers', () => {
  assert.equal(formatMismatchedBaseText([]), '');

  const allMatched = compareTexts('A\nB', 'A\nB', { allowRowMove: false });
  assert.equal(formatMismatchedBaseText(allMatched.rows), '');

  const base = [
    '20101\t홍길동',
    '20309\t박주희',
    '   ',
    '20416\t박서연',
    '20422\t이나영',
    '20603\t김규나',
  ].join('\n');
  const compare = ['20101\t홍길동', '99999\t비교에만있음'].join('\n');

  const result = compareTexts(base, compare, {
    allowRowMove: true,
    groupByStatus: true,
    ignoreWhitespace: true,
  });

  assert.equal(
    formatMismatchedBaseText(result.rows),
    ['20309\t박주희', '20416\t박서연', '20422\t이나영', '20603\t김규나'].join('\n')
  );
});
