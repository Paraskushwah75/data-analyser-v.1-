(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};

  function textOf(value) {
    return value === null || typeof value === "undefined" ? "" : String(value);
  }

  var EXPORT_CURRENCY_PREFIX = /^(?:[$€£₹¥]|USD|EUR|GBP|INR)\s*/i;
  var EXPORT_NUMBER_PATTERN = /^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)$/;

  function neutralizeFormula(value) {
    var text = textOf(value);
    if (/^\s*[=+\-@]/.test(text) || /^[\t\r]/.test(text)) {
      return "'" + text;
    }
    return text;
  }

  function parsePlainNumber(value) {
    var text = textOf(value).trim();
    if (!text) {
      return null;
    }
    var ingest = namespace.ingest;
    if (ingest && typeof ingest.parseNumber === "function") {
      return ingest.parseNumber(text);
    }
    var stripped = text.replace(EXPORT_CURRENCY_PREFIX, "");
    if (!EXPORT_NUMBER_PATTERN.test(stripped)) {
      return null;
    }
    var numeric = Number(stripped.replace(/,/g, ""));
    return isFinite(numeric) ? numeric : null;
  }

  function isDateLikeText(value) {
    var ingest = namespace.ingest;
    return Boolean(ingest && typeof ingest.isDateText === "function" && ingest.isDateText(textOf(value)));
  }

  function guardXlsxText(value) {
    var text = textOf(value);
    var trimmed = text.trim();
    if (!trimmed || !/^[=+\-@]/.test(trimmed)) {
      return text;
    }
    if (parsePlainNumber(trimmed) !== null || isDateLikeText(trimmed)) {
      return text;
    }
    return "'" + text;
  }

  function parseXlsxNumber(value) {
    var text = textOf(value).trim();
    if (!text || /[A-Za-z]/.test(text)) {
      return null;
    }
    var numeric = parsePlainNumber(text);
    if (numeric === null) {
      return null;
    }
    var core = text
      .replace(/^[$€£₹¥]\s*/, "")
      .replace(/^[+-]\s*/, "")
      .replace(/,/g, "");
    if (/^0\d/.test(core)) {
      return null;
    }
    return numeric;
  }

  function csvCell(value) {
    var safe = guardXlsxText(value);
    if (/[",\r\n]/.test(safe)) {
      return '"' + safe.replace(/"/g, '""') + '"';
    }
    return safe;
  }

  function matrixToCsv(matrix) {
    return matrix.map(function (row) {
      return row.map(csvCell).join(",");
    }).join("\r\n") + "\r\n";
  }

  function safeMatrixRows(state) {
    return (Array.isArray(state && state.rows) ? state.rows : []).map(function (row) {
      return (Array.isArray(row) ? row : []).map(textOf);
    });
  }

  function buildCleanedCsv(state) {
    var headers = (Array.isArray(state && state.headers) ? state.headers : []).map(textOf);
    if (!headers.length) {
      return "";
    }
    return matrixToCsv([headers].concat(safeMatrixRows(state)));
  }

  function buildChangeLogCsv(state) {
    var entries = Array.isArray(state && state.log) ? state.log : [];
    var rows = [["row", "col", "column", "before", "after", "reason"]];
    entries.forEach(function (entry) {
      rows.push([
        textOf(entry.row),
        textOf(entry.col),
        textOf(entry.column),
        textOf(entry.before),
        textOf(entry.after),
        textOf(entry.reason)
      ]);
    });
    return matrixToCsv(rows);
  }

  function copyRemovedRows(entries) {
    return (Array.isArray(entries) ? entries : []).map(function (entry) {
      return {
        row: entry.row,
        values: (Array.isArray(entry.values) ? entry.values : []).map(textOf),
        reason: textOf(entry.reason),
        duplicateOf: typeof entry.duplicateOf === "number" ? entry.duplicateOf : null
      };
    });
  }

  function copyRemovedCols(entries) {
    return (Array.isArray(entries) ? entries : []).map(function (entry) {
      return {
        col: entry.col,
        column: textOf(entry.column),
        values: (Array.isArray(entry.values) ? entry.values : []).map(textOf)
      };
    });
  }

  function copyReport(report) {
    var source = report || {};
    return {
      removedDupes: Number(source.removedDupes) || 0,
      removedEmptyRows: Number(source.removedEmptyRows) || 0,
      removedEmptyCols: Number(source.removedEmptyCols) || 0,
      filled: Number(source.filled) || 0,
      trimmed: Number(source.trimmed) || 0,
      normalized: Number(source.normalized) || 0,
      wordsConverted: Number(source.wordsConverted) || 0
    };
  }

  function buildJsonBundle(state) {
    var source = (state && state.source) || {};
    var headers = (Array.isArray(state && state.headers) ? state.headers : []).map(textOf);
    var types = (Array.isArray(state && state.types) ? state.types : []).map(textOf);
    var entries = Array.isArray(state && state.log) ? state.log : [];
    var changeLog = entries.map(function (entry) {
      return {
        row: entry.row,
        col: entry.col,
        column: textOf(entry.column),
        before: textOf(entry.before),
        after: textOf(entry.after),
        reason: textOf(entry.reason)
      };
    });
    var chart = state && state.chart
      ? {
        type: textOf(state.chart.type),
        labelCol: state.chart.labelCol,
        valueCol: state.chart.valueCol,
        labelColumn: textOf(state.chart.labelColumn),
        valueColumn: textOf(state.chart.valueColumn)
      }
      : null;
    var payload = {
      source: {
        fileName: textOf(source.fileName),
        fileType: textOf(source.fileType),
        size: Number(source.size) || 0
      },
      headers: headers,
      rows: safeMatrixRows(state),
      types: types,
      report: copyReport(state && state.report),
      changeLog: changeLog,
      removedRows: copyRemovedRows(state && state.removedRows),
      removedCols: copyRemovedCols(state && state.removedCols),
      chart: chart
    };
    return JSON.stringify(payload, null, 2) + "\n";
  }

  function suggestBaseName(fileName) {
    var base = textOf(fileName).replace(/\.[^.\/\\]+$/, "");
    base = base.replace(/[<>:"\/\\|?*\u0000-\u001f]/g, "-").replace(/\s+/g, " ").trim();
    base = base.replace(/\.{2,}/g, ".").replace(/^[.\-\s]+|[.\-\s]+$/g, "");
    return base || "messy-data";
  }

  function downloadBlob(filename, blob) {
    if (typeof document === "undefined" || typeof Blob === "undefined" ||
        typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
      throw new Error("This browser can’t create downloads.");
    }
    var objectUrl = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      document.body.removeChild(link);
      window.setTimeout(function () {
        URL.revokeObjectURL(objectUrl);
      }, 1000);
    }
  }

  function downloadText(filename, mimeType, content) {
    downloadBlob(filename, new Blob([content], { type: mimeType }));
  }

  function requireXlsx() {
    var xlsx = typeof window !== "undefined" ? window.XLSX : null;
    if (!xlsx || !xlsx.utils || typeof xlsx.write !== "function" ||
        typeof xlsx.utils.book_new !== "function" || typeof xlsx.utils.book_append_sheet !== "function") {
      throw new Error("Excel export needs the pinned SheetJS library from cdnjs. Check your connection and reload to download the workbook.");
    }
    return xlsx;
  }

  function buildXlsxSheet(xlsx, matrix, columnTypes, textOnly) {
    var rows = (Array.isArray(matrix) ? matrix : []).map(function (row) {
      return (Array.isArray(row) ? row : []).map(textOf);
    });
    var types = Array.isArray(columnTypes) ? columnTypes : [];
    var maxCols = 0;
    rows.forEach(function (row) {
      if (row.length > maxCols) {
        maxCols = row.length;
      }
    });
    var sheet = {};
    if (!rows.length || maxCols === 0) {
      sheet["!ref"] = "A1";
      return sheet;
    }

    var columnModes = [];
    var dateColumns = {};
    if (!textOnly && rows.length > 1) {
      var ingest = namespace.ingest;
      var dataRows = rows.slice(1);
      for (var dc = 0; dc < maxCols; dc += 1) {
        var declared = dc < types.length ? types[dc] : "";
        if (declared === "number") {
          columnModes.push("number");
        } else if (declared === "date") {
          columnModes.push("date");
          if (ingest && typeof ingest.analyzeDateColumn === "function") {
            dateColumns[dc] = ingest.analyzeDateColumn(dataRows.map(function (row) {
              return row[dc];
            }));
          }
        } else if (declared === "text") {
          // Mixed text columns (for example a number column interrupted by a
          // "Subtotal" row) stay "text" at the column level. Type their cells
          // individually when numbers or valid dates are the strict majority.
          var values = dataRows.map(function (row) {
            return row[dc];
          });
          var nonEmpty = 0;
          var numericCount = 0;
          for (var vi = 0; vi < values.length; vi += 1) {
            if (textOf(values[vi]).trim() === "") {
              continue;
            }
            nonEmpty += 1;
            if (parseXlsxNumber(values[vi]) !== null) {
              numericCount += 1;
            }
          }
          if (nonEmpty > 0 && numericCount * 2 > nonEmpty) {
            columnModes.push("number");
          } else {
            var summary = ingest && typeof ingest.analyzeDateColumn === "function"
              ? ingest.analyzeDateColumn(values)
              : null;
            if (summary && summary.nonEmpty > 0 && summary.validCount * 2 > summary.nonEmpty) {
              columnModes.push("date");
              dateColumns[dc] = summary;
            } else {
              columnModes.push("text");
            }
          }
        } else {
          columnModes.push("text");
        }
      }
    }

    var widths = [];
    for (var c = 0; c < maxCols; c += 1) {
      widths.push(8);
    }
    rows.forEach(function (row, r) {
      for (var col = 0; col < maxCols; col += 1) {
        var raw = typeof row[col] === "undefined" ? "" : row[col];
        var cell = null;
        var isDataRow = !textOnly && r > 0;
        if (isDataRow) {
          var mode = columnModes[col] || "text";
          if (mode === "number") {
            var numeric = parseXlsxNumber(raw);
            if (numeric !== null) {
              cell = { t: "n", v: numeric };
            }
          } else if (mode === "date" && dateColumns[col]) {
            var info = dateColumns[col].cells[r - 1];
            if (info && !info.empty && info.valid && !info.ambiguous && info.date) {
              cell = {
                t: "d",
                v: new Date(info.date.year, info.date.month - 1, info.date.day),
                z: "yyyy-mm-dd"
              };
            }
          }
        }
        if (!cell) {
          cell = { t: "s", v: guardXlsxText(raw) };
        }
        sheet[xlsx.utils.encode_cell({ r: r, c: col })] = cell;
        var widthText = cell.t === "d" ? "yyyy-mm-dd" : String(cell.v);
        if (widthText.length + 2 > widths[col]) {
          widths[col] = widthText.length + 2;
        }
      }
    });
    sheet["!ref"] = xlsx.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: rows.length - 1, c: maxCols - 1 }
    });
    sheet["!cols"] = widths.map(function (width) {
      return { wch: Math.max(10, Math.min(48, width)) };
    });
    return sheet;
  }

  function buildExcelWorkbook(state) {
    var xlsx = requireXlsx();
    var headers = (Array.isArray(state && state.headers) ? state.headers : []).map(textOf);
    var types = Array.isArray(state && state.types) ? state.types.slice() : [];
    var cleanedRows = [headers].concat(safeMatrixRows(state));
    var changeRows = [["row", "column", "before", "after", "reason"]];
    var entries = Array.isArray(state && state.log) ? state.log : [];
    entries.forEach(function (entry) {
      changeRows.push([
        textOf(entry.row),
        textOf(entry.column),
        textOf(entry.before),
        textOf(entry.after),
        textOf(entry.reason)
      ]);
    });
    var workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, buildXlsxSheet(xlsx, cleanedRows, types, false), "Cleaned Data");
    xlsx.utils.book_append_sheet(workbook, buildXlsxSheet(xlsx, changeRows, null, true), "Change Log");
    return workbook;
  }

  function buildXlsxBytes(state) {
    var xlsx = requireXlsx();
    var workbook = buildExcelWorkbook(state);
    return xlsx.write(workbook, { bookType: "xlsx", type: "array" });
  }

  function exportCleanedXlsx(state) {
    var filename = suggestBaseName(state && state.source && state.source.fileName) + "-cleaned.xlsx";
    var content = buildXlsxBytes(state);
    var blob = new Blob([content], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    });
    downloadBlob(filename, blob);
    return { filename: filename, content: content, blob: blob };
  }

  function exportCleanedCsv(state) {
    var filename = suggestBaseName(state && state.source && state.source.fileName) + "-cleaned.csv";
    var content = buildCleanedCsv(state);
    downloadText(filename, "text/csv;charset=utf-8", content);
    return { filename: filename, content: content };
  }

  function exportJsonBundle(state) {
    var filename = suggestBaseName(state && state.source && state.source.fileName) + "-bundle.json";
    var content = buildJsonBundle(state);
    downloadText(filename, "application/json;charset=utf-8", content);
    return { filename: filename, content: content };
  }

  function exportChangeLogCsv(state) {
    var filename = suggestBaseName(state && state.source && state.source.fileName) + "-change-log.csv";
    var content = buildChangeLogCsv(state);
    downloadText(filename, "text/csv;charset=utf-8", content);
    return { filename: filename, content: content };
  }

  namespace.exporter = Object.freeze({
    neutralizeFormula: neutralizeFormula,
    guardXlsxText: guardXlsxText,
    parseXlsxNumber: parseXlsxNumber,
    csvCell: csvCell,
    buildCleanedCsv: buildCleanedCsv,
    buildChangeLogCsv: buildChangeLogCsv,
    buildJsonBundle: buildJsonBundle,
    suggestBaseName: suggestBaseName,
    downloadBlob: downloadBlob,
    downloadText: downloadText,
    buildExcelWorkbook: buildExcelWorkbook,
    buildXlsxBytes: buildXlsxBytes,
    exportCleanedCsv: exportCleanedCsv,
    exportJsonBundle: exportJsonBundle,
    exportChangeLogCsv: exportChangeLogCsv,
    exportCleanedXlsx: exportCleanedXlsx
  });
})();
