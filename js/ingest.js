(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};
  var stateApi = namespace.state;

  var MAX_FILE_BYTES = 10 * 1024 * 1024;
  var MAX_ROWS = 5000;
  var MAX_PDF_PAGES = 50;

  var DEMO_FILENAME = "messy-sales-demo.csv";
  var DEMO_CSV = [
    "Name,Region,Units,Price,Total,Age,Salary,Payment Status,Customer Rating,Notes",
    " Ishaan ,North,12,60,780,34,52000,Paid,five,",
    "Meera,South,5,45,225,,38000,paid,three,",
    "Sara,East,10,50,500,29,45000,PAID,two,",
    "sara ,East,8,75,650,31,48000,pending,two,",
    ",,,,,,,,,",
    "Rohan,west,6,40,240,26,37000,paid,three,",
    "Rohan,west,6,40,240,26,37000,paid,three,",
    "Aisha,North,four,30,120,28,,PAID,five,",
    "Kabir,South,9,55,495,41,61000,Paid,two,",
    "Diya,west,7,35,245,24,35000,pending,three,"
  ].join("\n") + "\n";

  var NUMBER_PATTERN = /^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)$/;
  var CURRENCY_PREFIX = /^(?:[$€£₹¥]|USD|EUR|GBP|INR)\s*/i;

  var EXTENSION_MAP = {
    csv: { reader: "delimited", fileType: "CSV" },
    tsv: { reader: "delimited", fileType: "TSV" },
    txt: { reader: "delimited", fileType: "TXT" },
    xlsx: { reader: "excel", fileType: "XLSX" },
    xls: { reader: "excel", fileType: "XLS" },
    pdf: { reader: "pdf", fileType: "PDF" },
    docx: { reader: "docx", fileType: "DOCX" }
  };

  var MIME_MAP = {
    "text/csv": { reader: "delimited", fileType: "CSV" },
    "application/csv": { reader: "delimited", fileType: "CSV" },
    "text/tab-separated-values": { reader: "delimited", fileType: "TSV" },
    "text/plain": { reader: "delimited", fileType: "TXT" },
    "application/pdf": { reader: "pdf", fileType: "PDF" },
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { reader: "excel", fileType: "XLSX" },
    "application/vnd.ms-excel": { reader: "excel", fileType: "XLS" },
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { reader: "docx", fileType: "DOCX" }
  };

  function ExtractionError(message) {
    this.name = "ExtractionError";
    this.message = message;
    this.isFriendly = true;
  }

  ExtractionError.prototype = Object.create(Error.prototype);
  ExtractionError.prototype.constructor = ExtractionError;

  function isFriendly(error) {
    return Boolean(error && error.isFriendly === true);
  }

  function pad2(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function formatCount(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function formatBytes(bytes) {
    var size = Number(bytes);
    if (!isFinite(size) || size < 0) {
      return "0 B";
    }
    if (size < 1024) {
      return Math.round(size) + " B";
    }
    if (size < 1024 * 1024) {
      var kb = size / 1024;
      return (kb >= 10 ? Math.round(kb) : Math.round(kb * 10) / 10) + " KB";
    }
    return (Math.round((size / (1024 * 1024)) * 100) / 100) + " MB";
  }

  function formatDateObject(value) {
    var year = value.getFullYear();
    var month = pad2(value.getMonth() + 1);
    var day = pad2(value.getDate());
    var hours = value.getHours();
    var minutes = value.getMinutes();
    if (hours === 0 && minutes === 0) {
      return year + "-" + month + "-" + day;
    }
    return year + "-" + month + "-" + day + " " + pad2(hours) + ":" + pad2(minutes);
  }

  function cellToString(value) {
    if (value === null || typeof value === "undefined") {
      return "";
    }
    if (typeof value === "string") {
      return value;
    }
    if (typeof value === "number") {
      return isFinite(value) ? String(value) : "";
    }
    if (typeof value === "boolean") {
      return value ? "TRUE" : "FALSE";
    }
    if (Object.prototype.toString.call(value) === "[object Date]" && !isNaN(value.getTime())) {
      return formatDateObject(value);
    }
    return String(value);
  }

  function isBlankRow(row) {
    for (var index = 0; index < row.length; index += 1) {
      if (String(row[index]).trim() !== "") {
        return false;
      }
    }
    return true;
  }

  function tableRowsFromRows(rows) {
    var stringRows = (Array.isArray(rows) ? rows : []).map(function (row) {
      if (!Array.isArray(row)) {
        return [cellToString(row)];
      }
      return row.map(cellToString);
    });

    var start = 0;
    var end = stringRows.length;
    while (start < end && isBlankRow(stringRows[start])) {
      start += 1;
    }
    while (end > start && isBlankRow(stringRows[end - 1])) {
      end -= 1;
    }

    var kept = stringRows.slice(start, end);
    if (!kept.length) {
      return [];
    }

    var width = 0;
    kept.forEach(function (row) {
      if (row.length > width) {
        width = row.length;
      }
    });
    if (width === 0) {
      return [];
    }

    return kept.map(function (row) {
      var copy = row.slice(0, width);
      while (copy.length < width) {
        copy.push("");
      }
      return copy;
    });
  }

  function matrixFromRows(rows) {
    var tableRows = tableRowsFromRows(rows);
    if (!tableRows.length) {
      return { headers: [], rows: [] };
    }
    return {
      headers: tableRows[0].slice(),
      rows: tableRows.slice(1)
    };
  }

  function trimForNumericCheck(value) {
    return String(value === null || typeof value === "undefined" ? "" : value).trim();
  }

  function parseNumber(value) {
    var text = trimForNumericCheck(value);
    if (!text) {
      return null;
    }
    text = text.replace(CURRENCY_PREFIX, "");
    if (!NUMBER_PATTERN.test(text)) {
      return null;
    }
    var numeric = Number(text.replace(/,/g, ""));
    return isFinite(numeric) ? numeric : null;
  }

  function isValidYmd(year, month, day) {
    if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
      return false;
    }
    var check = new Date(Date.UTC(year, month - 1, day));
    return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
  }

  function parseDateToken(value) {
    var text = trimForNumericCheck(value);
    if (!text) {
      return null;
    }

    var match = /^(\d{4})([-\/])(\d{1,2})\2(\d{1,2})$/.exec(text);
    if (match) {
      var year = Number(match[1]);
      var month = Number(match[3]);
      var day = Number(match[4]);
      var isDash = match[2] === "-";
      return {
        shape: isDash ? "ymd-dash" : "ymd-slash",
        format: isDash ? "YYYY-MM-DD" : "YYYY/MM/DD",
        year: year,
        month: month,
        day: day,
        valid: isValidYmd(year, month, day),
        forced: null,
        ambiguous: false,
        validDmy: false,
        validMdy: false
      };
    }

    match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
    if (!match) {
      return null;
    }
    var a = Number(match[1]);
    var b = Number(match[2]);
    var slashYear = Number(match[3]);
    var validDmy = isValidYmd(slashYear, b, a);
    var validMdy = isValidYmd(slashYear, a, b);
    var forced = null;
    if (a > 12 && b <= 12) {
      forced = "dmy";
    } else if (b > 12 && a <= 12) {
      forced = "mdy";
    }
    var ambiguous = !forced && a <= 12 && b <= 12;
    var slashValid = forced === "dmy" ? validDmy : (forced === "mdy" ? validMdy : (validDmy || validMdy));
    return {
      shape: "slash",
      format: forced === "dmy" ? "DD/MM/YYYY" : (forced === "mdy" ? "MM/DD/YYYY" : "DD/MM/YYYY or MM/DD/YYYY"),
      year: slashYear,
      a: a,
      b: b,
      valid: slashValid,
      forced: forced,
      ambiguous: ambiguous,
      validDmy: validDmy,
      validMdy: validMdy
    };
  }

  function analyzeDateColumn(values) {
    var list = Array.isArray(values) ? values : [];
    var cells = [];
    var forcedDmy = 0;
    var forcedMdy = 0;
    var nonEmpty = 0;

    list.forEach(function (value) {
      var text = trimForNumericCheck(value);
      if (text === "") {
        cells.push({ empty: true, dateLike: false, valid: false, ambiguous: false, date: null, format: "" });
        return;
      }
      nonEmpty += 1;
      var token = parseDateToken(text);
      if (!token) {
        cells.push({ empty: false, dateLike: false, valid: false, ambiguous: false, date: null, format: "", text: text });
        return;
      }
      if (token.shape === "slash" && token.forced === "dmy") {
        forcedDmy += 1;
      } else if (token.shape === "slash" && token.forced === "mdy") {
        forcedMdy += 1;
      }
      cells.push({ empty: false, dateLike: true, token: token, text: text, valid: false, ambiguous: false, date: null, format: "" });
    });

    var convention = forcedDmy > 0 && forcedMdy === 0
      ? "dmy"
      : (forcedMdy > 0 && forcedDmy === 0 ? "mdy" : (forcedDmy > 0 && forcedMdy > 0 ? "conflict" : ""));
    var formats = [];
    var dateLikeCount = 0;
    var validCount = 0;
    var invalidCount = 0;
    var ambiguousCount = 0;

    cells.forEach(function (cell) {
      if (!cell.dateLike) {
        return;
      }
      dateLikeCount += 1;
      var token = cell.token;
      var valid = token.valid;
      var ambiguous = false;
      var date = null;
      var format = token.format;
      var day;

      if (token.shape === "slash") {
        if (token.forced) {
          valid = token.forced === "dmy" ? token.validDmy : token.validMdy;
          day = token.forced === "dmy" ? token.a : token.b;
          var month = token.forced === "dmy" ? token.b : token.a;
          if (valid) {
            date = { year: token.year, month: month, day: day };
          }
          format = token.forced === "dmy" ? "DD/MM/YYYY" : "MM/DD/YYYY";
        } else if (token.a <= 12 && token.b <= 12) {
          var use = convention === "dmy" || convention === "mdy" ? convention : "";
          if (use) {
            valid = use === "dmy" ? token.validDmy : token.validMdy;
            var resolvedMonth = use === "dmy" ? token.b : token.a;
            var resolvedDay = use === "dmy" ? token.a : token.b;
            if (valid) {
              date = { year: token.year, month: resolvedMonth, day: resolvedDay };
            }
            format = use === "dmy" ? "DD/MM/YYYY" : "MM/DD/YYYY";
          } else {
            ambiguous = true;
            valid = token.validDmy || token.validMdy;
            format = "DD/MM/YYYY or MM/DD/YYYY";
          }
        } else {
          valid = false;
          format = "DD/MM/YYYY or MM/DD/YYYY";
        }
      } else if (valid) {
        date = { year: token.year, month: token.month, day: token.day };
      }

      cell.valid = valid;
      cell.ambiguous = ambiguous;
      cell.date = date;
      cell.format = format;
      if (format && formats.indexOf(format) === -1) {
        formats.push(format);
      }
      if (!valid) {
        invalidCount += 1;
      } else if (ambiguous) {
        ambiguousCount += 1;
      } else {
        validCount += 1;
      }
    });

    return {
      cells: cells,
      nonEmpty: nonEmpty,
      dateLikeCount: dateLikeCount,
      textLikeCount: nonEmpty - dateLikeCount,
      validCount: validCount,
      invalidCount: invalidCount,
      ambiguousCount: ambiguousCount,
      formats: formats,
      convention: convention,
      isDateColumn: nonEmpty > 0 && dateLikeCount === nonEmpty && invalidCount === 0 && ambiguousCount === 0
    };
  }

  function isDateText(value) {
    var summary = analyzeDateColumn([value]);
    return summary.isDateColumn;
  }

  function isExcelErrorToken(value) {
    return /^#(?:VALUE!|REF!|N\/A|DIV\/0!|NAME\?|NUM!|NULL!|SPILL!|CALC!|GETTING_DATA)$/.test(trimForNumericCheck(value));
  }

  function buildIngestLog(tableErrors, headers, headerRow) {
    var entries = [];
    var list = Array.isArray(tableErrors) ? tableErrors : [];
    var selected = Number(headerRow) || 1;
    var width = Array.isArray(headers) ? headers.length : 0;
    for (var index = 0; index < list.length; index += 1) {
      var cell = list[index];
      if (!cell || !Number.isInteger(cell.row) || !Number.isInteger(cell.col)) {
        continue;
      }
      if (cell.row < selected || cell.col < 0 || cell.col >= width) {
        continue;
      }
      var name = String(headers[cell.col] === null || typeof headers[cell.col] === "undefined" ? "" : headers[cell.col]).trim();
      entries.push({
        row: cell.row - selected,
        col: cell.col,
        column: name || ("Column " + (cell.col + 1)),
        before: String(cell.value === null || typeof cell.value === "undefined" ? "" : cell.value),
        after: String(cell.value === null || typeof cell.value === "undefined" ? "" : cell.value),
        reason: "error-cell"
      });
    }
    entries.sort(function (a, b) {
      return a.row - b.row || a.col - b.col;
    });
    return entries;
  }

  function syncIngestLog(state) {
    if (!state) {
      return;
    }
    state.ingestLog = buildIngestLog(state.tableErrors, state.headers, state.headerRow);
  }

  function headerCellLike(value) {
    var text = trimForNumericCheck(value);
    if (!text || text.length > 36 || /[\r\n]/.test(text)) {
      return false;
    }
    if (/\d/.test(text) || parseDateToken(text)) {
      return false;
    }
    var words = text.split(/\s+/).filter(function (word) {
      return word.length > 0;
    });
    return words.length <= 5;
  }

  function headerRowMetrics(row) {
    var cells = Array.isArray(row) ? row : [];
    var nonEmpty = 0;
    var likes = 0;
    cells.forEach(function (cell) {
      var text = trimForNumericCheck(cell);
      if (!text) {
        return;
      }
      nonEmpty += 1;
      if (headerCellLike(text)) {
        likes += 1;
      }
    });
    return {
      nonEmpty: nonEmpty,
      likes: likes,
      likeness: nonEmpty > 0 ? likes / nonEmpty : 0
    };
  }

  function detectHeaderRow(tableRows) {
    var rows = Array.isArray(tableRows) ? tableRows : [];
    var limit = Math.min(rows.length, 5);
    if (limit === 0) {
      return 1;
    }

    var metrics = [];
    for (var index = 0; index < limit; index += 1) {
      metrics.push(headerRowMetrics(rows[index]));
    }

    var bestIndex = -1;
    var bestScore = -Infinity;
    for (var candidate = 0; candidate < limit; candidate += 1) {
      var current = metrics[candidate];
      if (current.nonEmpty === 0) {
        continue;
      }
      var next = null;
      for (var nextIndex = candidate + 1; nextIndex < rows.length; nextIndex += 1) {
        var nextMetrics = nextIndex < limit ? metrics[nextIndex] : headerRowMetrics(rows[nextIndex]);
        if (nextMetrics.nonEmpty > 0) {
          next = nextMetrics;
          break;
        }
      }
      var primary = current.nonEmpty * (0.35 + 0.65 * current.likeness);
      var similarity = 0;
      var contrast = 0;
      if (next) {
        similarity = 1 - Math.abs(current.nonEmpty - next.nonEmpty) / Math.max(current.nonEmpty, next.nonEmpty);
        contrast = current.likeness - next.likeness;
      }
      var score = primary + (0.5 * contrast) + (0.2 * similarity);
      if (score > bestScore + 1e-9) {
        bestScore = score;
        bestIndex = candidate;
      }
    }

    return bestIndex >= 0 ? bestIndex + 1 : 1;
  }

  function inferTypes(headers, rows) {
    var types = [];
    for (var col = 0; col < headers.length; col += 1) {
      var values = [];
      var nonEmpty = 0;
      var allNumbers = true;

      for (var row = 0; row < rows.length; row += 1) {
        var value = rows[row][col];
        values.push(value);
        var text = trimForNumericCheck(value);
        if (text === "") {
          continue;
        }
        nonEmpty += 1;
        if (allNumbers && parseNumber(value) === null) {
          allNumbers = false;
        }
      }

      if (nonEmpty === 0) {
        types.push("empty");
      } else if (allNumbers) {
        types.push("number");
      } else {
        var dateSummary = analyzeDateColumn(values);
        types.push(dateSummary.isDateColumn ? "date" : "text");
      }
    }
    return types;
  }

  var TYPE_LABELS = Object.freeze({
    number: "Number",
    date: "Date",
    text: "Text",
    empty: "Empty"
  });

  function typeLabel(type) {
    return TYPE_LABELS[type] || "Text";
  }

  function normalizeConfidence(confidence, width) {
    var result = [];
    for (var index = 0; index < width; index += 1) {
      var value = confidence && typeof confidence[index] === "number" && isFinite(confidence[index])
        ? Math.round(confidence[index])
        : 100;
      result.push(Math.max(0, Math.min(100, value)));
    }
    return result;
  }

  function capRows(rows, notices) {
    if (rows.length > MAX_ROWS) {
      notices.push(
        "Only the first " + formatCount(MAX_ROWS) + " rows were imported (" +
        formatCount(rows.length) + " data rows found). The rest were left out to keep the browser responsive."
      );
      return rows.slice(0, MAX_ROWS);
    }
    return rows;
  }

  function applyDataset(dataset) {
    var notices = Array.isArray(dataset.notices) ? dataset.notices.slice() : [];
    var hasTableRows = Array.isArray(dataset.tableRows) && dataset.tableRows.length > 0;
    var tableRows;
    if (hasTableRows) {
      tableRows = tableRowsFromRows(dataset.tableRows);
    } else {
      var fallbackHeaders = (dataset.headers || []).map(cellToString);
      var fallbackRows = (dataset.rows || []).map(function (row) {
        return (Array.isArray(row) ? row : [row]).map(cellToString);
      });
      tableRows = tableRowsFromRows([fallbackHeaders].concat(fallbackRows));
    }
    if (!tableRows.length || tableRows[0].length === 0) {
      throw new ExtractionError("No table columns were found in that file.");
    }

    var selectedHeaderRow = Number(dataset.headerRow);
    if (!Number.isInteger(selectedHeaderRow) || selectedHeaderRow < 1 || selectedHeaderRow > tableRows.length) {
      selectedHeaderRow = hasTableRows ? detectHeaderRow(tableRows) : 1;
    }
    selectedHeaderRow = Math.max(1, Math.min(5, tableRows.length, selectedHeaderRow));

    var headers = tableRows[selectedHeaderRow - 1].slice();
    var width = tableRows[0].length;
    var rawRows = tableRows.slice(selectedHeaderRow).map(function (row) {
      return row.slice(0, width);
    });
    var uncappedCount = rawRows.length;
    if (uncappedCount > MAX_ROWS) {
      notices.push(
        "Only the first " + formatCount(MAX_ROWS) + " rows were imported (" +
        formatCount(uncappedCount) + " data rows found). The rest were left out to keep the browser responsive."
      );
      rawRows = rawRows.slice(0, MAX_ROWS);
    }

    var keptTableRows = tableRows.slice(0, selectedHeaderRow + rawRows.length).map(function (row) {
      return row.slice(0, width);
    });
    var confidence = normalizeConfidence(dataset.confidence, width);
    var state = stateApi.resetState();

    state.source = {
      fileName: String(dataset.fileName || "Untitled"),
      fileType: String(dataset.fileType || ""),
      size: Number(dataset.size) || 0
    };
    state.tableRows = keptTableRows;
    state.headerRow = selectedHeaderRow;
    state.raw = {
      headers: headers.slice(),
      rows: rawRows.map(function (row) {
        return row.slice();
      }),
      confidence: confidence.slice()
    };
    state.headers = headers.slice();
    state.rows = rawRows.map(function (row) {
      return row.slice();
    });
    state.types = inferTypes(state.headers, state.rows);
    var tableErrors = [];
    if (Array.isArray(dataset.errorCells)) {
      dataset.errorCells.forEach(function (cell) {
        if (!cell || !Number.isInteger(cell.row) || !Number.isInteger(cell.col)) {
          return;
        }
        if (cell.row < 0 || cell.row >= keptTableRows.length || cell.col < 0 || cell.col >= width) {
          return;
        }
        tableErrors.push({
          row: cell.row,
          col: cell.col,
          value: cellToString(cell.value)
        });
      });
    }
    state.tableErrors = tableErrors;
    state.ingestLog = buildIngestLog(tableErrors, state.headers, selectedHeaderRow);

    stateApi.unlockStage("extract");
    stateApi.enterStage("extract");

    return {
      state: state,
      info: {
        fileName: state.source.fileName,
        fileType: state.source.fileType,
        size: state.source.size,
        notices: notices,
        sheetName: dataset.sheetName || "",
        sheetCount: dataset.sheetCount || 0,
        pages: dataset.pages || 0,
        pagesWithoutText: dataset.pagesWithoutText || 0,
        engine: dataset.engine || ""
      }
    };
  }

  function detectKind(fileName, mime) {
    var name = String(fileName || "");
    var dot = name.lastIndexOf(".");
    var extension = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
    if (Object.prototype.hasOwnProperty.call(EXTENSION_MAP, extension)) {
      return EXTENSION_MAP[extension];
    }
    var type = String(mime || "").toLowerCase();
    if (Object.prototype.hasOwnProperty.call(MIME_MAP, type)) {
      return MIME_MAP[type];
    }
    return null;
  }

  function ensurePapa() {
    if (!window.Papa || typeof window.Papa.parse !== "function") {
      throw new ExtractionError(
        "The CSV parser (PapaParse) didn’t load. Check your internet connection, reload the page, and try again."
      );
    }
  }

  function ensureXlsx() {
    if (!window.XLSX || typeof window.XLSX.read !== "function" || !window.XLSX.utils) {
      throw new ExtractionError(
        "The spreadsheet parser (SheetJS) didn’t load. Check your internet connection, reload the page, and try again."
      );
    }
  }

  function ensurePdf() {
    if (!namespace.pdfExtract || typeof namespace.pdfExtract.extractPdf !== "function" || !window.pdfjsLib) {
      throw new ExtractionError(
        "The PDF parser (pdf.js) didn’t load. Check your internet connection, reload the page, and try again."
      );
    }
  }

  function ensureDocx() {
    if (!namespace.docxExtract || typeof namespace.docxExtract.extractDocx !== "function" || !window.mammoth) {
      throw new ExtractionError(
        "The DOCX parser (mammoth) didn’t load. Check your internet connection, reload the page, and try again."
      );
    }
  }

  var DELIMITER_CANDIDATES = {
    TSV: ["\t", ",", ";", "|"],
    CSV: [",", "\t", ";", "|"],
    TXT: [",", "\t", ";", "|"]
  };

  function chooseDelimiter(source, fileType) {
    ensurePapa();

    var candidates = DELIMITER_CANDIDATES[fileType] || DELIMITER_CANDIDATES.CSV;
    var sample = source.length > 65536 ? source.slice(0, 65536) : source;
    var best = null;

    for (var index = 0; index < candidates.length; index += 1) {
      var delimiter = candidates[index];
      var parsed;
      try {
        parsed = window.Papa.parse(sample, {
          delimiter: delimiter,
          skipEmptyLines: false,
          dynamicTyping: false,
          comments: false,
          preview: 25
        });
      } catch (error) {
        continue;
      }

      var rows = parsed && Array.isArray(parsed.data) ? parsed.data : [];
      var start = 0;
      var end = rows.length;
      while (start < end && isBlankRow(rows[start])) {
        start += 1;
      }
      while (end > start && isBlankRow(rows[end - 1])) {
        end -= 1;
      }
      rows = rows.slice(start, end);
      if (!rows.length) {
        continue;
      }

      var counts = {};
      var dominant = 0;
      var dominantCount = 0;
      for (var rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
        var width = rows[rowIndex].length;
        if (width <= 1) {
          continue;
        }
        counts[width] = (counts[width] || 0) + 1;
        if (counts[width] > dominantCount) {
          dominant = width;
          dominantCount = counts[width];
        }
      }

      if (dominant === 0) {
        continue;
      }

      var ratio = dominantCount / rows.length;
      if (ratio < 0.5) {
        continue;
      }

      if (fileType === "TSV" && index === 0) {
        return delimiter;
      }

      var score = (dominant * 1000) + Math.round(ratio * 100) + dominantCount;
      if (!best || score > best.score) {
        best = { delimiter: delimiter, score: score };
      }
    }

    return best ? best.delimiter : ",";
  }

  function bufferStartsWith(buffer, signatures) {
    var bytes = new Uint8Array(buffer);
    for (var s = 0; s < signatures.length; s += 1) {
      var signature = signatures[s];
      if (bytes.length < signature.length) {
        continue;
      }
      var matches = true;
      for (var index = 0; index < signature.length; index += 1) {
        if (bytes[index] !== signature[index]) {
          matches = false;
          break;
        }
      }
      if (matches) {
        return true;
      }
    }
    return false;
  }

  function hasSpreadsheetSignature(buffer, fileType) {
    if (fileType === "XLS") {
      return bufferStartsWith(buffer, [[0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]]);
    }
    return bufferStartsWith(buffer, [
      [0x50, 0x4B, 0x03, 0x04],
      [0x50, 0x4B, 0x05, 0x06],
      [0x50, 0x4B, 0x07, 0x08]
    ]);
  }

  function parseDelimited(text, meta) {
    ensurePapa();

    var source = String(text === null || typeof text === "undefined" ? "" : text).replace(/^\uFEFF/, "");
    if (!source.trim()) {
      throw new ExtractionError("That " + meta.fileType + " file is empty — there’s nothing to extract.");
    }

    var delimiter = chooseDelimiter(source, meta.fileType);
    var parsed;
    try {
      parsed = window.Papa.parse(source, {
        delimiter: delimiter,
        skipEmptyLines: false,
        dynamicTyping: false,
        comments: false
      });
    } catch (error) {
      throw new ExtractionError(
        "We couldn’t parse that " + meta.fileType + " file. It may be malformed or use an unsupported encoding."
      );
    }

    var rows = parsed && Array.isArray(parsed.data) ? parsed.data : [];
    var tableRows = tableRowsFromRows(rows);
    if (!tableRows.length) {
      throw new ExtractionError("No readable rows were found in that " + meta.fileType + " file.");
    }

    var notices = [];
    var errors = parsed && Array.isArray(parsed.errors) ? parsed.errors : [];
    if (errors.length) {
      var details = [];
      for (var index = 0; index < errors.length && index < 2; index += 1) {
        var issue = errors[index] || {};
        var where = typeof issue.row === "number" ? " (row " + (issue.row + 1) + ")" : "";
        details.push((issue.message || issue.code || "Parse issue") + where);
      }
      notices.push(
        "The CSV parser reported " + errors.length + (errors.length === 1 ? " warning" : " warnings") +
        ": " + details.join("; ") + ". Check the affected values in the grid."
      );
    }

    return {
      fileName: meta.fileName,
      fileType: meta.fileType,
      size: meta.size,
      tableRows: tableRows,
      confidence: null,
      notices: notices,
      engine: "papaparse"
    };
  }

  var EXCEL_ERROR_CODES = {
    0: "#NULL!",
    7: "#DIV/0!",
    15: "#VALUE!",
    23: "#REF!",
    29: "#NAME?",
    36: "#NUM!",
    42: "#N/A",
    43: "#GETTING_DATA"
  };

  function errorTokenFromCell(cell) {
    if (!cell) {
      return "";
    }
    if (typeof cell.v === "number" && Object.prototype.hasOwnProperty.call(EXCEL_ERROR_CODES, cell.v)) {
      return EXCEL_ERROR_CODES[cell.v];
    }
    if (typeof cell.v === "string" && isExcelErrorToken(cell.v)) {
      return cell.v;
    }
    if (typeof cell.w === "string" && isExcelErrorToken(cell.w)) {
      return cell.w;
    }
    if (typeof cell.w === "string" && cell.w.length > 1 && cell.w.charAt(0) === "#" && cell.w !== "#undefined") {
      return cell.w;
    }
    if (typeof cell.v === "string" && cell.v && cell.v !== "undefined") {
      return cell.v;
    }
    return "#N/A";
  }

  function cellRawValue(cell) {
    if (!cell || cell.t === "z") {
      return "";
    }
    if (cell.t === "e") {
      return errorTokenFromCell(cell);
    }
    if (cell.t === "d") {
      return cell.v instanceof Date && !isNaN(cell.v.getTime()) ? new Date(cell.v.getTime()) : "";
    }
    if (cell.t === "n") {
      return typeof cell.v === "number" && isFinite(cell.v) ? cell.v : "";
    }
    if (cell.t === "b") {
      return Boolean(cell.v);
    }
    if (cell.t === "s" || cell.t === "str") {
      return cell.v === null || typeof cell.v === "undefined" ? "" : String(cell.v);
    }
    return cell.v === null || typeof cell.v === "undefined" ? "" : cell.v;
  }

  function extractSheetContent(sheet) {
    var empty = { tableRows: [], errorCells: [], formulaNotices: [] };
    if (!sheet || !sheet["!ref"] || !window.XLSX || !window.XLSX.utils) {
      return empty;
    }
    var xlsxUtils = window.XLSX.utils;
    var range;
    try {
      range = xlsxUtils.decode_range(sheet["!ref"]);
    } catch (error) {
      return empty;
    }

    var matrix = [];
    var errors = [];
    var formulaNotices = [];
    for (var r = range.s.r; r <= range.e.r; r += 1) {
      var row = [];
      for (var c = range.s.c; c <= range.e.c; c += 1) {
        var cell = sheet[xlsxUtils.encode_cell({ r: r, c: c })];
        row.push(cellRawValue(cell));
        if (cell && cell.f) {
          formulaNotices.push("formula-value: " + cellToString(cellRawValue(cell)) + " (cached, formula not preserved)");
        }
        if (cell && cell.t === "e") {
          errors.push({ rawRow: r - range.s.r, col: c - range.s.c, value: errorTokenFromCell(cell) });
        }
      }
      matrix.push(row);
    }

    var start = 0;
    var end = matrix.length;
    while (start < end && isBlankRow(matrix[start])) {
      start += 1;
    }
    while (end > start && isBlankRow(matrix[end - 1])) {
      end -= 1;
    }
    var kept = matrix.slice(start, end);
    var tableRows = tableRowsFromRows(kept);
    if (!tableRows.length) {
      return { tableRows: [], errorCells: [], formulaNotices: formulaNotices };
    }
    var width = tableRows[0].length;
    var errorCells = errors.filter(function (item) {
      return item.rawRow >= start && item.rawRow < end && item.col >= 0 && item.col < width;
    }).map(function (item) {
      return {
        row: item.rawRow - start,
        col: item.col,
        value: item.value
      };
    });
    return { tableRows: tableRows, errorCells: errorCells, formulaNotices: formulaNotices };
  }

  function parseWorkbook(buffer, meta) {
    ensureXlsx();

    if (!buffer || !hasSpreadsheetSignature(buffer, meta.fileType)) {
      throw new ExtractionError(
        "We couldn’t read that spreadsheet. It may be damaged, password-protected, or not a real " + meta.fileType + " file."
      );
    }

    var workbook;
    try {
      workbook = window.XLSX.read(new Uint8Array(buffer), {
        type: "array",
        cellDates: true,
        cellNF: false,
        cellText: false
      });
    } catch (error) {
      throw new ExtractionError(
        "We couldn’t read that spreadsheet. It may be damaged, password-protected, or not a real " + meta.fileType + " file."
      );
    }

    var names = workbook && Array.isArray(workbook.SheetNames) ? workbook.SheetNames : [];
    if (!names.length) {
      throw new ExtractionError("That workbook doesn’t contain any sheets.");
    }

    var chosenIndex = -1;
    var chosen = null;
    var chosenContent = null;
    for (var index = 0; index < names.length; index += 1) {
      var sheetName = names[index];
      var sheet = workbook.Sheets[sheetName];
      if (!sheet) {
        continue;
      }
      var content;
      try {
        content = extractSheetContent(sheet);
      } catch (error) {
        continue;
      }
      if (content.tableRows.length > 0) {
        chosenIndex = index;
        chosen = sheetName;
        chosenContent = content;
        break;
      }
    }

    if (!chosenContent) {
      throw new ExtractionError("Every sheet in that workbook is empty — there’s nothing to extract.");
    }

    var notices = [];
    if (names.length > 1) {
      notices.push("Used the first non-empty sheet, “" + chosen + "”, of " + names.length + " sheets.");
    }
    chosenContent.formulaNotices.forEach(function (notice) {
      notices.push(notice);
    });
    for (var sheetIndex = 0; sheetIndex < names.length; sheetIndex += 1) {
      if (sheetIndex === chosenIndex) {
        continue;
      }
      var extraName = names[sheetIndex];
      var extraSheet = workbook.Sheets[extraName];
      if (!extraSheet) {
        continue;
      }
      var extraContent;
      try {
        extraContent = extractSheetContent(extraSheet);
      } catch (error) {
        continue;
      }
      notices.push("extra-sheet: " + extraName + " (" + extraContent.tableRows.length + " rows, skipped)");
    }

    return {
      fileName: meta.fileName,
      fileType: meta.fileType,
      size: meta.size,
      tableRows: chosenContent.tableRows,
      errorCells: chosenContent.errorCells,
      confidence: null,
      notices: notices,
      sheetName: chosen,
      sheetCount: names.length,
      engine: "sheetjs"
    };
  }

  async function loadFile(file) {
    if (!file || typeof file !== "object") {
      throw new ExtractionError("No file was selected.");
    }

    var fileName = String(file.name || "Untitled");
    var size = Number(file.size) || 0;

    if (size > MAX_FILE_BYTES) {
      throw new ExtractionError(
        fileName + " is " + formatBytes(size) + ". The limit is 10 MB — split the file or remove embedded images and try again."
      );
    }
    if (size === 0) {
      throw new ExtractionError("That file is empty (0 bytes).");
    }

    var kind = detectKind(fileName, file.type || "");
    if (!kind) {
      throw new ExtractionError("Unsupported file type. Choose a CSV, XLSX, PDF, DOCX, or TXT file.");
    }

    var meta = { fileName: fileName, fileType: kind.fileType, size: size };
    var dataset;

    try {
      if (kind.reader === "delimited") {
        ensurePapa();
        var text = await file.text();
        dataset = parseDelimited(text, meta);
      } else if (kind.reader === "excel") {
        ensureXlsx();
        var excelBuffer = await file.arrayBuffer();
        dataset = parseWorkbook(excelBuffer, meta);
      } else if (kind.reader === "pdf") {
        ensurePdf();
        var pdfBuffer = await file.arrayBuffer();
        var pdfResult = await namespace.pdfExtract.extractPdf(new Uint8Array(pdfBuffer));
        dataset = {
          fileName: meta.fileName,
          fileType: meta.fileType,
          size: meta.size,
          headers: pdfResult.headers,
          rows: pdfResult.rows,
          confidence: pdfResult.confidence,
          notices: pdfResult.notices || [],
          pages: pdfResult.pages || 0,
          pagesWithoutText: pdfResult.pagesWithoutText || 0,
          engine: "pdf.js"
        };
      } else if (kind.reader === "docx") {
        ensureDocx();
        var docxBuffer = await file.arrayBuffer();
        var docxResult = await namespace.docxExtract.extractDocx(docxBuffer);
        dataset = {
          fileName: meta.fileName,
          fileType: meta.fileType,
          size: meta.size,
          headers: docxResult.headers,
          rows: docxResult.rows,
          confidence: docxResult.confidence,
          notices: docxResult.notices || [],
          engine: "mammoth"
        };
      } else {
        throw new ExtractionError("Unsupported file type.");
      }
    } catch (error) {
      if (isFriendly(error)) {
        throw error;
      }
      throw new ExtractionError(
        "We couldn’t read that " + kind.fileType + " file. It may be damaged or not a real " + kind.fileType + " file."
      );
    }

    return applyDataset(dataset);
  }

  function loadDemo() {
    var size = typeof TextEncoder === "function"
      ? new TextEncoder().encode(DEMO_CSV).length
      : DEMO_CSV.length;
    var dataset = parseDelimited(DEMO_CSV, {
      fileName: DEMO_FILENAME,
      fileType: "CSV",
      size: size
    });
    dataset.notices.unshift(
      "Built-in demo: 10 data rows before cleaning. The Total column has two deliberate errors — Ishaan (12 × 60 = 720, recorded as 780) and the second Sara (8 × 75 = 600, recorded as 650). Case, word-number, and blank-cell messes are intentional too."
    );
    return applyDataset(dataset);
  }

  function refreshTypes(state) {
    state.types = inferTypes(state.headers, state.rows);
    return state.types;
  }

  function setHeaderRow(state, rowNumber) {
    if (!state || !Array.isArray(state.tableRows) || !state.tableRows.length) {
      return false;
    }
    var selected = Number(rowNumber);
    if (!Number.isInteger(selected) || selected < 1 || selected > Math.min(5, state.tableRows.length)) {
      return false;
    }
    var sourceTable = state.tableRows;
    var headers = sourceTable[selected - 1].slice();
    var rows = sourceTable.slice(selected).map(function (row) {
      return row.slice(0, headers.length);
    });
    if (rows.length > MAX_ROWS) {
      rows = rows.slice(0, MAX_ROWS);
    }
    var confidence = normalizeConfidence(state.raw && state.raw.confidence, headers.length);
    state.headerRow = selected;
    state.headers = headers;
    state.rows = rows;
    state.raw.headers = headers.slice();
    state.raw.rows = rows.map(function (row) {
      return row.slice();
    });
    state.raw.confidence = confidence;
    state.types = inferTypes(state.headers, state.rows);
    state.titleCaseOverrides = {};
    syncIngestLog(state);
    return true;
  }

  function setHeader(state, col, value) {
    if (!state || !Array.isArray(state.headers) || col < 0 || col >= state.headers.length) {
      return false;
    }
    state.headers[col] = String(value === null || typeof value === "undefined" ? "" : value);
    if (state.titleCaseOverrides && typeof state.titleCaseOverrides === "object") {
      delete state.titleCaseOverrides[col];
    }
    if (Array.isArray(state.ingestLog)) {
      var label = state.headers[col].trim() || ("Column " + (col + 1));
      state.ingestLog.forEach(function (entry) {
        if (entry && entry.col === col) {
          entry.column = label;
        }
      });
    }
    return true;
  }

  function setCell(state, row, col, value) {
    if (!state || !Array.isArray(state.rows) || !state.rows[row] || col < 0 || col >= state.headers.length) {
      return false;
    }
    var text = String(value === null || typeof value === "undefined" ? "" : value);
    state.rows[row][col] = text;
    if (!Array.isArray(state.tableErrors)) {
      state.tableErrors = [];
    }
    var tableRow = row + (Number(state.headerRow) || 1);
    var existingIndex = -1;
    for (var index = 0; index < state.tableErrors.length; index += 1) {
      var item = state.tableErrors[index];
      if (item && item.row === tableRow && item.col === col) {
        existingIndex = index;
        break;
      }
    }
    if (isExcelErrorToken(text)) {
      if (existingIndex >= 0) {
        state.tableErrors[existingIndex].value = text;
      } else {
        state.tableErrors.push({ row: tableRow, col: col, value: text });
      }
    } else if (existingIndex >= 0) {
      state.tableErrors.splice(existingIndex, 1);
    }
    refreshTypes(state);
    syncIngestLog(state);
    return true;
  }

  function addRow(state) {
    if (!state || !Array.isArray(state.headers) || state.headers.length === 0) {
      return -1;
    }
    var row = [];
    for (var index = 0; index < state.headers.length; index += 1) {
      row.push("");
    }
    state.rows.push(row);
    refreshTypes(state);
    return state.rows.length - 1;
  }

  function removeRow(state, rowIndex) {
    if (!state || !Array.isArray(state.rows) || rowIndex < 0 || rowIndex >= state.rows.length) {
      return false;
    }
    state.rows.splice(rowIndex, 1);
    if (Array.isArray(state.tableErrors)) {
      var removedTableRow = rowIndex + (Number(state.headerRow) || 1);
      var remainingErrors = [];
      state.tableErrors.forEach(function (cell) {
        if (!cell) {
          return;
        }
        if (cell.row === removedTableRow) {
          return;
        }
        remainingErrors.push(cell.row > removedTableRow
          ? { row: cell.row - 1, col: cell.col, value: cell.value }
          : cell);
      });
      state.tableErrors = remainingErrors;
    }
    refreshTypes(state);
    syncIngestLog(state);
    return true;
  }

  namespace.ingest = Object.freeze({
    MAX_FILE_BYTES: MAX_FILE_BYTES,
    MAX_ROWS: MAX_ROWS,
    MAX_PDF_PAGES: MAX_PDF_PAGES,
    DEMO_FILENAME: DEMO_FILENAME,
    loadFile: loadFile,
    loadDemo: loadDemo,
    applyDataset: applyDataset,
    detectHeaderRow: detectHeaderRow,
    tableRowsFromRows: tableRowsFromRows,
    inferTypes: inferTypes,
    typeLabel: typeLabel,
    parseNumber: parseNumber,
    isDateText: isDateText,
    parseDateToken: parseDateToken,
    analyzeDateColumn: analyzeDateColumn,
    setHeader: setHeader,
    setHeaderRow: setHeaderRow,
    setCell: setCell,
    addRow: addRow,
    removeRow: removeRow,
    refreshTypes: refreshTypes,
    formatBytes: formatBytes,
    isExcelErrorToken: isExcelErrorToken
  });
})();
