(function () {
  'use strict';

  var engine = window.CompareEngine;
  if (!engine) {
    return;
  }

  var baseInput = document.getElementById('baseInput');
  var compareInput = document.getElementById('compareInput');
  var allowRowMoveCheckbox = document.getElementById('allowRowMove');
  var groupByStatusCheckbox = document.getElementById('groupByStatus');
  var groupByStatusLabel = document.getElementById('groupByStatusLabel');
  var ignoreWhitespaceCheckbox = document.getElementById('ignoreWhitespace');
  var optionHelpEl = document.getElementById('optionHelp');

  var baseLineCountEl = document.getElementById('baseLineCount');
  var compareLineCountEl = document.getElementById('compareLineCount');
  var modeBadgeEl = document.getElementById('modeBadge');

  var totalCountEl = document.getElementById('totalCount');
  var matchedCountEl = document.getElementById('matchedCount');
  var mismatchedCountEl = document.getElementById('mismatchedCount');
  var movedCountWrapperEl = document.getElementById('movedCountWrapper');
  var movedCountEl = document.getElementById('movedCount');

  var emptyStateEl = document.getElementById('emptyState');
  var tableWrapperEl = document.getElementById('tableWrapper');
  var resultBodyEl = document.getElementById('resultBody');

  var clearBaseBtn = document.getElementById('clearBaseBtn');
  var clearCompareBtn = document.getElementById('clearCompareBtn');
  var clearAllBtn = document.getElementById('clearAllBtn');
  var sampleBtn = document.getElementById('sampleBtn');
  var copyResultBtn = document.getElementById('copyResultBtn');
  var filterButtons = document.querySelectorAll('.filter-btn');

  var currentFilter = 'all';
  var lastCopyText = '';
  var copyResetTimer = null;

  function createTextCell(hasRow, textValue) {
    var td = document.createElement('td');
    td.className = 'cell-text';

    if (!hasRow) {
      var missingSpan = document.createElement('span');
      missingSpan.className = 'placeholder-text';
      missingSpan.textContent = '—';
      td.appendChild(missingSpan);
      return td;
    }

    if (textValue === '') {
      var emptySpan = document.createElement('span');
      emptySpan.className = 'placeholder-text';
      emptySpan.textContent = '(비어있음)';
      td.appendChild(emptySpan);
      return td;
    }

    td.textContent = textValue;
    return td;
  }

  function createRowElement(row, allowRowMove) {
    var tr = document.createElement('tr');
    tr.className = row.matched ? 'row-match' : 'row-mismatch';

    var rowNumTd = document.createElement('td');
    rowNumTd.className = 'cell-num';
    rowNumTd.textContent = String(row.rowNumber);
    tr.appendChild(rowNumTd);

    var baseNumTd = document.createElement('td');
    baseNumTd.className = 'cell-num';
    baseNumTd.textContent = row.baseIndex !== null ? String(row.baseIndex) : '—';
    tr.appendChild(baseNumTd);

    tr.appendChild(createTextCell(row.baseIndex !== null, row.baseText));

    var compareNumTd = document.createElement('td');
    compareNumTd.className = 'cell-num';
    if (row.compareIndex !== null) {
      compareNumTd.textContent = String(row.compareIndex);
      if (row.moved) {
        var movedBadge = document.createElement('span');
        movedBadge.className = 'moved-badge';
        movedBadge.textContent = '이동';
        compareNumTd.appendChild(movedBadge);
      }
    } else {
      compareNumTd.textContent = '—';
    }
    tr.appendChild(compareNumTd);

    tr.appendChild(createTextCell(row.compareIndex !== null, row.compareText));

    var statusTd = document.createElement('td');
    var statusBadge = document.createElement('span');
    statusBadge.className = 'status-badge';
    statusBadge.textContent = engine.getStatusLabel(row, allowRowMove);
    statusTd.appendChild(statusBadge);
    tr.appendChild(statusTd);

    return tr;
  }

  function render() {
    var allowRowMove = allowRowMoveCheckbox.checked;
    var groupByStatus = groupByStatusCheckbox.checked;
    var ignoreWhitespace = ignoreWhitespaceCheckbox.checked;

    groupByStatusCheckbox.disabled = !allowRowMove;
    groupByStatusLabel.classList.toggle('is-disabled', !allowRowMove);

    var result = engine.compareTexts(baseInput.value, compareInput.value, {
      allowRowMove: allowRowMove,
      groupByStatus: groupByStatus,
      ignoreWhitespace: ignoreWhitespace,
    });
    var summary = result.summary;

    baseLineCountEl.textContent = summary.baseLineCount + '행';
    compareLineCountEl.textContent = summary.compareLineCount + '행';

    var whitespaceNote = ignoreWhitespace
      ? ' (앞뒤 공백·탭/스페이스·유니코드 차이 무시)'
      : ' (공백·특수문자 포함 엄격 비교)';

    if (!allowRowMove) {
      modeBadgeEl.textContent = '행 고정 비교';
      optionHelpEl.textContent =
        '행 고정 비교: 행 이동 없이 동일 행끼리 비교하며, 다르거나 비교 데이터가 비어 있으면 빨간색으로 표시합니다.' +
        whitespaceNote;
    } else if (groupByStatus) {
      modeBadgeEl.textContent = '유동적 비교 · 결과별 정렬';
      optionHelpEl.textContent =
        '유동적 비교(결과별 정렬): 다른 행의 동일 텍스트를 매칭한 뒤 [양쪽 동일 → 기준에만 있음 → 비교에만 있음] 순으로 정렬합니다.' +
        whitespaceNote;
    } else {
      modeBadgeEl.textContent = '유동적 비교 · 기준 행 유지';
      optionHelpEl.textContent =
        '유동적 비교(기준 행 유지): 기준 데이터 행 순서를 그대로 유지하며 일치하는 비교 행을 맞춰 표시하고, 비교에만 있는 행은 하단에 표시합니다.' +
        whitespaceNote;
    }
    modeBadgeEl.classList.toggle('is-flexible', allowRowMove);

    totalCountEl.textContent = String(summary.totalRows);
    matchedCountEl.textContent = String(summary.matchedCount);
    mismatchedCountEl.textContent = String(summary.mismatchedCount);
    movedCountEl.textContent = String(summary.movedCount);
    movedCountWrapperEl.classList.toggle('is-hidden', !allowRowMove);

    var filteredRows = result.rows.filter(function (row) {
      if (currentFilter === 'matched') {
        return row.matched;
      }
      if (currentFilter === 'mismatched') {
        return !row.matched;
      }
      return true;
    });

    lastCopyText = engine.formatMismatchedBaseText(result.rows);
    copyResultBtn.disabled = lastCopyText === '';

    resultBodyEl.textContent = '';

    if (result.rows.length === 0) {
      emptyStateEl.textContent = '양쪽 입력창에 텍스트를 붙여넣으면 비교 결과가 여기에 표시됩니다.';
      emptyStateEl.classList.remove('is-hidden');
      tableWrapperEl.classList.add('is-hidden');
      return;
    }

    if (filteredRows.length === 0) {
      emptyStateEl.textContent =
        currentFilter === 'matched'
          ? '일치하는 행이 없습니다.'
          : '불일치하거나 비어 있는 행이 없습니다.';
      emptyStateEl.classList.remove('is-hidden');
      tableWrapperEl.classList.add('is-hidden');
      return;
    }

    var fragment = document.createDocumentFragment();
    for (var i = 0; i < filteredRows.length; i += 1) {
      fragment.appendChild(createRowElement(filteredRows[i], allowRowMove));
    }

    resultBodyEl.appendChild(fragment);
    emptyStateEl.classList.add('is-hidden');
    tableWrapperEl.classList.remove('is-hidden');
  }

  function setFilter(nextFilter) {
    currentFilter = nextFilter;
    filterButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-filter') === nextFilter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    render();
  }

  baseInput.addEventListener('input', render);
  compareInput.addEventListener('input', render);
  allowRowMoveCheckbox.addEventListener('change', render);
  groupByStatusCheckbox.addEventListener('change', render);
  ignoreWhitespaceCheckbox.addEventListener('change', render);

  clearBaseBtn.addEventListener('click', function () {
    baseInput.value = '';
    baseInput.focus();
    render();
  });

  clearCompareBtn.addEventListener('click', function () {
    compareInput.value = '';
    compareInput.focus();
    render();
  });

  clearAllBtn.addEventListener('click', function () {
    baseInput.value = '';
    compareInput.value = '';
    setFilter('all');
  });

  sampleBtn.addEventListener('click', function () {
    baseInput.value = '사과\n바나나\n포도\n오렌지\n딸기';
    compareInput.value = '사과\n딸기\n복숭아\n포도';
    render();
  });

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.getAttribute('data-filter') || 'all';
      setFilter(filter);
    });
  });

  function fallbackCopy(text) {
    var tempTextarea = document.createElement('textarea');
    tempTextarea.value = text;
    tempTextarea.setAttribute('readonly', '');
    tempTextarea.style.position = 'fixed';
    tempTextarea.style.top = '-9999px';
    tempTextarea.style.left = '-9999px';
    document.body.appendChild(tempTextarea);
    tempTextarea.select();

    var copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (_err) {
      copied = false;
    }

    document.body.removeChild(tempTextarea);
    return copied;
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return fallbackCopy(text);
        }
      );
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function showCopyFeedback() {
    if (copyResetTimer !== null) {
      clearTimeout(copyResetTimer);
    }
    copyResultBtn.textContent = 'Copied!';
    copyResultBtn.classList.add('is-copied');
    copyResetTimer = setTimeout(function () {
      copyResultBtn.textContent = 'Copy';
      copyResultBtn.classList.remove('is-copied');
      copyResetTimer = null;
    }, 1500);
  }

  copyResultBtn.addEventListener('click', function () {
    if (!lastCopyText) {
      return;
    }
    copyTextToClipboard(lastCopyText).then(function (ok) {
      if (ok) {
        showCopyFeedback();
      }
    });
  });

  render();
})();
