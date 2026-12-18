(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CompareEngine = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /**
   * Normalize line endings and split text into an array of lines.
   * Strips a single trailing newline produced by copy/paste from editors or spreadsheets
   * while preserving intentional blank lines within the data.
   *
   * @param {string} text
   * @returns {string[]}
   */
  function parseLines(text) {
    if (text == null || text === '') {
      return [];
    }

    var normalized = String(text).replace(/\r\n?/g, '\n');
    if (normalized.endsWith('\n')) {
      normalized = normalized.slice(0, -1);
    }

    if (normalized === '') {
      return [];
    }

    return normalized.split('\n');
  }

  /**
   * Normalize a line for comparison when ignoring whitespace/invisible character differences.
   * Keeps original display text intact by only normalizing the comparison key.
   *
   * @param {string} text
   * @param {boolean} ignoreWhitespace
   * @returns {string}
   */
  function normalizeForCompare(text, ignoreWhitespace) {
    var str = text == null ? '' : String(text);
    if (!ignoreWhitespace) {
      return str;
    }

    if (typeof str.normalize === 'function') {
      str = str.normalize('NFC');
    }

    str = str.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '');
    return str.replace(/[\s\u00A0\u3000]+/g, ' ').trim();
  }

  /**
   * Compare base and compare lines strictly by row index (no row movement).
   *
   * @param {string[]} baseLines
   * @param {string[]} compareLines
   * @param {{ ignoreWhitespace?: boolean }} [options]
   * @returns {Array<object>}
   */
  function compareFixedRows(baseLines, compareLines, options) {
    var ignoreWhitespace = Boolean(options && options.ignoreWhitespace);
    var maxLen = Math.max(baseLines.length, compareLines.length);
    var rows = [];

    for (var i = 0; i < maxLen; i += 1) {
      var hasBase = i < baseLines.length;
      var hasCompare = i < compareLines.length;
      var baseVal = hasBase ? baseLines[i] : null;
      var compareVal = hasCompare ? compareLines[i] : null;
      var baseKey = hasBase ? normalizeForCompare(baseVal, ignoreWhitespace) : null;
      var compareKey = hasCompare ? normalizeForCompare(compareVal, ignoreWhitespace) : null;
      var isCompareEmpty = !hasCompare || compareKey === '';
      var matched = hasBase && hasCompare && compareKey !== '' && baseKey === compareKey;

      var category;
      if (matched) {
        category = 'matched';
      } else if (!hasBase && hasCompare) {
        category = 'compare-only';
      } else if (hasBase && isCompareEmpty) {
        category = 'base-only';
      } else {
        category = 'mismatch';
      }

      rows.push({
        rowNumber: i + 1,
        baseIndex: hasBase ? i + 1 : null,
        compareIndex: hasCompare ? i + 1 : null,
        baseText: baseVal !== null ? baseVal : '',
        compareText: compareVal !== null ? compareVal : '',
        matched: matched,
        moved: false,
        category: category,
        isCompareEmpty: isCompareEmpty,
      });
    }

    return rows;
  }

  /**
   * Compare base and compare lines allowing compare rows to move to match base rows.
   * Result ordering:
   * - When groupByStatus is true (default):
   *   1. Matched rows (ordered by base row)
   *   2. Base-only rows (ordered by base row)
   *   3. Compare-only rows (ordered by compare row)
   * - When groupByStatus is false:
   *   1. All base rows in original base order (matched or base-only)
   *   2. Compare-only rows (ordered by compare row)
   *
   * @param {string[]} baseLines
   * @param {string[]} compareLines
   * @param {{ groupByStatus?: boolean, ignoreWhitespace?: boolean }} [options]
   * @returns {Array<object>}
   */
  function compareFlexibleRows(baseLines, compareLines, options) {
    var groupByStatus = !options || options.groupByStatus !== false;
    var ignoreWhitespace = Boolean(options && options.ignoreWhitespace);
    var baseKeys = baseLines.map(function (line) {
      return normalizeForCompare(line, ignoreWhitespace);
    });
    var compareKeys = compareLines.map(function (line) {
      return normalizeForCompare(line, ignoreWhitespace);
    });
    var baseMatched = new Array(baseLines.length).fill(false);
    var compareMatched = new Array(compareLines.length).fill(false);
    var matchedRows = [];

    // Pass 1: Match identical values already on the same row first so duplicates do not shift unnecessarily.
    var minLen = Math.min(baseLines.length, compareLines.length);
    for (var i = 0; i < minLen; i += 1) {
      if (baseKeys[i] !== '' && baseKeys[i] === compareKeys[i]) {
        baseMatched[i] = true;
        compareMatched[i] = true;
        matchedRows.push({
          rowNumber: 0,
          baseIndex: i + 1,
          compareIndex: i + 1,
          baseText: baseLines[i],
          compareText: compareLines[i],
          matched: true,
          moved: false,
          category: 'matched',
          isCompareEmpty: false,
        });
      }
    }

    // Pass 2: Build FIFO queues of remaining non-empty compare lines and match remaining base lines 1-to-1.
    var compareQueues = new Map();
    for (var j = 0; j < compareLines.length; j += 1) {
      if (compareMatched[j] || compareKeys[j] === '') {
        continue;
      }
      var val = compareKeys[j];
      var queue = compareQueues.get(val);
      if (!queue) {
        queue = [];
        compareQueues.set(val, queue);
      }
      queue.push(j);
    }

    for (var k = 0; k < baseLines.length; k += 1) {
      if (baseMatched[k] || baseKeys[k] === '') {
        continue;
      }
      var targetQueue = compareQueues.get(baseKeys[k]);
      if (targetQueue && targetQueue.length > 0) {
        var matchedCompareIdx = targetQueue.shift();
        baseMatched[k] = true;
        compareMatched[matchedCompareIdx] = true;
        matchedRows.push({
          rowNumber: 0,
          baseIndex: k + 1,
          compareIndex: matchedCompareIdx + 1,
          baseText: baseLines[k],
          compareText: compareLines[matchedCompareIdx],
          matched: true,
          moved: true,
          category: 'matched',
          isCompareEmpty: false,
        });
      }
    }

    matchedRows.sort(function (a, b) {
      return a.baseIndex - b.baseIndex;
    });

    // Pass 3: Collect unmatched base-only rows in original base order.
    var baseOnlyRows = [];
    for (var bIdx = 0; bIdx < baseLines.length; bIdx += 1) {
      if (!baseMatched[bIdx]) {
        baseOnlyRows.push({
          rowNumber: 0,
          baseIndex: bIdx + 1,
          compareIndex: null,
          baseText: baseLines[bIdx],
          compareText: '',
          matched: false,
          moved: false,
          category: 'base-only',
          isCompareEmpty: true,
        });
      }
    }

    // Pass 4: Collect unmatched compare-only rows in original compare order.
    var compareOnlyRows = [];
    for (var cIdx = 0; cIdx < compareLines.length; cIdx += 1) {
      if (!compareMatched[cIdx]) {
        compareOnlyRows.push({
          rowNumber: 0,
          baseIndex: null,
          compareIndex: cIdx + 1,
          baseText: '',
          compareText: compareLines[cIdx],
          matched: false,
          moved: false,
          category: 'compare-only',
          isCompareEmpty: compareKeys[cIdx] === '',
        });
      }
    }

    var combined;
    if (groupByStatus) {
      combined = matchedRows.concat(baseOnlyRows, compareOnlyRows);
    } else {
      var baseOrderedRows = matchedRows.concat(baseOnlyRows).sort(function (a, b) {
        return a.baseIndex - b.baseIndex;
      });
      combined = baseOrderedRows.concat(compareOnlyRows);
    }

    for (var r = 0; r < combined.length; r += 1) {
      combined[r].rowNumber = r + 1;
    }

    return combined;
  }

  /**
   * Compare raw base and compare text inputs and return rows with summary statistics.
   *
   * @param {string} baseText
   * @param {string} compareText
   * @param {{ allowRowMove?: boolean, groupByStatus?: boolean, ignoreWhitespace?: boolean }} [options]
   * @returns {{ allowRowMove: boolean, groupByStatus: boolean, ignoreWhitespace: boolean, rows: Array<object>, summary: object }}
   */
  function compareTexts(baseText, compareText, options) {
    var allowRowMove = Boolean(options && options.allowRowMove);
    var groupByStatus = !options || options.groupByStatus !== false;
    var ignoreWhitespace = Boolean(options && options.ignoreWhitespace);
    var baseLines = parseLines(baseText);
    var compareLines = parseLines(compareText);
    var rows = allowRowMove
      ? compareFlexibleRows(baseLines, compareLines, {
          groupByStatus: groupByStatus,
          ignoreWhitespace: ignoreWhitespace,
        })
      : compareFixedRows(baseLines, compareLines, {
          ignoreWhitespace: ignoreWhitespace,
        });

    var matchedCount = 0;
    var mismatchedCount = 0;
    var movedCount = 0;
    var baseOnlyCount = 0;
    var compareOnlyCount = 0;

    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      if (row.matched) {
        matchedCount += 1;
        if (row.moved) {
          movedCount += 1;
        }
      } else {
        mismatchedCount += 1;
        if (row.category === 'base-only') {
          baseOnlyCount += 1;
        } else if (row.category === 'compare-only') {
          compareOnlyCount += 1;
        }
      }
    }

    return {
      allowRowMove: allowRowMove,
      groupByStatus: allowRowMove ? groupByStatus : false,
      ignoreWhitespace: ignoreWhitespace,
      rows: rows,
      summary: {
        totalRows: rows.length,
        baseLineCount: baseLines.length,
        compareLineCount: compareLines.length,
        matchedCount: matchedCount,
        mismatchedCount: mismatchedCount,
        movedCount: movedCount,
        baseOnlyCount: baseOnlyCount,
        compareOnlyCount: compareOnlyCount,
      },
    };
  }

  /**
   * Return the display label for a comparison result row.
   *
   * @param {object} row
   * @param {boolean} allowRowMove
   * @returns {string}
   */
  function getStatusLabel(row, allowRowMove) {
    if (row.matched && row.moved) {
      return '일치 (행 이동)';
    }
    if (row.matched) {
      return '일치';
    }
    if (allowRowMove) {
      if (row.category === 'base-only') {
        return '기준에만 있음';
      }
      if (row.category === 'compare-only') {
        return '비교에만 있음';
      }
      return '불일치';
    }

    if (row.category === 'base-only') {
      return '비교 비어있음';
    }
    if (row.category === 'compare-only') {
      return '기준 없음';
    }
    return '불일치';
  }

  /**
   * Escape a cell value for TSV export when it contains tabs, quotes, or line breaks.
   *
   * @param {string} value
   * @returns {string}
   */
  function escapeTsvCell(value) {
    var str = value == null ? '' : String(value);
    if (/[\t\r\n"]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  /**
   * Format comparison result rows into a tab-separated string suitable for spreadsheet/editor paste.
   *
   * @param {Array<object>} rows
   * @param {boolean} allowRowMove
   * @returns {string}
   */
  function formatRowsAsTsv(rows, allowRowMove) {
    if (!rows || rows.length === 0) {
      return '';
    }

    var lines = [
      ['결과 행', '기준 행', '기준 텍스트 데이터', '비교 행', '비교 텍스트 데이터', '상태'].join('\t'),
    ];

    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      var compareRowLabel = '';
      if (row.compareIndex !== null) {
        compareRowLabel = row.moved ? row.compareIndex + ' (이동)' : String(row.compareIndex);
      }

      var cells = [
        String(row.rowNumber),
        row.baseIndex !== null ? String(row.baseIndex) : '',
        row.baseIndex !== null ? row.baseText : '',
        compareRowLabel,
        row.compareIndex !== null ? row.compareText : '',
        getStatusLabel(row, allowRowMove),
      ];

      lines.push(cells.map(escapeTsvCell).join('\t'));
    }

    return lines.join('\n');
  }

  /**
   * Extract only the base data values for mismatched rows (one per line, unquoted).
   *
   * @param {Array<object>} rows
   * @returns {string}
   */
  function formatMismatchedBaseText(rows) {
    if (!rows || rows.length === 0) {
      return '';
    }

    var values = [];
    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      if (!row.matched && row.baseIndex !== null && row.baseText && row.baseText.trim() !== '') {
        values.push(row.baseText);
      }
    }

    return values.join('\n');
  }

  return {
    parseLines: parseLines,
    normalizeForCompare: normalizeForCompare,
    compareFixedRows: compareFixedRows,
    compareFlexibleRows: compareFlexibleRows,
    compareTexts: compareTexts,
    getStatusLabel: getStatusLabel,
    formatRowsAsTsv: formatRowsAsTsv,
    formatMismatchedBaseText: formatMismatchedBaseText,
  };
});
