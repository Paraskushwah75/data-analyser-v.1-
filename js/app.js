(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};
  var stateApi = namespace.state;
  var ingest = namespace.ingest;
  var clean = namespace.cleanEngine;
  var analyze = namespace.analyzeEngine;
  var exporter = namespace.exporter;

  var PAGE_SIZE = 100;

  function init() {
    if (!stateApi || !ingest) {
      return;
    }

    var stageIds = stateApi.STAGE_IDS;
    var stageCount = stageIds.length;
    var stepButtons = Array.prototype.slice.call(document.querySelectorAll(".step-pill[data-stage]"));
    var panels = Array.prototype.slice.call(document.querySelectorAll(".stage-panel[data-stage]"));
    var actionButtons = Array.prototype.slice.call(document.querySelectorAll("[data-action]"));
    var stepCounter = document.getElementById("step-counter");
    var liveStatus = document.getElementById("sr-status");
    var stepperSection = document.getElementById("workflow");

    var uploadNext = document.getElementById("upload-next");
    var uploadGateHint = document.getElementById("upload-gate-hint");
    var dropzone = document.getElementById("dropzone");
    var fileInput = document.getElementById("file-input");
    var uploadStatus = document.getElementById("upload-status");
    var uploadError = document.getElementById("upload-error");
    var uploadErrorText = document.getElementById("upload-error-text");
    var datasetCard = document.getElementById("dataset-card");
    var datasetType = document.getElementById("dataset-type");
    var datasetName = document.getElementById("dataset-name");
    var datasetRows = document.getElementById("dataset-rows");
    var datasetCols = document.getElementById("dataset-cols");
    var datasetSize = document.getElementById("dataset-size");
    var datasetNotes = document.getElementById("dataset-notes");
    var browseButton = document.querySelector('[data-action="browse"]');
    var demoButton = document.querySelector('[data-action="load-demo"]');

    var extractEmpty = document.getElementById("extract-empty");
    var extractWorkspace = document.getElementById("extract-workspace");
    var extractFileName = document.getElementById("extract-file-name");
    var extractFileMeta = document.getElementById("extract-file-meta");
    var extractConfidence = document.getElementById("extract-confidence");
    var headerRowBar = document.getElementById("header-row-notice-bar");
    var headerRowNotice = document.getElementById("header-row-notice");
    var headerRowSelect = document.getElementById("header-row-select");
    var extractNotices = document.getElementById("extract-notices");
    var extractNoticeList = document.getElementById("extract-notice-list");
    var extractGateHint = document.getElementById("extract-gate-hint");
    var extractConfirm = document.getElementById("extract-confirm");
    var addRowButton = document.getElementById("add-row-button");
    var gridRegion = document.getElementById("grid-region");
    var dataGrid = document.getElementById("data-grid");
    var gridCaption = document.getElementById("grid-caption");
    var pagination = document.getElementById("grid-pagination");
    var pagePrev = document.getElementById("page-prev");
    var pageNext = document.getElementById("page-next");
    var pageStatus = document.getElementById("page-status");
    var editStatus = document.getElementById("edit-status");

    var cleanEmpty = document.getElementById("clean-empty");
    var cleanWorkspace = document.getElementById("clean-workspace");
    var cleanMode = document.getElementById("clean-mode");
    var cleanCountTrimmed = document.getElementById("clean-count-trimmed");
    var cleanCountWords = document.getElementById("clean-count-words");
    var cleanCountNormalized = document.getElementById("clean-count-normalized");
    var cleanCountFilled = document.getElementById("clean-count-filled");
    var cleanCountRows = document.getElementById("clean-count-rows");
    var cleanCountDupes = document.getElementById("clean-count-dupes");
    var cleanCountCols = document.getElementById("clean-count-cols");
    var cleanPreviewTable = document.getElementById("clean-preview-table");
    var cleanPreviewMeta = document.getElementById("clean-preview-meta");
    var cleanPreviewNote = document.getElementById("clean-preview-note");
    var columnRulesCard = document.getElementById("column-rules-card");
    var columnRulesList = document.getElementById("column-rules-list");
    var columnRulesMeta = document.getElementById("column-rules-meta");
    var cleanLogList = document.getElementById("clean-log-list");
    var cleanLogCount = document.getElementById("clean-log-count");
    var cleanLogNote = document.getElementById("clean-log-note");
    var cleanLogEmpty = document.getElementById("clean-log-empty");
    var cleanApply = document.getElementById("clean-apply");
    var cleanApplyLabel = document.getElementById("clean-apply-label");
    var cleanGateHint = document.getElementById("clean-gate-hint");
    var totalCheckForm = document.getElementById("total-check-form");
    var totalA = document.getElementById("total-a");
    var totalOp = document.getElementById("total-op");
    var totalB = document.getElementById("total-b");
    var totalExpected = document.getElementById("total-expected");
    var totalTolerance = document.getElementById("total-tolerance");
    var totalSummary = document.getElementById("total-summary");
    var totalResults = document.getElementById("total-results");
    var totalResultBody = document.getElementById("total-result-body");

    var analyzeEmpty = document.getElementById("analyze-empty");
    var analyzeEmptyLabel = document.getElementById("analyze-empty-label");
    var analyzeEmptyTitle = document.getElementById("analyze-empty-title");
    var analyzeEmptyText = document.getElementById("analyze-empty-text");
    var analyzeEmptyButton = document.getElementById("analyze-empty-button");
    var analyzeWorkspace = document.getElementById("analyze-workspace");
    var analyzeMode = document.getElementById("analyze-mode");
    var analyzeNote = document.getElementById("analyze-note");
    var analyzeStatsTable = document.getElementById("analyze-stats-table");
    var analyzeStatsMeta = document.getElementById("analyze-stats-meta");
    var analyzeFlagsSummary = document.getElementById("analyze-flags-summary");
    var chartForm = document.getElementById("chart-form");
    var chartType = document.getElementById("chart-type");
    var chartLabel = document.getElementById("chart-label");
    var chartValue = document.getElementById("chart-value");
    var chartDraw = document.getElementById("chart-draw");
    var chartStatus = document.getElementById("chart-status");
    var chartCanvasWrap = document.getElementById("chart-canvas-wrap");
    var chartCanvas = document.getElementById("chart-canvas");
    var chartFallback = document.getElementById("chart-fallback");
    var chartMeta = document.getElementById("chart-meta");
    var analyzeGateHint = document.getElementById("analyze-gate-hint");
    var analyzeNext = document.getElementById("analyze-next");

    var exportEmpty = document.getElementById("export-empty");
    var exportEmptyLabel = document.getElementById("export-empty-label");
    var exportEmptyTitle = document.getElementById("export-empty-title");
    var exportEmptyText = document.getElementById("export-empty-text");
    var exportEmptyButton = document.getElementById("export-empty-button");
    var exportWorkspace = document.getElementById("export-workspace");
    var exportMeta = document.getElementById("export-meta");
    var exportSummaryText = document.getElementById("export-summary-text");
    var exportCsvButton = document.getElementById("export-csv");
    var exportXlsxButton = document.getElementById("export-xlsx");
    var exportJsonButton = document.getElementById("export-json");
    var exportLogButton = document.getElementById("export-log");
    var exportCsvFilename = document.getElementById("export-csv-filename");
    var exportXlsxFilename = document.getElementById("export-xlsx-filename");
    var exportJsonFilename = document.getElementById("export-json-filename");
    var exportLogFilename = document.getElementById("export-log-filename");
    var exportStatus = document.getElementById("export-status");
    var exportGateHint = document.getElementById("export-gate-hint");
    var exportBack = document.getElementById("export-back");

    var confirmDialog = document.getElementById("confirm-dialog");
    var confirmTitle = document.getElementById("confirm-title");
    var confirmMessage = document.getElementById("confirm-message");
    var confirmAccept = document.getElementById("confirm-accept");
    var confirmCancel = document.getElementById("confirm-cancel");

    var panelsByStage = new Map();
    var announceTimer = 0;
    var currentPage = 0;
    var currentInfo = null;
    var isLoading = false;
    var dragDepth = 0;
    var confirmContext = null;
    var confirmSettlement = null;

    var CLEAN_PREVIEW_LIMIT = 50;
    var CLEAN_LOG_LIMIT = 100;
    var TOTAL_RESULTS_LIMIT = 100;
    var cleanApplied = false;
    var cleanPreview = null;
    var cleanActiveData = null;
    var totalCheckSignature = "";

    var chartInstance = null;
    var chartDrawnKey = "";
    var chartColumnsSignature = "";

    panels.forEach(function (panel) {
      panelsByStage.set(panel.dataset.stage, panel);
    });

    function labelFor(stageId) {
      return stateApi.STAGE_LABELS[stageId] || stageId;
    }

    function prefersReducedMotion() {
      return typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    function announce(message) {
      if (!liveStatus) {
        return;
      }

      window.clearTimeout(announceTimer);
      liveStatus.textContent = "";
      announceTimer = window.setTimeout(function () {
        liveStatus.textContent = message;
      }, 30);
    }

    function clearElement(element) {
      while (element && element.firstChild) {
        element.removeChild(element.firstChild);
      }
    }

    function renderNoticeList(listElement, container, notices) {
      if (!listElement) {
        return;
      }
      clearElement(listElement);
      var items = Array.isArray(notices) ? notices : [];
      items.forEach(function (text) {
        var item = document.createElement("li");
        item.textContent = String(text);
        listElement.appendChild(item);
      });
      if (container) {
        container.hidden = items.length === 0;
      } else {
        listElement.hidden = items.length === 0;
      }
    }

    function hasSource(state) {
      return Boolean(state && state.source && state.source.fileName) &&
        Array.isArray(state.headers) && state.headers.length > 0;
    }

    function isWorkingEdited(state) {
      if (state.headers.length !== state.raw.headers.length) {
        return true;
      }
      var col;
      for (col = 0; col < state.headers.length; col += 1) {
        if (state.headers[col] !== state.raw.headers[col]) {
          return true;
        }
      }
      if (state.rows.length !== state.raw.rows.length) {
        return true;
      }
      for (var row = 0; row < state.rows.length; row += 1) {
        for (col = 0; col < state.headers.length; col += 1) {
          var rawRow = state.raw.rows[row];
          var rawValue = rawRow && typeof rawRow[col] !== "undefined" ? rawRow[col] : "";
          if (state.rows[row][col] !== rawValue) {
            return true;
          }
        }
      }
      return false;
    }

    function updateEditedFlag(state) {
      if (editStatus) {
        editStatus.hidden = !isWorkingEdited(state);
      }
    }

    /* ---------------------------------------------------------------------
       Stepper, stage visibility, focus and scroll
       --------------------------------------------------------------------- */

    function renderStepper(state) {
      stepButtons.forEach(function (button, index) {
        var stageId = button.dataset.stage;
        var unlocked = stateApi.isUnlocked(stageId);
        var current = state.stage === stageId;
        var position = stageIds.indexOf(stageId);
        var status = current ? "Current step" : (unlocked ? "Unlocked" : "Locked");

        button.disabled = !unlocked;
        button.classList.toggle("is-current", current);
        button.classList.toggle("is-unlocked", unlocked && !current);
        button.classList.toggle("is-locked", !unlocked);

        if (current) {
          button.setAttribute("aria-current", "step");
        } else {
          button.removeAttribute("aria-current");
        }

        button.setAttribute(
          "aria-label",
          "Stage " + (position + 1) + " of " + stageCount + ": " + labelFor(stageId) + ". " + status + "."
        );
      });
    }

    function renderStage(state) {
      panels.forEach(function (panel) {
        panel.hidden = panel.dataset.stage !== state.stage;
      });

      var currentIndex = stageIds.indexOf(state.stage);
      if (stepCounter) {
        stepCounter.textContent = "Step " + (currentIndex + 1) + " of " + stageCount;
      }

      document.title = labelFor(state.stage) + " — Messy Data Studio";
    }

    function centerActivePill(stageId, reduceMotion) {
      var activeButton = stepButtons.find(function (button) {
        return button.dataset.stage === stageId;
      });

      if (!activeButton || typeof activeButton.closest !== "function") {
        return;
      }

      var list = activeButton.closest(".stepper__list");
      if (!list || list.scrollWidth <= list.clientWidth + 1) {
        return;
      }

      var listRect = list.getBoundingClientRect();
      var buttonRect = activeButton.getBoundingClientRect();
      var buttonCenter = buttonRect.left + (buttonRect.width / 2);
      var listCenter = listRect.left + (listRect.width / 2);
      var targetLeft = list.scrollLeft + (buttonCenter - listCenter);

      if (typeof list.scrollTo === "function") {
        list.scrollTo({ left: targetLeft, behavior: reduceMotion ? "auto" : "smooth" });
      } else {
        list.scrollLeft = targetLeft;
      }
    }

    function revealStage(stageId) {
      var panel = panelsByStage.get(stageId);
      if (!panel) {
        return;
      }

      var heading = panel.querySelector(".stage-panel__title");
      var reduceMotion = prefersReducedMotion();

      if (heading) {
        heading.focus({ preventScroll: true });
      }

      if (heading) {
        var headingRect = heading.getBoundingClientRect();
        var viewportHeight = window.innerHeight || document.documentElement.clientHeight;
        var headingVisible = headingRect.top >= 16 && headingRect.bottom <= (viewportHeight - 16);

        if (!headingVisible && stepperSection && typeof stepperSection.scrollIntoView === "function") {
          stepperSection.scrollIntoView({
            behavior: reduceMotion ? "auto" : "smooth",
            block: "start"
          });
        }
      }

      centerActivePill(stageId, reduceMotion);
    }

    /* ---------------------------------------------------------------------
       Upload stage
       --------------------------------------------------------------------- */

    function showUploadError(message) {
      if (!uploadError || !uploadErrorText) {
        return;
      }
      uploadErrorText.textContent = String(message || "We couldn’t load that file.");
      uploadError.hidden = false;
    }

    function hideUploadError() {
      if (!uploadError) {
        return;
      }
      uploadError.hidden = true;
      if (uploadErrorText) {
        uploadErrorText.textContent = "";
      }
    }

    function renderUpload(state) {
      var loaded = Boolean(state.source.fileName);
      var canContinue = hasSource(state);

      if (uploadNext) {
        uploadNext.disabled = isLoading || !canContinue;
      }
      if (uploadGateHint) {
        uploadGateHint.hidden = canContinue;
        uploadGateHint.textContent = canContinue ? "" : "Load a file or try the demo to continue.";
      }
      if (browseButton) {
        browseButton.disabled = isLoading;
      }
      if (demoButton) {
        demoButton.disabled = isLoading;
      }
      if (dropzone) {
        dropzone.classList.toggle("is-busy", isLoading);
        dropzone.setAttribute("aria-busy", isLoading ? "true" : "false");
      }

      if (datasetCard) {
        datasetCard.hidden = !loaded;
        if (loaded) {
          datasetType.textContent = state.source.fileType || "FILE";
          datasetName.textContent = state.source.fileName;
          datasetRows.textContent = String(state.raw.rows.length);
          datasetCols.textContent = String(state.raw.headers.length);
          datasetSize.textContent = ingest.formatBytes(state.source.size);
          renderNoticeList(datasetNotes, null, currentInfo && currentInfo.notices ? currentInfo.notices : []);
        } else {
          renderNoticeList(datasetNotes, null, []);
        }
      }

      if (!isLoading && uploadStatus) {
        uploadStatus.hidden = true;
        uploadStatus.textContent = "";
      }
    }

    function startLoading(message) {
      isLoading = true;
      hideUploadError();
      if (uploadStatus) {
        uploadStatus.textContent = message;
        uploadStatus.hidden = false;
      }
      renderUpload(stateApi.getState());
    }

    function stopLoading() {
      isLoading = false;
      if (uploadStatus) {
        uploadStatus.hidden = true;
        uploadStatus.textContent = "";
      }
    }

    function askConfirm(settings) {
      return new Promise(function (resolve) {
        if (!confirmDialog || typeof confirmDialog.showModal !== "function") {
          resolve(window.confirm(settings.title + "\n\n" + settings.message));
          return;
        }
        if (confirmDialog.open) {
          resolve(false);
          return;
        }
        confirmTitle.textContent = settings.title;
        confirmMessage.textContent = settings.message;
        confirmAccept.textContent = settings.confirmLabel || "Confirm";
        confirmAccept.className = "btn " + (settings.danger === false ? "btn--primary" : "btn--danger");
        confirmCancel.textContent = settings.cancelLabel || "Cancel";
        confirmDialog.returnValue = "";
        confirmSettlement = { resolve: resolve, settled: false };
        confirmContext = confirmSettlement;
        confirmDialog.showModal();
        if (confirmCancel) {
          confirmCancel.focus();
        }
      });
    }

    function settleConfirm(confirmed) {
      var pending = confirmSettlement;
      if (!pending || pending.settled) {
        return;
      }
      pending.settled = true;
      if (confirmContext === pending) {
        confirmContext = null;
      }
      confirmSettlement = null;
      pending.resolve(Boolean(confirmed));
    }

    function closeConfirm(confirmed) {
      var pending = confirmSettlement;
      if (!pending) {
        return;
      }
      if (confirmDialog && confirmDialog.open) {
        confirmDialog.close(confirmed ? "confirm" : "cancel");
      }
      settleConfirm(Boolean(confirmed));
    }

    if (confirmDialog) {
      confirmDialog.addEventListener("close", function () {
        settleConfirm(confirmDialog.returnValue === "confirm");
      });
      confirmDialog.addEventListener("cancel", function (event) {
        if (confirmSettlement) {
          event.preventDefault();
          closeConfirm(false);
        }
      });
    }

    if (confirmAccept) {
      confirmAccept.addEventListener("click", function () {
        closeConfirm(true);
      });
    }

    if (confirmCancel) {
      confirmCancel.addEventListener("click", function () {
        closeConfirm(false);
      });
    }

    function confirmReplace(nextLabel) {
      var state = stateApi.getState();
      if (!state.source.fileName) {
        return Promise.resolve(true);
      }
      return askConfirm({
        title: "Replace the current data?",
        message: "Loading " + nextLabel + " will discard " + state.source.fileName +
          ", your edits, and any stages unlocked after Extract & Fix. This can’t be undone.",
        confirmLabel: "Replace data",
        danger: true
      });
    }

    function friendlyMessage(error) {
      if (error && error.isFriendly === true && error.message) {
        return error.message;
      }
      return "We couldn’t read that file. It may be damaged, password-protected, or in an unsupported format.";
    }

    function showLoaded(result, prefix) {
      var state = result.state;
      var rowLabel = state.rows.length === 1 ? "row" : "rows";
      var colLabel = state.headers.length === 1 ? "column" : "columns";
      stopLoading();
      resetCleanState();
      showStage({
        reveal: true,
        announce: prefix + " — " + state.rows.length + " " + rowLabel + ", " +
          state.headers.length + " " + colLabel + ". Extract & Fix unlocked. Step 2 of " + stageCount + "."
      });
    }

    async function handleFile(file) {
      if (!file || isLoading) {
        return;
      }

      var replace = await confirmReplace("“" + String(file.name || "this file") + "”");
      if (!replace) {
        return;
      }

      startLoading("Reading " + String(file.name || "file") + "…");
      var result;
      try {
        result = await ingest.loadFile(file);
      } catch (error) {
        stopLoading();
        renderUpload(stateApi.getState());
        showUploadError(friendlyMessage(error));
        return;
      }

      currentInfo = result.info;
      currentPage = 0;
      showLoaded(result, "Loaded " + result.state.source.fileName);
    }

    async function handleDemo() {
      if (isLoading) {
        return;
      }

      var replace = await confirmReplace("the built-in demo dataset");
      if (!replace) {
        return;
      }

      startLoading("Parsing the built-in demo dataset…");
      await new Promise(function (resolve) {
        window.setTimeout(resolve, 0);
      });

      var result;
      try {
        result = ingest.loadDemo();
      } catch (error) {
        stopLoading();
        renderUpload(stateApi.getState());
        showUploadError(friendlyMessage(error));
        return;
      }

      currentInfo = result.info;
      currentPage = 0;
      showLoaded(result, "Demo loaded: " + result.state.source.fileName);
    }

    /* ---------------------------------------------------------------------
       Extract stage + editable grid
       --------------------------------------------------------------------- */

    function updateExtractGate(state) {
      var loaded = hasSource(state);
      var canConfirm = loaded && state.rows.length > 0 && !isLoading;

      if (extractConfirm) {
        extractConfirm.disabled = !canConfirm;
      }
      if (!extractGateHint) {
        return;
      }

      if (!loaded) {
        extractGateHint.textContent = "Load a file on Upload to build the table.";
        extractGateHint.hidden = false;
      } else if (state.rows.length === 0) {
        extractGateHint.textContent = "Add at least one row to continue.";
        extractGateHint.hidden = false;
      } else {
        extractGateHint.textContent = "";
        extractGateHint.hidden = true;
      }
    }

    function renderExtractSummary(state) {
      if (!extractFileName) {
        return;
      }

      extractFileName.textContent = state.source.fileName;

      var parts = [
        state.source.fileType || "FILE",
        ingest.formatBytes(state.source.size),
        state.rows.length + (state.rows.length === 1 ? " data row" : " data rows") +
          " × " + state.headers.length + (state.headers.length === 1 ? " column" : " columns"),
        "Raw snapshot: " + state.raw.rows.length + " × " + state.raw.headers.length
      ];
      if (currentInfo && currentInfo.sheetName) {
        parts.push("Sheet “" + currentInfo.sheetName + "”");
      }
      if (currentInfo && currentInfo.pages) {
        parts.push(currentInfo.pages + (currentInfo.pages === 1 ? " PDF page" : " PDF pages"));
      }
      extractFileMeta.textContent = parts.join(" · ");

      var confidence = state.raw.confidence;
      var isPdf = state.source.fileType === "PDF";
      if (isPdf && confidence.length) {
        var total = 0;
        var lowColumns = 0;
        confidence.forEach(function (value) {
          total += value;
          if (typeof value === "number" && value < 80) {
            lowColumns += 1;
          }
        });
        var average = Math.round(total / confidence.length);
        extractConfidence.hidden = false;
        extractConfidence.classList.toggle("is-flagged", lowColumns > 0);
        extractConfidence.textContent = "PDF text-layer confidence averages " + average +
          "%. Each column’s estimate appears in its header, and anything under 80% is flagged “Check”. " +
          (lowColumns > 0
            ? lowColumns + " of " + confidence.length + " " +
              (confidence.length === 1 ? "column is" : "columns are") +
              " below 80% — review the flagged header before continuing. "
            : "") +
          "Low confidence usually means sparse cells or a missing header in the source.";
      } else {
        extractConfidence.hidden = true;
        extractConfidence.classList.remove("is-flagged");
        extractConfidence.textContent = "";
      }

      renderNoticeList(extractNoticeList, extractNotices, currentInfo && currentInfo.notices ? currentInfo.notices : []);
      updateEditedFlag(state);
    }

    function columnName(state, col) {
      var header = state.headers[col];
      var trimmed = header === null || typeof header === "undefined" ? "" : String(header).trim();
      return trimmed || ("Column " + (col + 1));
    }

    function makeTypeBadge(state, col) {
      var type = state.types[col] || "text";
      var badge = document.createElement("span");
      badge.className = "grid-type";
      badge.setAttribute("data-type-badge", String(col));
      badge.setAttribute("data-type", type);
      badge.textContent = ingest.typeLabel(type);
      badge.title = "Inferred column type from the current values";
      return badge;
    }

    function renderGrid(state) {
      if (!dataGrid) {
        return;
      }

      var totalRows = state.rows.length;
      var totalPages = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
      if (currentPage > totalPages - 1) {
        currentPage = totalPages - 1;
      }
      if (currentPage < 0) {
        currentPage = 0;
      }

      var start = currentPage * PAGE_SIZE;
      var end = Math.min(totalRows, start + PAGE_SIZE);

      clearElement(dataGrid);

      if (gridCaption) {
        gridCaption.textContent = "Editable working table: " + totalRows + " rows, " +
          state.headers.length + " columns" +
          (totalPages > 1 ? ". Page " + (currentPage + 1) + " of " + totalPages + "." : ".");
        dataGrid.appendChild(gridCaption);
      }

      var thead = document.createElement("thead");
      var headRow = document.createElement("tr");

      var corner = document.createElement("th");
      corner.setAttribute("scope", "col");
      corner.className = "grid-th grid-th--index";
      var cornerHash = document.createElement("span");
      cornerHash.setAttribute("aria-hidden", "true");
      cornerHash.textContent = "#";
      var cornerSr = document.createElement("span");
      cornerSr.className = "sr-only";
      cornerSr.textContent = "Row number";
      corner.appendChild(cornerHash);
      corner.appendChild(cornerSr);
      headRow.appendChild(corner);

      state.headers.forEach(function (headerValue, col) {
        var th = document.createElement("th");
        th.setAttribute("scope", "col");
        th.className = "grid-th";

        var label = document.createElement("label");
        label.className = "sr-only";
        label.htmlFor = "grid-header-" + col;
        label.textContent = "Column " + (col + 1) + " header";

        var input = document.createElement("input");
        input.type = "text";
        input.id = "grid-header-" + col;
        input.className = "grid-header-input";
        input.value = headerValue;
        input.size = 1;
        input.placeholder = "Column " + (col + 1);
        input.setAttribute("autocomplete", "off");
        input.setAttribute("autocapitalize", "off");
        input.spellcheck = false;
        input.setAttribute("data-grid-field", "header");
        input.setAttribute("data-col", String(col));
        if (headerValue !== state.raw.headers[col]) {
          input.classList.add("is-edited");
        }

        var meta = document.createElement("div");
        meta.className = "grid-th__meta";
        meta.appendChild(makeTypeBadge(state, col));

        var confidence = state.raw.confidence[col];
        if (typeof confidence === "number" && confidence < 100) {
          var confBadge = document.createElement("span");
          confBadge.className = "grid-conf" + (confidence < 80 ? " is-low" : "");
          confBadge.textContent = confidence + "% conf" + (confidence < 80 ? " · Check" : "");
          confBadge.title = "Estimated text-layer extraction confidence for this column. Below 80% is flagged for review.";
          meta.appendChild(confBadge);
        }

        th.appendChild(label);
        th.appendChild(input);
        th.appendChild(meta);
        headRow.appendChild(th);
      });

      var removeHead = document.createElement("th");
      removeHead.setAttribute("scope", "col");
      removeHead.className = "grid-th grid-th--remove";
      var removeHeadSr = document.createElement("span");
      removeHeadSr.className = "sr-only";
      removeHeadSr.textContent = "Remove row";
      removeHead.appendChild(removeHeadSr);
      headRow.appendChild(removeHead);

      thead.appendChild(headRow);
      dataGrid.appendChild(thead);

      var tbody = document.createElement("tbody");

      if (totalRows === 0) {
        var emptyRow = document.createElement("tr");
        var emptyCell = document.createElement("td");
        emptyCell.className = "grid-empty-cell";
        emptyCell.colSpan = state.headers.length + 2;
        emptyCell.textContent = "No data rows yet. Use “Add row” above to create one.";
        emptyRow.appendChild(emptyCell);
        tbody.appendChild(emptyRow);
      } else {
        for (var rowIndex = start; rowIndex < end; rowIndex += 1) {
          var tr = document.createElement("tr");

          var rowHead = document.createElement("th");
          rowHead.setAttribute("scope", "row");
          rowHead.className = "grid-row-index";
          rowHead.textContent = String(rowIndex + 1);
          tr.appendChild(rowHead);

          for (var col = 0; col < state.headers.length; col += 1) {
            var td = document.createElement("td");
            td.className = "grid-cell";

            var cellValue = state.rows[rowIndex][col];
            var cellInput = document.createElement("input");
            cellInput.type = "text";
            cellInput.className = "grid-input";
            cellInput.value = typeof cellValue === "string" ? cellValue : String(cellValue === null || typeof cellValue === "undefined" ? "" : cellValue);
            cellInput.size = 1;
            cellInput.setAttribute("autocomplete", "off");
            cellInput.setAttribute("autocapitalize", "off");
            cellInput.spellcheck = false;
            cellInput.setAttribute("data-grid-field", "cell");
            cellInput.setAttribute("data-row", String(rowIndex));
            cellInput.setAttribute("data-col", String(col));
            cellInput.setAttribute("aria-label", "Row " + (rowIndex + 1) + ", " + columnName(state, col));

            var rawRow = state.raw.rows[rowIndex];
            var rawValue = rawRow && typeof rawRow[col] !== "undefined" ? rawRow[col] : "";
            if (cellInput.value !== rawValue) {
              cellInput.classList.add("is-edited");
            }

            td.appendChild(cellInput);
            tr.appendChild(td);
          }

          var actionsCell = document.createElement("td");
          actionsCell.className = "grid-row-actions";
          var removeButton = document.createElement("button");
          removeButton.type = "button";
          removeButton.className = "icon-btn";
          removeButton.setAttribute("data-action", "remove-row");
          removeButton.setAttribute("data-row", String(rowIndex));
          removeButton.setAttribute("aria-label", "Remove row " + (rowIndex + 1));
          removeButton.title = "Remove row " + (rowIndex + 1);
          removeButton.textContent = "×";
          actionsCell.appendChild(removeButton);
          tr.appendChild(actionsCell);

          tbody.appendChild(tr);
        }
      }

      dataGrid.appendChild(tbody);

      if (pagination && pageStatus && pagePrev && pageNext) {
        var showPager = totalRows > PAGE_SIZE;
        pagination.hidden = !showPager;
        if (showPager) {
          pageStatus.textContent = "Rows " + (start + 1) + "–" + end + " of " + totalRows +
            " · Page " + (currentPage + 1) + " of " + totalPages;
          pagePrev.disabled = currentPage === 0;
          pageNext.disabled = currentPage === totalPages - 1;
        } else {
          pageStatus.textContent = "";
          pagePrev.disabled = true;
          pageNext.disabled = true;
        }
      }

      if (gridRegion) {
        gridRegion.scrollTop = 0;
        gridRegion.scrollLeft = 0;
      }
    }

    function renderHeaderRowControl(state) {
      if (!headerRowBar || !headerRowNotice || !headerRowSelect) {
        return;
      }
      var hasTable = hasSource(state) && Array.isArray(state.tableRows) && state.tableRows.length > 0;
      headerRowBar.hidden = !hasTable;
      if (!hasTable) {
        clearElement(headerRowSelect);
        headerRowNotice.textContent = "Header row: row 1";
        return;
      }

      var selected = Number(state.headerRow) || 1;
      var availableRows = Math.min(5, state.tableRows.length);
      if (headerRowSelect.options.length !== 5) {
        clearElement(headerRowSelect);
        for (var optionRow = 1; optionRow <= 5; optionRow += 1) {
          var option = document.createElement("option");
          option.value = String(optionRow);
          headerRowSelect.appendChild(option);
        }
      }
      for (var rowNumber = 1; rowNumber <= 5; rowNumber += 1) {
        var item = headerRowSelect.options[rowNumber - 1];
        var available = rowNumber <= availableRows;
        item.disabled = !available;
        item.textContent = available ? "Row " + rowNumber : "Row " + rowNumber + " (not available)";
      }
      headerRowSelect.value = String(selected);
      headerRowSelect.disabled = availableRows <= 1;
      headerRowNotice.textContent = "Header row: row " + selected;
    }

    function renderExtract(state) {
      var hasData = hasSource(state);

      if (extractEmpty) {
        extractEmpty.hidden = hasData;
      }
      if (extractWorkspace) {
        extractWorkspace.hidden = !hasData;
      }

      updateExtractGate(state);

      if (!hasData) {
        renderHeaderRowControl(state);
        if (extractFileName) {
          extractFileName.textContent = "";
          extractFileMeta.textContent = "";
          extractConfidence.hidden = true;
          extractConfidence.textContent = "";
        }
        if (extractNoticeList) {
          renderNoticeList(extractNoticeList, extractNotices, []);
        }
        if (dataGrid) {
          clearElement(dataGrid);
          if (gridCaption) {
            gridCaption.textContent = "No table loaded";
            dataGrid.appendChild(gridCaption);
          }
        }
        if (pagination) {
          pagination.hidden = true;
        }
        updateEditedFlag(state);
        return;
      }

      renderExtractSummary(state);
      renderHeaderRowControl(state);
      renderGrid(state);
    }

    function refreshTypeBadges(state) {
      if (!dataGrid) {
        return;
      }
      var badges = dataGrid.querySelectorAll("[data-type-badge]");
      Array.prototype.forEach.call(badges, function (badge) {
        var col = Number(badge.getAttribute("data-type-badge"));
        var type = state.types[col] || "text";
        badge.textContent = ingest.typeLabel(type);
        badge.setAttribute("data-type", type);
      });
    }

    function updateCellLabels(state) {
      if (!dataGrid) {
        return;
      }
      var inputs = dataGrid.querySelectorAll('input[data-grid-field="cell"]');
      Array.prototype.forEach.call(inputs, function (input) {
        var row = Number(input.getAttribute("data-row"));
        var col = Number(input.getAttribute("data-col"));
        input.setAttribute("aria-label", "Row " + (row + 1) + ", " + columnName(state, col));
      });
    }

    function commitGridField(target) {
      if (!target || typeof target.getAttribute !== "function") {
        return;
      }
      var field = target.getAttribute("data-grid-field");
      if (field !== "header" && field !== "cell") {
        return;
      }

      var state = stateApi.getState();
      var col = Number(target.getAttribute("data-col"));
      var changed = false;

      if (field === "header") {
        var previousHeader = typeof state.headers[col] === "string" ? state.headers[col] : "";
        changed = target.value !== previousHeader;
        if (!ingest.setHeader(state, col, target.value)) {
          return;
        }
        var rawHeader = typeof state.raw.headers[col] === "string" ? state.raw.headers[col] : "";
        target.classList.toggle("is-edited", target.value !== rawHeader);
        updateCellLabels(state);
      } else {
        var row = Number(target.getAttribute("data-row"));
        var previousCell = state.rows[row] && typeof state.rows[row][col] !== "undefined" ? state.rows[row][col] : "";
        changed = target.value !== previousCell;
        if (!ingest.setCell(state, row, col, target.value)) {
          return;
        }
        var rawRow = state.raw.rows[row];
        var rawValue = rawRow && typeof rawRow[col] !== "undefined" ? rawRow[col] : "";
        target.classList.toggle("is-edited", target.value !== rawValue);
      }

      if (changed) {
        markCleanedDirty(state);
      }
      refreshTypeBadges(state);
      updateEditedFlag(state);
    }

    function handleGridChange(event) {
      commitGridField(event.target);
    }

    function handleGridKeydown(event) {
      var target = event.target;
      if (!target || typeof target.getAttribute !== "function" || !target.getAttribute("data-grid-field")) {
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        commitGridField(target);
        target.blur();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        var state = stateApi.getState();
        var col = Number(target.getAttribute("data-col"));
        var original = "";
        if (target.getAttribute("data-grid-field") === "header") {
          original = state.headers[col];
        } else {
          var row = Number(target.getAttribute("data-row"));
          original = state.rows[row] && typeof state.rows[row][col] !== "undefined" ? state.rows[row][col] : "";
        }
        target.value = typeof original === "string" ? original : "";
        target.blur();
      }
    }

    function focusGridInput(rowIndex, colIndex) {
      if (!dataGrid) {
        return;
      }
      var input = dataGrid.querySelector(
        'input[data-grid-field="cell"][data-row="' + rowIndex + '"][data-col="' + colIndex + '"]'
      );
      if (input) {
        input.focus({ preventScroll: true });
        if (typeof input.scrollIntoView === "function") {
          input.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      }
    }

    function handleGridClick(event) {
      var target = event.target;
      if (!target || typeof target.closest !== "function") {
        return;
      }
      var button = target.closest('[data-action="remove-row"]');
      if (!button || !dataGrid || !dataGrid.contains(button)) {
        return;
      }

      var state = stateApi.getState();
      var rowIndex = Number(button.getAttribute("data-row"));
      if (!state.rows[rowIndex]) {
        return;
      }

      var removedNumber = rowIndex + 1;
      if (!ingest.removeRow(state, rowIndex)) {
        return;
      }
      markCleanedDirty(state);

      var remaining = state.rows.length;
      if (remaining === 0) {
        currentPage = 0;
        renderExtract(state);
        if (addRowButton) {
          addRowButton.focus();
        }
        announce("Row " + removedNumber + " removed. No data rows remain.");
        return;
      }

      var nextRow = Math.min(rowIndex, remaining - 1);
      currentPage = Math.floor(nextRow / PAGE_SIZE);
      renderExtract(state);
      focusGridInput(nextRow, 0);
      announce("Row " + removedNumber + " removed. " + remaining + (remaining === 1 ? " row remains." : " rows remain."));
    }

    function handleAddRow() {
      var state = stateApi.getState();
      if (!hasSource(state)) {
        return;
      }
      var index = ingest.addRow(state);
      if (index < 0) {
        return;
      }
      markCleanedDirty(state);
      currentPage = Math.floor(index / PAGE_SIZE);
      renderExtract(state);
      focusGridInput(index, 0);
      announce("Row " + (index + 1) + " added.");
    }

    function changePage(direction, trigger) {
      var state = stateApi.getState();
      if (!hasSource(state)) {
        return;
      }
      var totalPages = Math.max(1, Math.ceil(state.rows.length / PAGE_SIZE));
      var next = Math.max(0, Math.min(totalPages - 1, currentPage + direction));
      if (next === currentPage) {
        return;
      }
      currentPage = next;
      renderGrid(state);

      if (trigger === pagePrev && pagePrev && pagePrev.disabled) {
        if (pageNext && !pageNext.disabled) {
          pageNext.focus();
        }
      } else if (trigger === pageNext && pageNext && pageNext.disabled) {
        if (pagePrev && !pagePrev.disabled) {
          pagePrev.focus();
        }
      } else if (trigger && !trigger.disabled) {
        trigger.focus();
      }
    }

    /* ---------------------------------------------------------------------
       Clean stage: preview, change log, total check
       --------------------------------------------------------------------- */

    function resetTotalCheckUI() {
      totalCheckSignature = "";
      cleanActiveData = null;
    }

    function resetCleanState() {
      cleanApplied = false;
      cleanPreview = null;
      resetTotalCheckUI();
      resetChartView();
      clearExportStatus();
    }

    function markCleanedDirty(state) {
      if (!state) {
        return;
      }
      var hasArtifacts = Boolean(
        (state.log && state.log.length) ||
        (state.removedRows && state.removedRows.length) ||
        (state.removedCols && state.removedCols.length) ||
        state.chart
      );
      if (!cleanApplied && !hasArtifacts) {
        return;
      }
      cleanApplied = false;
      cleanPreview = null;
      resetTotalCheckUI();
      clean.resetArtifacts(state);
      destroyChartInstance();
      clearExportStatus();
    }

    function findHeaderIndex(names, pattern) {
      for (var index = 0; index < names.length; index += 1) {
        if (pattern.test(names[index])) {
          return index;
        }
      }
      return -1;
    }

    function chooseTotalDefaults(headers) {
      var names = headers.map(function (header) {
        return String(header === null || typeof header === "undefined" ? "" : header).trim();
      });
      var width = names.length;
      var expected = findHeaderIndex(names, /(?:^|[^a-z])(?:total|expected|subtotal)(?:[^a-z]|$)/i);
      if (expected < 0) {
        expected = findHeaderIndex(names, /amount|sum/i);
      }
      if (expected < 0) {
        expected = width >= 3 ? Math.min(2, width - 1) : width - 1;
      }
      if (expected < 0) {
        expected = 0;
      }

      var a = findHeaderIndex(names, /units|qty|quantity|count|hours|items/i);
      var b = findHeaderIndex(names, /price|rate|cost/i);

      if (a < 0 || a === expected) {
        a = -1;
        for (var first = 0; first < width; first += 1) {
          if (first !== expected) {
            a = first;
            break;
          }
        }
        if (a < 0) {
          a = expected;
        }
      }

      if (b < 0 || b === expected || b === a) {
        b = -1;
        for (var second = 0; second < width; second += 1) {
          if (second !== expected && second !== a) {
            b = second;
            break;
          }
        }
        if (b < 0) {
          b = a;
        }
      }

      return { a: a, b: b, expected: expected };
    }

    function ensureTotalCheckColumns(result) {
      if (!totalA || !totalB || !totalExpected) {
        return;
      }
      var headers = result.headers || [];
      var signature = headers.map(function (header) {
        return String(header);
      }).join("\u0001") + "\u0002" + headers.length;

      if (signature === totalCheckSignature && totalA.options.length === headers.length) {
        return;
      }
      totalCheckSignature = signature;

      [totalA, totalB, totalExpected].forEach(function (select) {
        clearElement(select);
        headers.forEach(function (header, col) {
          var option = document.createElement("option");
          option.value = String(col);
          option.textContent = String(header === null || typeof header === "undefined" ? "" : header).trim() || ("Column " + (col + 1));
          select.appendChild(option);
        });
      });

      var defaults = chooseTotalDefaults(headers);
      totalA.value = String(defaults.a);
      totalB.value = String(defaults.b);
      totalExpected.value = String(defaults.expected);
      if (totalOp) {
        totalOp.value = "x";
      }
      if (totalTolerance) {
        totalTolerance.value = "0.01";
      }
    }

    function formatSignedDelta(value) {
      if (typeof value !== "number" || !isFinite(value)) {
        return "—";
      }
      var rounded = Math.round(value * 1000000) / 1000000;
      if (rounded === 0) {
        return "0";
      }
      return (rounded > 0 ? "+" : "") + String(rounded);
    }

    function formatCalculated(value) {
      if (typeof value !== "number" || !isFinite(value)) {
        return "—";
      }
      var rounded = Math.round(value * 1000000) / 1000000;
      return String(rounded === 0 ? 0 : rounded);
    }

    function readTotalConfig() {
      return {
        aCol: totalA ? Number(totalA.value) : 0,
        bCol: totalB ? Number(totalB.value) : 0,
        expectedCol: totalExpected ? Number(totalExpected.value) : 0,
        operator: totalOp ? totalOp.value : "x",
        tolerance: totalTolerance ? totalTolerance.value : "0.01"
      };
    }

    function runTotalCheck() {
      if (!totalSummary || !totalResultBody) {
        return;
      }
      clearElement(totalResultBody);
      if (!cleanActiveData || !Array.isArray(cleanActiveData.headers) || !cleanActiveData.headers.length) {
        totalSummary.classList.remove("is-error", "is-clean");
        totalSummary.textContent = "Load data and open Clean to run a total check.";
        if (totalResults) {
          totalResults.hidden = true;
        }
        return;
      }

      var evaluation = clean.evaluateTotals(cleanActiveData.headers, cleanActiveData.rows, readTotalConfig());
      totalSummary.classList.toggle("is-error", !evaluation.ok);
      totalSummary.classList.toggle("is-clean", evaluation.ok && evaluation.flagged === 0);

      if (!evaluation.ok) {
        totalSummary.textContent = evaluation.error;
        if (totalResults) {
          totalResults.hidden = true;
        }
        return;
      }

      var summaryText;
      if (!evaluation.totalRows) {
        summaryText = "There are no data rows to check.";
      } else if (evaluation.flagged === 0) {
        summaryText = "All " + evaluation.compared + " rows match within ±" + evaluation.tolerance + ".";
      } else {
        var parts = [];
        if (evaluation.mismatches > 0) {
          parts.push(evaluation.mismatches + (evaluation.mismatches === 1 ? " mismatch" : " mismatches"));
        }
        if (evaluation.invalid > 0) {
          parts.push(evaluation.invalid + (evaluation.invalid === 1 ? " invalid row" : " invalid rows"));
        }
        summaryText = evaluation.flagged + " of " + evaluation.totalRows + " " +
          (evaluation.totalRows === 1 ? "row" : "rows") + " flagged (" + parts.join(", ") +
          ") · tolerance ±" + evaluation.tolerance + ".";
      }
      if (evaluation.results.length > TOTAL_RESULTS_LIMIT) {
        summaryText += " Showing the first " + TOTAL_RESULTS_LIMIT + " results, flagged rows first.";
      }
      totalSummary.textContent = summaryText;

      if (!evaluation.results.length) {
        if (totalResults) {
          totalResults.hidden = true;
        }
        return;
      }

      var ordered = evaluation.results.slice().sort(function (left, right) {
        var flagDifference = Number(right.flagged) - Number(left.flagged);
        return flagDifference !== 0 ? flagDifference : left.row - right.row;
      });
      var shown = ordered.slice(0, TOTAL_RESULTS_LIMIT);

      shown.forEach(function (item) {
        var tr = document.createElement("tr");
        tr.setAttribute("data-total-row", String(item.row));
        if (item.flagged) {
          tr.className = "is-flagged";
        }
        var cells = [
          String(item.row + 1),
          item.aText === "" ? "(blank)" : item.aText,
          item.bText === "" ? "(blank)" : item.bText,
          formatCalculated(item.computed),
          item.expectedText === "" ? "(blank)" : item.expectedText,
          formatSignedDelta(item.difference),
          item.flagged ? "Flagged · " + item.message : "OK"
        ];
        cells.forEach(function (text) {
          var td = document.createElement("td");
          td.textContent = text;
          tr.appendChild(td);
        });
        totalResultBody.appendChild(tr);
      });

      if (totalResults) {
        totalResults.hidden = false;
      }
    }

    function setCleanGate(message, visible) {
      if (!cleanGateHint) {
        return;
      }
      cleanGateHint.textContent = message || "";
      cleanGateHint.hidden = !visible;
    }

    function renderCleanStats(report) {
      var counts = report || clean.emptyReport();
      if (cleanCountTrimmed) {
        cleanCountTrimmed.textContent = String(counts.trimmed);
      }
      if (cleanCountWords) {
        cleanCountWords.textContent = String(counts.wordsConverted);
      }
      if (cleanCountNormalized) {
        cleanCountNormalized.textContent = String(counts.normalized);
      }
      if (cleanCountFilled) {
        cleanCountFilled.textContent = String(counts.filled);
      }
      if (cleanCountRows) {
        cleanCountRows.textContent = String(counts.removedEmptyRows);
      }
      if (cleanCountDupes) {
        cleanCountDupes.textContent = String(counts.removedDupes);
      }
      if (cleanCountCols) {
        cleanCountCols.textContent = String(counts.removedEmptyCols);
      }
    }

    function renderCleanPreview(result) {
      if (!cleanPreviewTable) {
        return;
      }
      clearElement(cleanPreviewTable);

      var caption = document.createElement("caption");
      caption.className = "sr-only";
      caption.textContent = "Preview of the cleaned table";
      cleanPreviewTable.appendChild(caption);

      var thead = document.createElement("thead");
      var headRow = document.createElement("tr");
      var corner = document.createElement("th");
      corner.setAttribute("scope", "col");
      corner.className = "readonly-table__index";
      corner.textContent = "#";
      headRow.appendChild(corner);

      result.headers.forEach(function (header, col) {
        var th = document.createElement("th");
        th.setAttribute("scope", "col");
        th.textContent = String(header === null || typeof header === "undefined" ? "" : header).trim() || ("Column " + (col + 1));
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);

      var rules = Array.isArray(result.columnRules) && Array.isArray(result.sourceCols)
        ? result.sourceCols.map(function (sourceCol) {
            return result.columnRules[sourceCol] || null;
          })
        : [];
      var hasRuleBadges = result.headers.some(function (header, col) {
        return rules[col] && rules[col].classificationLabel;
      });
      if (hasRuleBadges) {
        var ruleRow = document.createElement("tr");
        ruleRow.className = "clean-preview-rules-row";
        var ruleCorner = document.createElement("td");
        ruleCorner.className = "readonly-table__index";
        ruleRow.appendChild(ruleCorner);
        result.headers.forEach(function (header, col) {
          var cell = document.createElement("td");
          var rule = rules[col];
          if (rule && rule.classificationLabel) {
            var badge = document.createElement("span");
            badge.className = "column-rule-badge column-rule-badge--" + rule.classification;
            badge.setAttribute("data-column-rule-badge", String(rule.col));
            badge.setAttribute("data-classification", rule.classification);
            badge.textContent = rule.classificationLabel;
            badge.title = rule.applies
              ? "Title-cased in this preview"
              : "Left unchanged in this preview";
            cell.appendChild(badge);
          }
          ruleRow.appendChild(cell);
        });
        thead.appendChild(ruleRow);
      }
      cleanPreviewTable.appendChild(thead);

      var tbody = document.createElement("tbody");
      if (result.headers.length === 0) {
        var noColsRow = document.createElement("tr");
        var noColsCell = document.createElement("td");
        noColsCell.colSpan = 2;
        noColsCell.className = "readonly-table__empty";
        noColsCell.textContent = "No columns remain after cleaning.";
        noColsRow.appendChild(noColsCell);
        tbody.appendChild(noColsRow);
      } else if (result.rows.length === 0) {
        var emptyRow = document.createElement("tr");
        var emptyCell = document.createElement("td");
        emptyCell.colSpan = result.headers.length + 1;
        emptyCell.className = "readonly-table__empty";
        emptyCell.textContent = "No data rows remain after these rules.";
        emptyRow.appendChild(emptyCell);
        tbody.appendChild(emptyRow);
      } else {
        var limit = Math.min(result.rows.length, CLEAN_PREVIEW_LIMIT);
        for (var row = 0; row < limit; row += 1) {
          var tr = document.createElement("tr");
          var rowHead = document.createElement("th");
          rowHead.setAttribute("scope", "row");
          rowHead.className = "readonly-table__index";
          rowHead.textContent = String(row + 1);
          tr.appendChild(rowHead);
          for (var col = 0; col < result.headers.length; col += 1) {
            var td = document.createElement("td");
            var value = result.rows[row][col];
            td.textContent = value === null || typeof value === "undefined" ? "" : String(value);
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        }
      }
      cleanPreviewTable.appendChild(tbody);

      if (cleanPreviewMeta) {
        cleanPreviewMeta.textContent = result.rows.length + (result.rows.length === 1 ? " row" : " rows") +
          " × " + result.headers.length + (result.headers.length === 1 ? " column" : " columns");
      }
      if (cleanPreviewNote) {
        var notes = [];
        if (result.rows.length > CLEAN_PREVIEW_LIMIT) {
          notes.push("Showing the first " + CLEAN_PREVIEW_LIMIT + " of " + result.rows.length + " rows.");
        }
        if (result.removedCols.length) {
          notes.push("Removed empty " + (result.removedCols.length === 1 ? "column" : "columns") + ": " +
            result.removedCols.map(function (entry) {
              return entry.column;
            }).join(", ") + ".");
        }
        cleanPreviewNote.textContent = notes.join(" ");
        cleanPreviewNote.hidden = notes.length === 0;
      }
    }

    function displayLogValue(value) {
      var text = value === null || typeof value === "undefined" ? "" : String(value);
      return text === "" ? "(blank)" : text;
    }

    function renderColumnRules(result, applied) {
      if (!columnRulesCard || !columnRulesList) {
        return;
      }
      var rules = !applied && result && Array.isArray(result.columnRules)
        ? result.columnRules.filter(function (rule) {
            return rule && rule.classification;
          })
        : [];
      clearElement(columnRulesList);
      if (!rules.length) {
        columnRulesCard.hidden = true;
        if (columnRulesMeta) {
          columnRulesMeta.textContent = "";
        }
        return;
      }

      var counts = { name: 0, code: 0, preserve: 0 };
      rules.forEach(function (rule) {
        counts[rule.classification] = (counts[rule.classification] || 0) + 1;

        var item = document.createElement("li");
        item.className = "column-rules__item";
        item.setAttribute("data-column-rule", String(rule.col));

        var name = document.createElement("span");
        name.className = "column-rules__name";
        name.textContent = rule.column;
        item.appendChild(name);

        var badge = document.createElement("span");
        badge.className = "column-rule-badge column-rule-badge--" + rule.classification;
        badge.setAttribute("data-classification", rule.classification);
        badge.textContent = rule.classificationLabel;
        item.appendChild(badge);

        var toggle = document.createElement("label");
        toggle.className = "column-rules__toggle";
        var box = document.createElement("input");
        box.type = "checkbox";
        box.id = "column-rule-toggle-" + rule.col;
        box.setAttribute("data-column-rule-toggle", "true");
        box.setAttribute("data-col", String(rule.col));
        box.checked = rule.auto === true || rule.override === true;
        box.disabled = rule.auto === true;
        if (rule.auto) {
          box.title = "Name-like columns are title-cased automatically.";
        }
        var toggleText = document.createElement("span");
        toggleText.textContent = rule.auto ? "Title-cased automatically" : "Force title case";
        toggle.appendChild(box);
        toggle.appendChild(toggleText);
        item.appendChild(toggle);

        columnRulesList.appendChild(item);
      });

      if (columnRulesMeta) {
        columnRulesMeta.textContent = counts.name + " name-like · " +
          counts.code + " code-like · " + counts.preserve + " preserve-like";
      }
      columnRulesCard.hidden = false;
    }

    function renderCleanLog(result) {
      if (!cleanLogList) {
        return;
      }
      clearElement(cleanLogList);
      var entries = Array.isArray(result.log) ? result.log : [];

      if (cleanLogCount) {
        cleanLogCount.textContent = entries.length + (entries.length === 1 ? " change" : " changes");
      }
      if (cleanLogNote) {
        if (!entries.length) {
          cleanLogNote.textContent = "Every cell change appears here as soon as a rule needs one.";
        } else {
          cleanLogNote.textContent = "Row numbers refer to the editable table before cleaning." +
            (entries.length > CLEAN_LOG_LIMIT
              ? " Showing the first " + CLEAN_LOG_LIMIT + "; the full log is kept for export."
              : "");
        }
      }

      if (!entries.length) {
        cleanLogList.hidden = true;
        if (cleanLogEmpty) {
          cleanLogEmpty.hidden = false;
          cleanLogEmpty.textContent = cleanApplied ? "No cell changes were needed." : "No cell changes are needed for this table.";
        }
        return;
      }

      cleanLogList.hidden = false;
      if (cleanLogEmpty) {
        cleanLogEmpty.hidden = true;
      }

      var limit = Math.min(entries.length, CLEAN_LOG_LIMIT);
      for (var index = 0; index < limit; index += 1) {
        var entry = entries[index];
        var item = document.createElement("li");
        item.className = "change-log__item";

        var where = document.createElement("p");
        where.className = "change-log__where";
        where.textContent = "Row " + (entry.row + 1) + " · " + entry.column;

        var reason = document.createElement("span");
        reason.className = "change-log__reason";
        reason.textContent = clean.REASON_LABELS[entry.reason] || entry.reason;
        where.appendChild(reason);
        item.appendChild(where);

        var change = document.createElement("p");
        change.className = "change-log__change";
        var before = document.createElement("span");
        before.className = "change-log__before";
        before.textContent = displayLogValue(entry.before);
        var arrow = document.createElement("span");
        arrow.className = "change-log__arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        var after = document.createElement("span");
        after.className = "change-log__after";
        after.textContent = displayLogValue(entry.after);
        change.appendChild(before);
        change.appendChild(arrow);
        change.appendChild(after);
        item.appendChild(change);

        cleanLogList.appendChild(item);
      }
    }

    function renderClean(state) {
      var hasData = hasSource(state);

      if (cleanEmpty) {
        cleanEmpty.hidden = hasData;
      }
      if (cleanWorkspace) {
        cleanWorkspace.hidden = !hasData;
      }

      if (!hasData) {
        cleanPreview = null;
        cleanActiveData = null;
        cleanApplied = false;
        resetTotalCheckUI();
        if (cleanApply) {
          cleanApply.disabled = true;
        }
        if (cleanApplyLabel) {
          cleanApplyLabel.textContent = "Apply cleaning & continue";
        }
        setCleanGate("Load a file and approve the extracted table first.", true);
        runTotalCheck();
        return;
      }

      var applied = cleanApplied === true;
      var result;
      if (applied) {
        result = {
          headers: state.headers.slice(),
          rows: state.rows.map(function (row) {
            return row.slice();
          }),
          types: state.types.slice(),
          log: state.log,
          removedRows: state.removedRows,
          removedCols: state.removedCols,
          report: state.report
        };
      } else {
        cleanPreview = clean.preview(state);
        result = cleanPreview;
      }
      cleanActiveData = { headers: result.headers, rows: result.rows };

      if (cleanMode) {
        cleanMode.textContent = applied
          ? "Cleaning applied — this result is now the working table."
          : "Preview only — nothing has changed yet. Apply when you’re ready.";
        cleanMode.classList.toggle("is-applied", applied);
      }

      renderCleanStats(result.report);
      renderColumnRules(result, applied);
      renderCleanPreview(result);
      renderCleanLog(result);

      var canApply = applied || result.rows.length > 0;
      if (cleanApply) {
        cleanApply.disabled = !canApply;
        cleanApply.setAttribute("data-mode", applied ? "applied" : "preview");
        cleanApply.setAttribute("aria-label", applied
          ? "Continue to Analyze & Charts"
          : "Apply cleaning and continue to Analyze & Charts");
      }
      if (cleanApplyLabel) {
        cleanApplyLabel.textContent = applied ? "Continue to Analyze & Charts" : "Apply cleaning & continue";
      }

      if (applied) {
        setCleanGate("", false);
      } else if (result.rows.length === 0) {
        setCleanGate("Cleaning would leave no data rows. Edit the table on Extract & Fix or start over.", true);
      } else {
        setCleanGate("", false);
      }

      ensureTotalCheckColumns(result);
      runTotalCheck();
    }

    function handleApplyClean() {
      var state = stateApi.getState();
      if (state.stage !== "clean" || !hasSource(state)) {
        return;
      }

      if (cleanApplied) {
        var continued = stateApi.advance();
        if (!continued) {
          return;
        }
        showStage({
          reveal: true,
          announce: labelFor(continued.stage) + ". Step " + (stageIds.indexOf(continued.stage) + 1) + " of " + stageCount + "."
        });
        return;
      }

      var result = clean.preview(state);
      if (!result.rows.length) {
        renderClean(state);
        return;
      }

      clean.applyResult(state, result);
      cleanApplied = true;
      cleanPreview = null;
      resetTotalCheckUI();
      destroyChartInstance();
      clearExportStatus();

      var advanced = stateApi.advance();
      if (!advanced) {
        renderClean(state);
        return;
      }

      var changeLabel = result.log.length === 1 ? "cell change" : "cell changes";
      var rowLabel = result.removedRows.length === 1 ? "row" : "rows";
      var colLabel = result.removedCols.length === 1 ? "column" : "columns";
      showStage({
        reveal: true,
        announce: "Cleaning applied: " + result.log.length + " " + changeLabel + ", " +
          result.removedRows.length + " " + rowLabel + " and " +
          result.removedCols.length + " " + colLabel + " removed. " +
          labelFor(advanced.stage) + (advanced.newlyUnlocked ? " unlocked." : ".") +
          " Step " + (stageIds.indexOf(advanced.stage) + 1) + " of " + stageCount + "."
      });
    }

    /* ---------------------------------------------------------------------
       Analyze stage: column statistics and Chart.js chart
       --------------------------------------------------------------------- */

    function pluralize(count, singular, plural) {
      return String(count) + " " + (count === 1 ? singular : (plural || singular + "s"));
    }

    function formatStatNumber(value) {
      if (value === null || typeof value === "undefined" || !isFinite(value)) {
        return "—";
      }
      var rounded = Math.round(value * 10000) / 10000;
      if (rounded === 0) {
        rounded = 0;
      }
      return String(rounded);
    }

    function clearChartStatus() {
      if (chartStatus) {
        chartStatus.textContent = "";
        chartStatus.classList.remove("is-error", "is-success");
      }
    }

    function destroyChartInstance() {
      if (chartInstance && typeof chartInstance.destroy === "function") {
        try {
          chartInstance.destroy();
        } catch (error) {
          // A failed teardown should never block the next render.
        }
      }
      chartInstance = null;
      chartDrawnKey = "";
    }

    function resetChartView() {
      destroyChartInstance();
      chartColumnsSignature = "";
      if (chartCanvasWrap) {
        chartCanvasWrap.hidden = true;
      }
      if (chartFallback) {
        chartFallback.hidden = true;
      }
      clearChartStatus();
      if (chartMeta) {
        chartMeta.textContent = "";
      }
      if (chartCanvas) {
        chartCanvas.setAttribute("aria-label", "Chart preview");
      }
    }

    function flagExampleText(items, label) {
      var list = Array.isArray(items) ? items : [];
      var shown = list.slice(0, 5).map(function (example) {
        return "row " + (example.row + 1) + " “" + example.value + "”";
      }).join(", ");
      return pluralize(list.length, label) + " (" + shown + ")";
    }

    function renderAnalyzeStats(state) {
      if (!analyze || !analyzeStatsTable) {
        return [];
      }
      var stats = analyze.computeColumnStats(state.headers, state.rows);
      clearElement(analyzeStatsTable);

      var caption = document.createElement("caption");
      caption.className = "sr-only";
      caption.textContent = "Per-column statistics for the cleaned table";
      analyzeStatsTable.appendChild(caption);

      var thead = document.createElement("thead");
      var headRow = document.createElement("tr");
      ["Column", "Type", "Values", "Blanks", "Min", "Max", "Mean", "Median", "Flags"].forEach(function (title) {
        var th = document.createElement("th");
        th.setAttribute("scope", "col");
        th.textContent = title;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);
      analyzeStatsTable.appendChild(thead);

      var tbody = document.createElement("tbody");
      if (!stats.length) {
        var emptyRow = document.createElement("tr");
        var emptyCell = document.createElement("td");
        emptyCell.colSpan = 9;
        emptyCell.className = "readonly-table__empty";
        emptyCell.textContent = "No columns are available to analyze.";
        emptyRow.appendChild(emptyCell);
        tbody.appendChild(emptyRow);
      } else {
        stats.forEach(function (item) {
          var tr = document.createElement("tr");
          tr.setAttribute("data-analyze-col", String(item.col));
          if (item.flagged) {
            tr.className = "is-flagged";
          }

          var nameCell = document.createElement("th");
          nameCell.setAttribute("scope", "row");
          nameCell.textContent = item.column;
          tr.appendChild(nameCell);

          var typeCell = document.createElement("td");
          var typeChip = document.createElement("span");
          typeChip.className = "type-chip type-chip--" + item.type;
          typeChip.textContent = item.type;
          typeCell.appendChild(typeChip);
          tr.appendChild(typeCell);

          [
            String(item.count),
            String(item.empty),
            formatStatNumber(item.min),
            formatStatNumber(item.max),
            formatStatNumber(item.mean),
            formatStatNumber(item.median)
          ].forEach(function (text) {
            var td = document.createElement("td");
            td.textContent = text;
            tr.appendChild(td);
          });

          var flagCell = document.createElement("td");
          var flags = [];
          if (item.numericLike && item.invalidCount > 0) {
            var examples = item.invalidExamples.map(function (example) {
              return "row " + (example.row + 1) + " “" + example.value + "”";
            }).join(", ");
            flags.push(pluralize(item.invalidCount, "invalid number") + " (" + examples + ")");
          }
          if (item.caseGroups && item.caseGroups.length) {
            var groups = item.caseGroups.map(function (group) {
              return group.variants.join(" / ");
            }).join("; ");
            flags.push("Case varies: " + groups);
          }
          if (item.duplicateHeader) {
            flags.push("Duplicate column name");
          }
          if (item.mixedDateFormats && item.dateFormats && item.dateFormats.length > 1) {
            flags.push("Mixed date formats: " + item.dateFormats.join(" / "));
          }
          if (item.impossibleDates && item.impossibleDates.length) {
            flags.push(flagExampleText(item.impossibleDates, "impossible date"));
          }
          if (item.reversedNames && item.reversedNames.length) {
            flags.push(flagExampleText(item.reversedNames, "possible reversed name"));
          }
          if (item.doubleSpaces && item.doubleSpaces.length) {
            flags.push(flagExampleText(item.doubleSpaces, "double space"));
          }
          if (item.brokenEmails && item.brokenEmails.length) {
            flags.push(flagExampleText(item.brokenEmails, "broken email"));
          }
          if (item.spellingGroups && item.spellingGroups.length) {
            flags.push("Possible spelling variants: " + item.spellingGroups.map(function (group) {
              return group.variants.join(" / ");
            }).join("; "));
          }
          if (flags.length) {
            flagCell.className = "stat-flag";
            flagCell.textContent = flags.join(" · ");
          } else {
            flagCell.className = "stat-ok";
            flagCell.textContent = "OK";
          }
          tr.appendChild(flagCell);

          tbody.appendChild(tr);
        });
      }
      analyzeStatsTable.appendChild(tbody);

      if (analyzeStatsMeta) {
        analyzeStatsMeta.textContent = state.rows.length + (state.rows.length === 1 ? " row" : " rows") +
          " × " + state.headers.length + (state.headers.length === 1 ? " column" : " columns");
      }
      if (analyzeFlagsSummary) {
        analyzeFlagsSummary.classList.remove("is-clean", "is-warning");
        var flagged = stats.filter(function (item) {
          return item.flagged;
        });
        if (!stats.length) {
          analyzeFlagsSummary.textContent = "No columns to check yet.";
        } else if (!flagged.length) {
          analyzeFlagsSummary.textContent = "No column flags — numeric columns parse cleanly and text casing looks consistent.";
          analyzeFlagsSummary.classList.add("is-clean");
        } else {
          var descriptions = flagged.map(function (item) {
            var parts = [];
            if (item.invalidCount > 0) {
              parts.push(pluralize(item.invalidCount, "invalid number"));
            }
            if (item.caseGroups.length) {
              parts.push("inconsistent case");
            }
            if (item.duplicateHeader) {
              parts.push("duplicate column name");
            }
            if (item.mixedDateFormats) {
              parts.push("mixed date formats");
            }
            if (item.impossibleDates && item.impossibleDates.length) {
              parts.push(pluralize(item.impossibleDates.length, "impossible date"));
            }
            if (item.reversedNames && item.reversedNames.length) {
              parts.push(pluralize(item.reversedNames.length, "possible reversed name"));
            }
            if (item.doubleSpaces && item.doubleSpaces.length) {
              parts.push(pluralize(item.doubleSpaces.length, "double space"));
            }
            if (item.brokenEmails && item.brokenEmails.length) {
              parts.push(pluralize(item.brokenEmails.length, "broken email"));
            }
            if (item.spellingGroups && item.spellingGroups.length) {
              parts.push(pluralize(item.spellingGroups.length, "spelling variant group"));
            }
            return item.column + " (" + parts.join(", ") + ")";
          });
          analyzeFlagsSummary.textContent = pluralize(flagged.length, "column") + " flagged for review: " +
            descriptions.join("; ") + ". Edit cells on Extract & Fix if needed.";
          analyzeFlagsSummary.classList.add("is-warning");
        }
      }
      return stats;
    }

    function ensureChartColumns(state) {
      if (!analyze || !chartLabel || !chartValue) {
        return;
      }
      var signature = state.headers.map(function (header) {
        return String(header);
      }).join("\u0001") + "\u0002" + state.headers.length;
      var previousLabel = chartLabel.value;
      var previousValue = chartValue.value;
      var needsRebuild = signature !== chartColumnsSignature ||
        chartLabel.options.length !== state.headers.length ||
        chartValue.options.length !== state.headers.length;

      if (needsRebuild) {
        chartColumnsSignature = signature;
        [chartLabel, chartValue].forEach(function (select) {
          clearElement(select);
          state.headers.forEach(function (header, col) {
            var option = document.createElement("option");
            option.value = String(col);
            option.textContent = String(header === null || typeof header === "undefined" ? "" : header).trim() || ("Column " + (col + 1));
            select.appendChild(option);
          });
        });
        var defaults = analyze.defaultChartConfig(state.headers, state.rows);
        if (chartType) {
          chartType.value = defaults ? defaults.type : "bar";
        }
        chartLabel.value = defaults ? String(defaults.labelCol) : (state.headers.length ? "0" : "");
        chartValue.value = defaults ? String(defaults.valueCol) : (state.headers.length ? "0" : "");
      } else {
        if (previousLabel !== "" && Number(previousLabel) >= 0 && Number(previousLabel) < state.headers.length) {
          chartLabel.value = previousLabel;
        }
        if (previousValue !== "" && Number(previousValue) >= 0 && Number(previousValue) < state.headers.length) {
          chartValue.value = previousValue;
        }
      }

      if (chartType && analyze.CHART_TYPES.indexOf(chartType.value) === -1) {
        chartType.value = "bar";
      }
    }

    function readChartConfig() {
      return {
        type: chartType ? chartType.value : "bar",
        labelCol: chartLabel ? Number(chartLabel.value) : 0,
        valueCol: chartValue ? Number(chartValue.value) : 0
      };
    }

    function chartPalette(index) {
      var colors = analyze && analyze.CHART_COLORS ? analyze.CHART_COLORS : ["#f5d76e", "#7cc8a4", "#e89a78"];
      return colors[index % colors.length];
    }

    function buildChartJsConfig(data) {
      var values = data.values.slice();
      var isPie = data.type === "pie";
      var dataset = {
        label: data.valueColumn,
        data: values,
        borderWidth: 1
      };

      if (data.type === "bar") {
        dataset.backgroundColor = "rgba(245, 215, 110, 0.72)";
        dataset.borderColor = "#f5d76e";
        dataset.borderRadius = 4;
        dataset.maxBarThickness = 56;
      } else if (data.type === "line") {
        dataset.backgroundColor = "rgba(245, 215, 110, 0.18)";
        dataset.borderColor = "#f5d76e";
        dataset.borderWidth = 2.5;
        dataset.pointBackgroundColor = "#f5d76e";
        dataset.pointBorderColor = "#17150f";
        dataset.pointRadius = 3.5;
        dataset.pointHoverRadius = 5;
        dataset.tension = 0.25;
        dataset.fill = false;
      } else {
        dataset.backgroundColor = values.map(function (_, index) {
          return chartPalette(index);
        });
        dataset.borderColor = "#17150f";
        dataset.borderWidth = 1.5;
      }

      var options = {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: isPie ? "nearest" : "index", intersect: isPie },
        plugins: {
          legend: {
            display: isPie,
            position: "bottom",
            labels: {
              color: "#e9dfc7",
              boxWidth: 12,
              boxHeight: 12,
              padding: 12,
              font: { size: 12 }
            }
          },
          tooltip: {
            callbacks: {
              label: function (context) {
                var raw = context.raw;
                var formatted = typeof raw === "number" && isFinite(raw)
                  ? String(Math.round(raw * 10000) / 10000)
                  : String(raw);
                var prefix = context.dataset && context.dataset.label ? context.dataset.label + ": " : "";
                return prefix + formatted;
              }
            }
          }
        }
      };

      if (!isPie) {
        options.scales = {
          x: {
            grid: { color: "rgba(255, 255, 255, 0.06)" },
            ticks: { color: "#cbbf9f", maxRotation: 42, minRotation: 0, autoSkip: true, autoSkipPadding: 10, font: { size: 11 } }
          },
          y: {
            beginAtZero: true,
            grid: { color: "rgba(255, 255, 255, 0.08)" },
            ticks: { color: "#cbbf9f", font: { size: 11 } }
          }
        };
      }

      return {
        type: data.type,
        data: { labels: data.labels.slice(), datasets: [dataset] },
        options: options
      };
    }

    function drawAnalyzeChart(state) {
      if (!analyze || !chartCanvas || !chartStatus) {
        return;
      }
      if (!hasSource(state) || !stateApi.isUnlocked("analyze")) {
        return;
      }

      var data = analyze.buildChartData(state.headers, state.rows, readChartConfig());
      if (!data.ok) {
        destroyChartInstance();
        state.chart = null;
        if (chartCanvasWrap) {
          chartCanvasWrap.hidden = true;
        }
        if (chartFallback) {
          chartFallback.hidden = true;
        }
        chartStatus.classList.remove("is-success");
        chartStatus.classList.add("is-error");
        chartStatus.textContent = data.error;
        if (chartMeta) {
          chartMeta.textContent = "";
        }
        if (chartCanvas) {
          chartCanvas.setAttribute("aria-label", "Chart preview unavailable");
        }
        return;
      }

      if (typeof window.Chart !== "function") {
        destroyChartInstance();
        state.chart = null;
        if (chartCanvasWrap) {
          chartCanvasWrap.hidden = true;
        }
        if (chartFallback) {
          chartFallback.hidden = false;
        }
        chartStatus.classList.remove("is-success");
        chartStatus.classList.add("is-error");
        chartStatus.textContent = "Charts are unavailable because the pinned Chart.js library didn’t load. Column statistics still work — check your connection and reload to draw charts.";
        if (chartMeta) {
          chartMeta.textContent = "";
        }
        if (chartCanvas) {
          chartCanvas.setAttribute("aria-label", "Chart preview unavailable");
        }
        return;
      }

      if (chartFallback) {
        chartFallback.hidden = true;
      }
      if (chartCanvasWrap) {
        chartCanvasWrap.hidden = false;
      }

      var key = data.type + "|" + data.labelCol + "|" + data.valueCol + "|" +
        data.labels.join("\u0001") + "|" + data.values.join("\u0001");
      var verb = { bar: "Bar", line: "Line", pie: "Pie" }[data.type] || "Chart";

      try {
        if (!chartInstance || chartDrawnKey !== key) {
          destroyChartInstance();
          var context = chartCanvas.getContext("2d");
          if (!context) {
            throw new Error("Canvas drawing is not available in this browser.");
          }
          chartInstance = new window.Chart(context, buildChartJsConfig(data));
          chartDrawnKey = key;
        }
      } catch (error) {
        destroyChartInstance();
        state.chart = null;
        if (chartCanvasWrap) {
          chartCanvasWrap.hidden = true;
        }
        chartStatus.classList.remove("is-success");
        chartStatus.classList.add("is-error");
        chartStatus.textContent = "Couldn’t draw this chart: " + (error && error.message ? error.message : String(error));
        if (chartMeta) {
          chartMeta.textContent = "";
        }
        return;
      }

      state.chart = {
        type: data.type,
        labelCol: data.labelCol,
        valueCol: data.valueCol,
        labelColumn: data.labelColumn,
        valueColumn: data.valueColumn
      };

      var notes = [];
      if (data.skipped > 0) {
        notes.push("Skipped " + pluralize(data.skipped, "row") + " with a non-numeric or blank " + data.valueColumn + ".");
      }
      if (data.truncated) {
        notes.push("Only the first " + analyze.MAX_CHART_POINTS + " numeric rows are plotted.");
      }

      chartStatus.classList.remove("is-error");
      chartStatus.classList.add("is-success");
      chartStatus.textContent = verb + " chart: " + data.valueColumn + " by " + data.labelColumn + " — " +
        pluralize(data.values.length, "point") + "." + (notes.length ? " " + notes.join(" ") : "");
      if (chartMeta) {
        chartMeta.textContent = verb + " · " + data.valueColumn + " by " + data.labelColumn + " · " +
          pluralize(data.values.length, "point");
      }
      if (chartCanvas) {
        chartCanvas.setAttribute("aria-label", verb + " chart of " + data.valueColumn + " by " +
          data.labelColumn + " with " + pluralize(data.values.length, "point") + ".");
      }
    }

    function renderAnalyze(state) {
      if (!analyze) {
        return;
      }
      var hasData = hasSource(state);
      var unlocked = hasData && stateApi.isUnlocked("analyze");

      if (analyzeEmpty) {
        analyzeEmpty.hidden = unlocked;
      }
      if (analyzeWorkspace) {
        analyzeWorkspace.hidden = !unlocked;
      }

      if (!unlocked) {
        destroyChartInstance();
        if (analyzeEmptyLabel && analyzeEmptyTitle && analyzeEmptyText && analyzeEmptyButton) {
          if (!hasData) {
            analyzeEmptyLabel.textContent = "Nothing to analyze yet";
            analyzeEmptyTitle.textContent = "Load a file first.";
            analyzeEmptyText.textContent = "Load a file on Upload, review it on Extract & Fix, and apply cleaning on Clean. The cleaned table then appears here with statistics and charts.";
            analyzeEmptyButton.textContent = "Go to Upload";
            analyzeEmptyButton.dataset.action = "goto-upload";
          } else if (stateApi.isUnlocked("clean")) {
            analyzeEmptyLabel.textContent = "Cleaning comes first";
            analyzeEmptyTitle.textContent = "Apply cleaning to unlock analysis.";
            analyzeEmptyText.textContent = "Open Clean, preview the seven rules, and choose Apply cleaning & continue. Analysis always uses that cleaned result.";
            analyzeEmptyButton.textContent = "Go to Clean";
            analyzeEmptyButton.dataset.action = "goto-clean";
          } else {
            analyzeEmptyLabel.textContent = "Review the table first";
            analyzeEmptyTitle.textContent = "Approve the extracted table to continue.";
            analyzeEmptyText.textContent = "On Extract & Fix, check the preview grid and choose Looks good. Then Clean unlocks, and after that this stage.";
            analyzeEmptyButton.textContent = "Go to Extract & Fix";
            analyzeEmptyButton.dataset.action = "goto-extract";
          }
        }
        if (analyzeGateHint) {
          analyzeGateHint.textContent = "Apply cleaning first to unlock Analyze & Charts.";
          analyzeGateHint.hidden = false;
        }
        if (analyzeNext) {
          analyzeNext.disabled = true;
        }
        return;
      }

      if (analyzeGateHint) {
        analyzeGateHint.textContent = "";
        analyzeGateHint.hidden = true;
      }
      if (analyzeNext) {
        analyzeNext.disabled = false;
      }
      if (analyzeMode) {
        analyzeMode.textContent = "Live analysis of the cleaned table — " + pluralize(state.rows.length, "row") +
          " × " + pluralize(state.headers.length, "column") + ".";
        analyzeMode.classList.remove("is-applied");
      }

      renderAnalyzeStats(state);
      ensureChartColumns(state);
      drawAnalyzeChart(state);
    }

    /* ---------------------------------------------------------------------
       Export stage: cleaned CSV, JSON bundle, change-log CSV
       --------------------------------------------------------------------- */

    function setExportStatus(message, isError) {
      if (!exportStatus) {
        return;
      }
      exportStatus.textContent = message || "";
      exportStatus.classList.toggle("is-error", Boolean(isError));
      exportStatus.classList.toggle("is-success", !isError && Boolean(message));
    }

    function clearExportStatus() {
      if (!exportStatus) {
        return;
      }
      exportStatus.textContent = "";
      exportStatus.classList.remove("is-error", "is-success");
    }

    function renderExport(state) {
      if (!exporter) {
        return;
      }
      var hasData = hasSource(state);
      var unlocked = hasData && stateApi.isUnlocked("export");

      if (exportEmpty) {
        exportEmpty.hidden = unlocked;
      }
      if (exportWorkspace) {
        exportWorkspace.hidden = !unlocked;
      }

      [exportCsvButton, exportXlsxButton, exportJsonButton, exportLogButton].forEach(function (button) {
        if (button) {
          button.disabled = !unlocked;
        }
      });

      if (!unlocked) {
        if (exportEmptyLabel && exportEmptyTitle && exportEmptyText && exportEmptyButton) {
          if (!hasData) {
            exportEmptyLabel.textContent = "Nothing to export yet";
            exportEmptyTitle.textContent = "Load a file first.";
            exportEmptyText.textContent = "Load a file on Upload, then clean and analyze it. Your exports are built from that working table right here in this tab.";
            exportEmptyButton.textContent = "Go to Upload";
            exportEmptyButton.dataset.action = "goto-upload";
          } else if (stateApi.isUnlocked("analyze")) {
            exportEmptyLabel.textContent = "One more step";
            exportEmptyTitle.textContent = "Review Analyze & Charts to unlock export.";
            exportEmptyText.textContent = "Open Analyze & Charts, look over the statistics and optional chart, and choose Next. Export unlocks after that.";
            exportEmptyButton.textContent = "Go to Analyze & Charts";
            exportEmptyButton.dataset.action = "goto-analyze";
          } else if (stateApi.isUnlocked("clean")) {
            exportEmptyLabel.textContent = "Cleaning comes first";
            exportEmptyTitle.textContent = "Apply cleaning, then analyze the result.";
            exportEmptyText.textContent = "Open Clean and choose Apply cleaning & continue. Then review Analyze & Charts and choose Next to unlock Export.";
            exportEmptyButton.textContent = "Go to Clean";
            exportEmptyButton.dataset.action = "goto-clean";
          } else {
            exportEmptyLabel.textContent = "Review the table first";
            exportEmptyTitle.textContent = "Approve the extracted table to continue.";
            exportEmptyText.textContent = "Check the preview grid on Extract & Fix and choose Looks good. Clean, Analyze, and Export unlock step by step.";
            exportEmptyButton.textContent = "Go to Extract & Fix";
            exportEmptyButton.dataset.action = "goto-extract";
          }
        }
        if (exportGateHint) {
          exportGateHint.textContent = "Finish Clean and Analyze & Charts to unlock Export.";
          exportGateHint.hidden = false;
        }
        return;
      }

      if (exportGateHint) {
        exportGateHint.textContent = "";
        exportGateHint.hidden = true;
      }

      var base = exporter.suggestBaseName(state.source.fileName);
      var logCount = Array.isArray(state.log) ? state.log.length : 0;
      var removedRowsCount = Array.isArray(state.removedRows) ? state.removedRows.length : 0;
      var removedColsCount = Array.isArray(state.removedCols) ? state.removedCols.length : 0;

      if (exportMeta) {
        exportMeta.textContent = pluralize(state.rows.length, "row") + " × " + pluralize(state.headers.length, "column");
      }
      if (exportSummaryText) {
        exportSummaryText.textContent = "Source: " + state.source.fileName + " · " +
          pluralize(logCount, "logged change") + " · " +
          pluralize(removedRowsCount, "removed row") + " · " +
          pluralize(removedColsCount, "removed column") + "." +
          (state.chart
            ? " Active chart: " + state.chart.valueColumn + " by " + state.chart.labelColumn + " (" + state.chart.type + ")."
            : " No active chart is attached.");
      }
      if (exportCsvFilename) {
        exportCsvFilename.textContent = base + "-cleaned.csv";
      }
      if (exportXlsxFilename) {
        exportXlsxFilename.textContent = base + "-cleaned.xlsx";
      }
      if (exportJsonFilename) {
        exportJsonFilename.textContent = base + "-bundle.json";
      }
      if (exportLogFilename) {
        exportLogFilename.textContent = base + "-change-log.csv";
      }
    }

    function handleExport(kind) {
      var state = stateApi.getState();
      if (!exporter || !hasSource(state) || !stateApi.isUnlocked("export")) {
        return;
      }

      try {
        var result;
        if (kind === "csv") {
          result = exporter.exportCleanedCsv(state);
          setExportStatus("Download started — " + result.filename + " (" +
            pluralize(state.rows.length, "row") + ", " + pluralize(state.headers.length, "column") +
            "). Check your browser’s downloads.", false);
        } else if (kind === "xlsx") {
          result = exporter.exportCleanedXlsx(state);
          setExportStatus("Download started — " + result.filename + " (" +
            pluralize(state.rows.length, "row") + ", 2 sheets). Check your browser’s downloads.", false);
        } else if (kind === "json") {
          result = exporter.exportJsonBundle(state);
          setExportStatus("Download started — " + result.filename + " (" +
            pluralize(state.rows.length, "row") + " with " +
            pluralize(Array.isArray(state.log) ? state.log.length : 0, "logged change") +
            "). Check your browser’s downloads.", false);
        } else if (kind === "log") {
          result = exporter.exportChangeLogCsv(state);
          setExportStatus("Download started — " + result.filename + " (" +
            pluralize(Array.isArray(state.log) ? state.log.length : 0, "change") +
            "). Check your browser’s downloads.", false);
        }
      } catch (error) {
        setExportStatus("Couldn’t create the download: " + (error && error.message ? error.message : String(error)), true);
      }
    }

    /* ---------------------------------------------------------------------
       Stage navigation and actions
       --------------------------------------------------------------------- */

    function handleNext() {
      var state = stateApi.getState();
      if (state.stage === "upload" && (!hasSource(state) || isLoading)) {
        return;
      }
      if (state.stage === "analyze" && (!hasSource(state) || !stateApi.isUnlocked("analyze"))) {
        return;
      }

      var result = stateApi.advance();
      if (!result) {
        return;
      }

      var nextIndex = stageIds.indexOf(result.stage);
      var message = result.newlyUnlocked
        ? labelFor(result.stage) + " unlocked. Step " + (nextIndex + 1) + " of " + stageCount + "."
        : labelFor(result.stage) + ". Step " + (nextIndex + 1) + " of " + stageCount + ".";

      showStage({ reveal: true, announce: message });
    }

    function handleConfirmExtract() {
      var state = stateApi.getState();
      if (state.stage !== "extract" || !hasSource(state) || state.rows.length === 0 || isLoading) {
        return;
      }

      var result = stateApi.advance();
      if (!result) {
        return;
      }

      var nextIndex = stageIds.indexOf(result.stage);
      var message = result.newlyUnlocked
        ? "Looks good. " + labelFor(result.stage) + " unlocked. Step " + (nextIndex + 1) + " of " + stageCount + "."
        : "Looks good. " + labelFor(result.stage) + ". Step " + (nextIndex + 1) + " of " + stageCount + ".";

      showStage({ reveal: true, announce: message });
    }

    function handleRestart() {
      var state = stateApi.getState();

      function resetWorkspace() {
        var fresh = stateApi.resetState();
        currentInfo = null;
        currentPage = 0;
        isLoading = false;
        dragDepth = 0;
        resetCleanState();
        hideUploadError();
        if (uploadStatus) {
          uploadStatus.hidden = true;
          uploadStatus.textContent = "";
        }
        if (fileInput) {
          fileInput.value = "";
        }
        if (dropzone) {
          dropzone.classList.remove("is-dragover", "is-busy");
        }
        renderExtract(fresh);
        renderClean(fresh);
        renderAnalyze(fresh);
        renderExport(fresh);
        showStage({
          reveal: true,
          announce: "Workspace reset. Back at Upload, step 1 of " + stageCount + "."
        });
      }

      if (!state.source.fileName) {
        resetWorkspace();
        return;
      }

      askConfirm({
        title: "Start over?",
        message: "This discards " + state.source.fileName +
          ", every edit you made, and all unlocked stages. It can’t be undone.",
        confirmLabel: "Start over",
        danger: true
      }).then(function (confirmed) {
        if (confirmed) {
          resetWorkspace();
        }
      });
    }

    function showStage(options) {
      var settings = options || {};
      var state = stateApi.getState();

      renderStepper(state);
      renderStage(state);
      renderUpload(state);
      if (state.stage === "extract") {
        renderExtract(state);
      } else if (state.stage === "clean") {
        renderClean(state);
      }
      if (state.stage === "analyze") {
        renderAnalyze(state);
      } else {
        destroyChartInstance();
        if (state.stage === "export") {
          renderExport(state);
        }
      }

      if (settings.reveal) {
        revealStage(state.stage);
      }

      if (settings.announce) {
        announce(settings.announce);
      }
    }

    /* ---------------------------------------------------------------------
       Event wiring
       --------------------------------------------------------------------- */

    stepButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var stageId = button.dataset.stage;
        var state = stateApi.getState();

        if (state.stage === stageId) {
          return;
        }

        if (!stateApi.enterStage(stageId)) {
          return;
        }

        showStage({
          reveal: true,
          announce: labelFor(stageId) + ". Step " + (stageIds.indexOf(stageId) + 1) + " of " + stageCount + "."
        });
      });
    });

    actionButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var action = button.dataset.action;

        if (action === "next") {
          handleNext();
          return;
        }
        if (action === "restart") {
          handleRestart();
          return;
        }
        if (action === "browse") {
          if (!isLoading && fileInput) {
            fileInput.value = "";
            fileInput.click();
          }
          return;
        }
        if (action === "load-demo") {
          handleDemo();
          return;
        }
        if (action === "goto-upload" || action === "goto-extract" || action === "goto-clean" || action === "goto-analyze") {
          var targetStage = action.slice("goto-".length);
          if (stateApi.enterStage(targetStage)) {
            showStage({
              reveal: true,
              announce: labelFor(targetStage) + ". Step " + (stageIds.indexOf(targetStage) + 1) + " of " + stageCount + "."
            });
          }
          return;
        }
        if (action === "confirm-extract") {
          handleConfirmExtract();
          return;
        }
        if (action === "add-row") {
          handleAddRow();
          return;
        }
        if (action === "apply-clean") {
          handleApplyClean();
          return;
        }
        if (action === "export-csv") {
          handleExport("csv");
          return;
        }
        if (action === "export-xlsx") {
          handleExport("xlsx");
          return;
        }
        if (action === "export-json") {
          handleExport("json");
          return;
        }
        if (action === "export-log") {
          handleExport("log");
          return;
        }
        if (action === "page-prev") {
          changePage(-1, button);
          return;
        }
        if (action === "page-next") {
          changePage(1, button);
        }
      });
    });

    if (fileInput) {
      fileInput.addEventListener("change", function () {
        var files = fileInput.files;
        var file = files && files.length ? files[0] : null;
        if (!file) {
          fileInput.value = "";
          return;
        }
        var clearInput = function () {
          fileInput.value = "";
        };
        Promise.resolve(handleFile(file)).then(clearInput, clearInput);
      });
    }

    if (dataGrid) {
      dataGrid.addEventListener("change", handleGridChange);
      dataGrid.addEventListener("keydown", handleGridKeydown);
      dataGrid.addEventListener("click", handleGridClick);
    }

    if (headerRowSelect) {
      headerRowSelect.addEventListener("change", function () {
        var state = stateApi.getState();
        if (!hasSource(state)) {
          return;
        }
        var nextRow = Number(headerRowSelect.value);
        if (nextRow === Number(state.headerRow)) {
          return;
        }
        if (!ingest.setHeaderRow(state, nextRow)) {
          renderExtract(state);
          return;
        }
        currentPage = 0;
        cleanPreview = null;
        markCleanedDirty(state);
        resetTotalCheckUI();
        renderExtract(state);
        announce("Header row set to row " + state.headerRow + ". Column types re-inferred.");
      });
    }

    if (columnRulesList) {
      columnRulesList.addEventListener("change", function (event) {
        var target = event.target;
        if (!target || typeof target.getAttribute !== "function" ||
            !target.getAttribute("data-column-rule-toggle")) {
          return;
        }
        var state = stateApi.getState();
        if (!hasSource(state) || cleanApplied) {
          return;
        }
        var col = Number(target.getAttribute("data-col"));
        if (!Number.isInteger(col) || col < 0 || col >= state.headers.length) {
          return;
        }
        if (!state.titleCaseOverrides || typeof state.titleCaseOverrides !== "object") {
          state.titleCaseOverrides = {};
        }
        if (target.checked) {
          state.titleCaseOverrides[col] = true;
        } else {
          delete state.titleCaseOverrides[col];
        }
        cleanPreview = null;
        renderClean(state);
        announce((target.checked ? "Title case forced for " : "Title case override removed for ") +
          columnName(state, col) + ". Preview updated.");
        var refreshed = document.getElementById("column-rule-toggle-" + col);
        if (refreshed && !refreshed.disabled) {
          refreshed.focus({ preventScroll: true });
        }
      });
    }

    if (totalCheckForm) {
      totalCheckForm.addEventListener("submit", function (event) {
        event.preventDefault();
        runTotalCheck();
      });
    }

    [totalA, totalOp, totalB, totalExpected, totalTolerance].forEach(function (field) {
      if (field) {
        field.addEventListener("change", runTotalCheck);
      }
    });

    if (chartForm) {
      chartForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var state = stateApi.getState();
        if (state.stage === "analyze") {
          drawAnalyzeChart(state);
        }
      });
    }

    [chartType, chartLabel, chartValue].forEach(function (field) {
      if (field) {
        field.addEventListener("change", function () {
          var state = stateApi.getState();
          if (state.stage === "analyze") {
            drawAnalyzeChart(state);
          }
        });
      }
    });

    function hasDraggedFiles(event) {
      var transfer = event.dataTransfer;
      if (!transfer || !transfer.types) {
        return false;
      }
      for (var index = 0; index < transfer.types.length; index += 1) {
        if (transfer.types[index] === "Files") {
          return true;
        }
      }
      return false;
    }

    if (dropzone) {
      dropzone.addEventListener("dragenter", function (event) {
        if (!hasDraggedFiles(event)) {
          return;
        }
        event.preventDefault();
        dragDepth += 1;
        if (!isLoading) {
          dropzone.classList.add("is-dragover");
        }
      });

      dropzone.addEventListener("dragover", function (event) {
        if (!hasDraggedFiles(event)) {
          return;
        }
        event.preventDefault();
        if (event.dataTransfer) {
          event.dataTransfer.dropEffect = "copy";
        }
      });

      dropzone.addEventListener("dragleave", function (event) {
        if (!hasDraggedFiles(event)) {
          return;
        }
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) {
          dropzone.classList.remove("is-dragover");
        }
      });

      dropzone.addEventListener("drop", function (event) {
        if (!hasDraggedFiles(event)) {
          return;
        }
        event.preventDefault();
        dragDepth = 0;
        dropzone.classList.remove("is-dragover");
        if (isLoading) {
          return;
        }
        var files = event.dataTransfer && event.dataTransfer.files;
        if (files && files.length) {
          handleFile(files[0]);
        }
      });
    }

    document.addEventListener("dragover", function (event) {
      if (hasDraggedFiles(event) && dropzone && !dropzone.contains(event.target)) {
        event.preventDefault();
      }
    });

    document.addEventListener("drop", function (event) {
      if (hasDraggedFiles(event) && dropzone && !dropzone.contains(event.target)) {
        event.preventDefault();
        dragDepth = 0;
        dropzone.classList.remove("is-dragover");
      }
    });

    showStage();

    if (namespace.sprinkles && typeof namespace.sprinkles.init === "function") {
      namespace.sprinkles.init();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
