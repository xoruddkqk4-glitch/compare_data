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
  var emptyMessageEl = document.getElementById('emptyMessage');
  var emptyLegendEl = document.getElementById('emptyLegend');
  var emptyActionBtn = document.getElementById('emptyActionBtn');
  var tableWrapperEl = document.getElementById('tableWrapper');
  var resultBodyEl = document.getElementById('resultBody');

  var undoBannerEl = document.getElementById('undoBanner');
  var undoTextEl = document.getElementById('undoText');
  var undoBtn = document.getElementById('undoBtn');
  var statusAnnouncerEl = document.getElementById('statusAnnouncer');

  var clearBaseBtn = document.getElementById('clearBaseBtn');
  var clearCompareBtn = document.getElementById('clearCompareBtn');
  var clearAllBtn = document.getElementById('clearAllBtn');
  var sampleBtn = document.getElementById('sampleBtn');
  var copyResultBtn = document.getElementById('copyResultBtn');
  var copyBtnTextEl = document.getElementById('copyBtnText');
  var copyIconDefaultEl = document.getElementById('copyIconDefault');
  var copyIconCheckEl = document.getElementById('copyIconCheck');
  var filterButtons = document.querySelectorAll('.filter-btn');

  var currentFilter = 'all';
  var lastCopyText = '';
  var lastCopyCount = 0;
  var copyResetTimer = null;
  var renderDebounceTimer = null;
  var undoSnapshot = null;
  var undoTimer = null;

  function announce(message) {
    statusAnnouncerEl.textContent = '';
    if (message) {
      statusAnnouncerEl.textContent = message;
    }
  }

  function hideUndoBanner() {
    if (undoTimer !== null) {
      clearTimeout(undoTimer);
      undoTimer = null;
    }
    undoSnapshot = null;
    undoBannerEl.classList.add('is-hidden');
  }

  function saveUndoSnapshot(label) {
    if (baseInput.value === '' && compareInput.value === '') {
      return;
    }
    if (undoTimer !== null) {
      clearTimeout(undoTimer);
    }
    undoSnapshot = {
      base: baseInput.value,
      compare: compareInput.value,
    };
    undoTextEl.textContent = label;
    undoBannerEl.classList.remove('is-hidden');
    undoTimer = setTimeout(hideUndoBanner, 6000);
  }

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

  function loadSampleData() {
    hideUndoBanner();
    baseInput.value = '사과\n바나나\n포도\n오렌지\n딸기';
    compareInput.value = '사과\n딸기\n복숭아\n포도';
    render();
  }

  function render() {
    if (renderDebounceTimer !== null) {
      clearTimeout(renderDebounceTimer);
      renderDebounceTimer = null;
    }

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
    lastCopyCount = lastCopyText === '' ? 0 : lastCopyText.split('\n').length;
    copyResultBtn.disabled = lastCopyText === '';

    resultBodyEl.textContent = '';

    if (result.rows.length === 0) {
      emptyMessageEl.textContent =
        '양쪽 입력창에 텍스트를 붙여넣으면 비교 결과가 여기에 표시됩니다.';
      emptyLegendEl.classList.remove('is-hidden');
      emptyActionBtn.textContent = '샘플 데이터 불러오기';
      emptyActionBtn.setAttribute('data-action', 'sample');
      emptyStateEl.classList.remove('is-hidden');
      tableWrapperEl.classList.add('is-hidden');
      return;
    }

    if (filteredRows.length === 0) {
      emptyMessageEl.textContent =
        currentFilter === 'matched'
          ? '일치하는 행이 없습니다.'
          : '불일치하거나 비어 있는 행이 없습니다.';
      emptyLegendEl.classList.add('is-hidden');
      emptyActionBtn.textContent = '전체 결과 보기';
      emptyActionBtn.setAttribute('data-action', 'reset-filter');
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

  function isLargeInput() {
    var totalLength = baseInput.value.length + compareInput.value.length;
    if (totalLength > 8000) {
      return true;
    }
    var baseLines = baseInput.value.split('\n').length;
    var compareLines = compareInput.value.split('\n').length;
    return baseLines + compareLines > 300;
  }

  function scheduleRender() {
    hideUndoBanner();
    if (!isLargeInput()) {
      render();
      return;
    }
    if (renderDebounceTimer !== null) {
      clearTimeout(renderDebounceTimer);
    }
    renderDebounceTimer = setTimeout(render, 80);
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

  baseInput.addEventListener('input', scheduleRender);
  compareInput.addEventListener('input', scheduleRender);
  allowRowMoveCheckbox.addEventListener('change', render);
  groupByStatusCheckbox.addEventListener('change', render);
  ignoreWhitespaceCheckbox.addEventListener('change', render);

  clearBaseBtn.addEventListener('click', function () {
    if (baseInput.value !== '') {
      saveUndoSnapshot('기준 텍스트 데이터를 지웠습니다.');
    }
    baseInput.value = '';
    baseInput.focus();
    render();
  });

  clearCompareBtn.addEventListener('click', function () {
    if (compareInput.value !== '') {
      saveUndoSnapshot('비교 텍스트 데이터를 지웠습니다.');
    }
    compareInput.value = '';
    compareInput.focus();
    render();
  });

  clearAllBtn.addEventListener('click', function () {
    saveUndoSnapshot('입력 데이터를 모두 초기화했습니다.');
    baseInput.value = '';
    compareInput.value = '';
    setFilter('all');
  });

  undoBtn.addEventListener('click', function () {
    if (!undoSnapshot) {
      return;
    }
    baseInput.value = undoSnapshot.base;
    compareInput.value = undoSnapshot.compare;
    hideUndoBanner();
    announce('초기화를 되돌렸습니다.');
    render();
  });

  sampleBtn.addEventListener('click', loadSampleData);

  emptyActionBtn.addEventListener('click', function () {
    var action = emptyActionBtn.getAttribute('data-action');
    if (action === 'reset-filter') {
      setFilter('all');
      return;
    }
    loadSampleData();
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

  function resetCopyButtonState() {
    copyBtnTextEl.textContent = 'Copy';
    copyResultBtn.classList.remove('is-copied', 'is-error');
    copyIconDefaultEl.classList.remove('is-hidden');
    copyIconCheckEl.classList.add('is-hidden');
    copyResetTimer = null;
  }

  function showCopyFeedback(ok) {
    if (copyResetTimer !== null) {
      clearTimeout(copyResetTimer);
    }

    if (ok) {
      copyBtnTextEl.textContent = 'Copied!';
      copyResultBtn.classList.remove('is-error');
      copyResultBtn.classList.add('is-copied');
      copyIconDefaultEl.classList.add('is-hidden');
      copyIconCheckEl.classList.remove('is-hidden');
      announce('불일치 기준 데이터 ' + lastCopyCount + '건을 복사했습니다.');
      copyResetTimer = setTimeout(resetCopyButtonState, 1500);
      return;
    }

    copyBtnTextEl.textContent = '복사 실패';
    copyResultBtn.classList.remove('is-copied');
    copyResultBtn.classList.add('is-error');
    copyIconDefaultEl.classList.remove('is-hidden');
    copyIconCheckEl.classList.add('is-hidden');
    announce('클립보드 복사에 실패했습니다. 브라우저 권한을 확인해 주세요.');
    copyResetTimer = setTimeout(resetCopyButtonState, 2000);
  }

  copyResultBtn.addEventListener('click', function () {
    if (!lastCopyText) {
      return;
    }
    copyTextToClipboard(lastCopyText).then(function (ok) {
      showCopyFeedback(ok);
    });
  });

  render();
})();
