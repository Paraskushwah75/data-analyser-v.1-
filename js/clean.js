(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};
  var ingest = namespace.ingest;

  var REASONS = Object.freeze({
    TRIM: "trim",
    WORD: "word-to-number",
    CASE: "text-case",
    FILL: "fill-mean",
    ERROR_CELL: "error-cell"
  });

  var REASON_LABELS = Object.freeze({
    trim: "Trimmed whitespace",
    "word-to-number": "Converted number word",
    "text-case": "Normalized text case",
    "fill-mean": "Filled blank with column mean",
    "error-cell": "Excel error cell kept as text"
  });

  var RULES = Object.freeze([
    { id: "trim", label: "Trim whitespace", detail: "Remove leading and trailing spaces from headers and every cell." },
    { id: "word-to-number", label: "Words to numbers", detail: "Convert cells written only as number words (for example “five” or “twenty-three”) to digits." },
    { id: "text-case", label: "Normalize text case", detail: "Title-case values in text columns so Paid, paid, and PAID become one spelling." },
    { id: "fill-mean", label: "Fill numeric blanks", detail: "Fill empty cells in numeric columns with that column’s mean, skipping entirely blank rows." },
    { id: "empty-rows", label: "Remove empty rows", detail: "Drop rows where every cell is blank." },
    { id: "duplicates", label: "Remove duplicates", detail: "Drop later rows whose trimmed, case-insensitive values repeat an earlier row or the header row." },
    { id: "empty-columns", label: "Remove empty columns", detail: "Drop columns with no remaining data values." }
  ]);

  var SMALL_NUMBERS = Object.freeze({
    zero: 0,
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
    six: 6,
    seven: 7,
    eight: 8,
    nine: 9,
    ten: 10,
    eleven: 11,
    twelve: 12,
    thirteen: 13,
    fourteen: 14,
    fifteen: 15,
    sixteen: 16,
    seventeen: 17,
    eighteen: 18,
    nineteen: 19,
    twenty: 20,
    thirty: 30,
    forty: 40,
    fifty: 50,
    sixty: 60,
    seventy: 70,
    eighty: 80,
    ninety: 90
  });

  var SCALE_NUMBERS = Object.freeze({
    hundred: 100,
    thousand: 1000,
    million: 1000000
  });

  function isErrorTokenText(value) {
    if (ingest && typeof ingest.isExcelErrorToken === "function") {
      return ingest.isExcelErrorToken(value);
    }
    return /^#(?:VALUE!|REF!|N\/A|DIV\/0!|NAME\?|NUM!|NULL!)$/.test(trimText(value));
  }

  function textOf(value) {
    return value === null || typeof value === "undefined" ? "" : String(value);
  }

  function trimText(value) {
    return textOf(value).trim();
  }

  function isBlank(value) {
    return trimText(value) === "";
  }

  function isBlankRow(row) {
    if (!Array.isArray(row)) {
      return true;
    }
    for (var index = 0; index < row.length; index += 1) {
      if (!isBlank(row[index])) {
        return false;
      }
    }
    return true;
  }

  function columnName(headers, col) {
    var name = trimText(headers[col]);
    return name || ("Column " + (col + 1));
  }

  function parseNumber(value) {
    if (ingest && typeof ingest.parseNumber === "function") {
      return ingest.parseNumber(value);
    }
    var text = trimText(value);
    if (!text) {
      return null;
    }
    var pattern = /^[+-]?(?:(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|\.\d+)$/;
    if (!pattern.test(text)) {
      return null;
    }
    var numeric = Number(text.replace(/,/g, ""));
    return isFinite(numeric) ? numeric : null;
  }

  function inferTypes(headers, rows) {
    if (ingest && typeof ingest.inferTypes === "function") {
      return ingest.inferTypes(headers, rows);
    }
    var result = [];
    for (var col = 0; col < headers.length; col += 1) {
      var nonEmpty = 0;
      var allNumbers = true;
      for (var row = 0; row < rows.length; row += 1) {
        if (isBlank(rows[row][col])) {
          continue;
        }
        nonEmpty += 1;
        if (allNumbers && parseNumber(rows[row][col]) === null) {
          allNumbers = false;
        }
      }
      if (nonEmpty === 0) {
        result.push("empty");
      } else if (allNumbers) {
        result.push("number");
      } else {
        result.push("text");
      }
    }
    return result;
  }

  /* ---------------------------------------------------------------------
     Rule helpers
     --------------------------------------------------------------------- */

  function parseWordNumber(value) {
    var source = trimText(value).toLowerCase();
    if (!source) {
      return null;
    }
    var tokens = source.replace(/[\u2010-\u2015\-]+/g, " ").replace(/\s+/g, " ").trim().split(" ");
    if (!tokens.length) {
      return null;
    }

    var total = 0;
    var current = 0;
    var sawNumber = false;
    var lastKind = "";
    var lastSmall = null;

    for (var index = 0; index < tokens.length; index += 1) {
      var token = tokens[index];

      if (token === "and") {
        if (!sawNumber || lastKind === "and") {
          return null;
        }
        lastKind = "and";
        continue;
      }

      if (Object.prototype.hasOwnProperty.call(SCALE_NUMBERS, token)) {
        var scale = SCALE_NUMBERS[token];
        if (scale === 100) {
          if (current === 0) {
            return null;
          }
          current *= scale;
        } else {
          if (current === 0 && total === 0) {
            return null;
          }
          current = (current === 0 ? 1 : current) * scale;
          total += current;
          current = 0;
        }
        sawNumber = true;
        lastKind = "scale";
        lastSmall = null;
        continue;
      }

      if (Object.prototype.hasOwnProperty.call(SMALL_NUMBERS, token)) {
        var small = SMALL_NUMBERS[token];
        if (lastKind === "small" && !(lastSmall >= 20 && small >= 1 && small <= 9)) {
          return null;
        }
        current += small;
        sawNumber = true;
        lastKind = "small";
        lastSmall = small;
        continue;
      }

      return null;
    }

    if (!sawNumber || lastKind === "and") {
      return null;
    }
    return total + current;
  }

  var CLASSIFICATION_LABELS = Object.freeze({
    name: "Name-like",
    code: "Code-like",
    preserve: "Preserve-like"
  });

  var NAME_HEADER_PATTERN = /name|title|first|last|full|person/i;
  var CODE_HEADER_PATTERN = /id|code|sku|ref|order|email|url/i;
  var PRESERVE_HEADER_PATTERN = /\b(?:country|countries|nationality|state|province)\b/i;
  var LETTERS_ONLY_PATTERN = /^[A-Za-z]+(?:[ \t]+[A-Za-z]+)*$/;
  var CODE_SIGNAL_PATTERN = /[0-9!-\/:-@\[-`{-~]/;
  var ACRONYM_PATTERN = /^[A-Z]{2,}$/;

  function classifyTextColumn(header, values) {
    var headerText = trimText(header);
    if (CODE_HEADER_PATTERN.test(headerText)) {
      return "code";
    }
    if (PRESERVE_HEADER_PATTERN.test(headerText)) {
      return "preserve";
    }

    var list = Array.isArray(values) ? values : [];
    var total = 0;
    var lettersOnly = 0;
    var codeSignals = 0;
    var acronyms = 0;
    var hasAt = false;
    var hasHttp = false;
    var hasDigit = false;

    for (var index = 0; index < list.length; index += 1) {
      var text = trimText(list[index]);
      if (!text) {
        continue;
      }
      total += 1;
      if (ACRONYM_PATTERN.test(text)) {
        acronyms += 1;
      }
      if (text.indexOf("@") !== -1) {
        hasAt = true;
      }
      if (/^http/i.test(text)) {
        hasHttp = true;
      }
      if (/[0-9]/.test(text)) {
        hasDigit = true;
      }
      if (LETTERS_ONLY_PATTERN.test(text)) {
        lettersOnly += 1;
      }
      if (CODE_SIGNAL_PATTERN.test(text)) {
        codeSignals += 1;
      }
    }

    if (total === 0) {
      return "preserve";
    }
    if (hasAt || hasHttp || hasDigit || (acronyms / total) >= 0.8) {
      return "preserve";
    }
    if (NAME_HEADER_PATTERN.test(headerText)) {
      return "name";
    }
    if ((codeSignals / total) > 0.2) {
      return "code";
    }
    if ((lettersOnly / total) > 0.8) {
      return "name";
    }
    return "preserve";
  }

  function titleCase(value) {
    return textOf(value)
      .toLowerCase()
      .replace(/(^|[\s\-\/\(\['’])([a-z])/g, function (match, prefix, letter) {
        return prefix + letter.toUpperCase();
      });
  }

  function formatMean(mean) {
    if (!isFinite(mean)) {
      return "";
    }
    var rounded = Math.round(mean * 10000) / 10000;
    if (rounded === 0) {
      rounded = 0;
    }
    var text = String(rounded);
    if (/e/i.test(text)) {
      text = rounded.toFixed(4).replace(/\.?0+$/, "");
    }
    return text;
  }

  function emptyReport() {
    return {
      removedDupes: 0,
      removedEmptyRows: 0,
      removedEmptyCols: 0,
      filled: 0,
      trimmed: 0,
      normalized: 0,
      wordsConverted: 0
    };
  }

  function toLogEntry(row, col, column, before, after, reason) {
    return {
      row: row,
      col: col,
      column: column,
      before: before,
      after: after,
      reason: reason
    };
  }

  function rectangularCopy(inputRows, width) {
    return (Array.isArray(inputRows) ? inputRows : []).map(function (row) {
      var source = Array.isArray(row) ? row : [row];
      var copy = [];
      for (var col = 0; col < width; col += 1) {
        copy.push(textOf(source[col]));
      }
      return copy;
    });
  }

  /* ---------------------------------------------------------------------
     Pure cleaning preview / result
     --------------------------------------------------------------------- */

  function preview(input) {
    var source = input || {};
    var sourceHeaders = Array.isArray(source.headers) ? source.headers : [];
    var headers = sourceHeaders.map(trimText);
    var width = headers.length;
    var rows = rectangularCopy(source.rows, width);
    var columns = [];
    for (var headerIndex = 0; headerIndex < width; headerIndex += 1) {
      columns.push(columnName(headers, headerIndex));
    }

    var report = emptyReport();
    var log = [];
    var ingestEntries = Array.isArray(source.ingestLog) ? source.ingestLog : [];
    for (var ingestIndex = 0; ingestIndex < ingestEntries.length; ingestIndex += 1) {
      var preserved = ingestEntries[ingestIndex];
      if (!preserved) {
        continue;
      }
      log.push(toLogEntry(
        preserved.row,
        preserved.col,
        preserved.column,
        preserved.before,
        preserved.after,
        REASONS.ERROR_CELL
      ));
    }
    var removedRows = [];
    var removedCols = [];
    var row;
    var col;

    // 1. Remove rows that repeat the header row (trimmed, case-insensitive).
    //    This runs before trimming, classification, and title-casing so a
    //    repeated header such as "Customer Name" is still recognized against
    //    "CUSTOMER NAME" and is never altered as data or logged as a cell fix.
    var headerHasValue = headers.some(function (value) {
      return trimText(value) !== "";
    });
    var headerKey = JSON.stringify(headers.map(function (value) {
      return trimText(value).toLowerCase();
    }));
    var rowOrigins = [];
    var rowsWithoutRepeatedHeaders = [];
    for (row = 0; row < rows.length; row += 1) {
      var rowKey = JSON.stringify(rows[row].map(function (value) {
        return trimText(value).toLowerCase();
      }));
      if (headerHasValue && rowKey === headerKey) {
        removedRows.push({
          row: row,
          values: rows[row].slice(),
          reason: "repeated-header",
          duplicateOf: null
        });
        report.removedDupes += 1;
      } else {
        rowOrigins.push(row);
        rowsWithoutRepeatedHeaders.push(rows[row]);
      }
    }
    rows = rowsWithoutRepeatedHeaders;

    // 2. Trim whitespace from every cell (headers are trimmed above).
    for (row = 0; row < rows.length; row += 1) {
      for (col = 0; col < width; col += 1) {
        var trimBefore = rows[row][col];
        var trimAfter = trimText(trimBefore);
        if (trimAfter !== trimBefore) {
          rows[row][col] = trimAfter;
          log.push(toLogEntry(rowOrigins[row], col, columns[col], trimBefore, trimAfter, REASONS.TRIM));
          report.trimmed += 1;
        }
      }
    }

    // 3. Convert whole-cell number words to digits.
    for (row = 0; row < rows.length; row += 1) {
      for (col = 0; col < width; col += 1) {
        var wordBefore = rows[row][col];
        if (!wordBefore) {
          continue;
        }
        var wordValue = parseWordNumber(wordBefore);
        if (wordValue === null) {
          continue;
        }
        var wordAfter = String(wordValue);
        if (wordAfter !== wordBefore) {
          rows[row][col] = wordAfter;
          log.push(toLogEntry(rowOrigins[row], col, columns[col], wordBefore, wordAfter, REASONS.WORD));
          report.wordsConverted += 1;
        }
      }
    }

    // 4. Title-case values only in text columns classified as name-like (or overridden).
    var typesBeforeCase = inferTypes(headers, rows);
    var overrides = source.titleCaseOverrides && typeof source.titleCaseOverrides === "object"
      ? source.titleCaseOverrides
      : {};
    var columnRules = [];
    for (col = 0; col < width; col += 1) {
      var isTextColumn = typesBeforeCase[col] === "text";
      var columnValues = rows.map(function (values) {
        return values[col];
      });
      var classification = isTextColumn ? classifyTextColumn(headers[col], columnValues) : "";
      var forced = Object.prototype.hasOwnProperty.call(overrides, col) && overrides[col] === true;
      columnRules.push({
        col: col,
        column: columns[col],
        header: headers[col],
        type: typesBeforeCase[col] || "empty",
        classification: classification,
        classificationLabel: classification ? CLASSIFICATION_LABELS[classification] : "",
        auto: classification === "name",
        override: forced,
        applies: isTextColumn && (classification === "name" || forced)
      });
    }
    for (col = 0; col < width; col += 1) {
      var rule = columnRules[col];
      if (!rule.applies) {
        continue;
      }
      for (row = 0; row < rows.length; row += 1) {
        var caseBefore = rows[row][col];
        if (!trimText(caseBefore) || isErrorTokenText(caseBefore)) {
          continue;
        }
        var caseAfter = titleCase(caseBefore);
        if (caseAfter !== caseBefore) {
          rows[row][col] = caseAfter;
          log.push(toLogEntry(rowOrigins[row], col, columns[col], caseBefore, caseAfter, REASONS.CASE));
          report.normalized += 1;
        }
      }
    }

    // 5. Fill empty cells in numeric columns with the column mean.
    //    Entirely blank rows are left untouched so rule 6 can still remove them.
    var typesBeforeFill = inferTypes(headers, rows);
    var blankRowFlags = rows.map(isBlankRow);
    for (col = 0; col < width; col += 1) {
      if (typesBeforeFill[col] !== "number") {
        continue;
      }
      var sum = 0;
      var numericCount = 0;
      for (row = 0; row < rows.length; row += 1) {
        if (isBlank(rows[row][col])) {
          continue;
        }
        var numeric = parseNumber(rows[row][col]);
        if (numeric !== null) {
          sum += numeric;
          numericCount += 1;
        }
      }
      if (numericCount === 0) {
        continue;
      }
      var meanText = formatMean(sum / numericCount);
      if (meanText === "") {
        continue;
      }
      for (row = 0; row < rows.length; row += 1) {
        if (blankRowFlags[row] || !isBlank(rows[row][col])) {
          continue;
        }
        var fillBefore = rows[row][col];
        rows[row][col] = meanText;
        log.push(toLogEntry(rowOrigins[row], col, columns[col], fillBefore, meanText, REASONS.FILL));
        report.filled += 1;
      }
    }

    // 6. Remove empty rows.
    var nonEmptyRows = [];
    for (row = 0; row < rows.length; row += 1) {
      if (isBlankRow(rows[row])) {
        removedRows.push({
          row: rowOrigins[row],
          values: rows[row].slice(),
          reason: "empty-row",
          duplicateOf: null
        });
        report.removedEmptyRows += 1;
      } else {
        nonEmptyRows.push({ origin: rowOrigins[row], values: rows[row] });
      }
    }

    // 7. Remove duplicates using trimmed, case-insensitive row keys.
    var firstSeen = Object.create(null);
    var uniqueRows = [];
    for (var candidate = 0; candidate < nonEmptyRows.length; candidate += 1) {
      var item = nonEmptyRows[candidate];
      var key = JSON.stringify(item.values.map(function (value) {
        return trimText(value).toLowerCase();
      }));
      if (Object.prototype.hasOwnProperty.call(firstSeen, key)) {
        removedRows.push({
          row: item.origin,
          values: item.values.slice(),
          reason: "duplicate-row",
          duplicateOf: firstSeen[key]
        });
        report.removedDupes += 1;
      } else {
        firstSeen[key] = item.origin;
        uniqueRows.push(item);
      }
    }

    // 8. Remove columns with no remaining data values.
    var keepCols = [];
    var remainingValues = uniqueRows.map(function (item) {
      return item.values;
    });
    for (col = 0; col < width; col += 1) {
      var hasValue = false;
      for (row = 0; row < remainingValues.length; row += 1) {
        if (!isBlank(remainingValues[row][col])) {
          hasValue = true;
          break;
        }
      }
      if (remainingValues.length > 0 && !hasValue) {
        removedCols.push({
          col: col,
          column: columns[col],
          values: remainingValues.map(function (values) {
            return values[col];
          })
        });
        report.removedEmptyCols += 1;
      } else {
        keepCols.push(col);
      }
    }

    var outHeaders = keepCols.map(function (colIndex) {
      return headers[colIndex];
    });
    var outRows = remainingValues.map(function (values) {
      return keepCols.map(function (colIndex) {
        return values[colIndex];
      });
    });
    var outTypes = inferTypes(outHeaders, outRows);

    return {
      headers: outHeaders,
      rows: outRows,
      types: outTypes,
      log: log,
      removedRows: removedRows,
      removedCols: removedCols,
      report: report,
      columnRules: columnRules,
      sourceCols: keepCols.slice()
    };
  }

  function copyLog(entries) {
    return entries.map(function (entry) {
      return toLogEntry(entry.row, entry.col, entry.column, entry.before, entry.after, entry.reason);
    });
  }

  function copyRemovedRows(entries) {
    return entries.map(function (entry) {
      return {
        row: entry.row,
        values: entry.values.slice(),
        reason: entry.reason,
        duplicateOf: entry.duplicateOf
      };
    });
  }

  function copyRemovedCols(entries) {
    return entries.map(function (entry) {
      return {
        col: entry.col,
        column: entry.column,
        values: entry.values.slice()
      };
    });
  }

  function copyReport(report) {
    return {
      removedDupes: report.removedDupes,
      removedEmptyRows: report.removedEmptyRows,
      removedEmptyCols: report.removedEmptyCols,
      filled: report.filled,
      trimmed: report.trimmed,
      normalized: report.normalized,
      wordsConverted: report.wordsConverted
    };
  }

  function applyResult(state, result) {
    if (!state || !result) {
      return state;
    }
    state.headers = result.headers.slice();
    state.rows = result.rows.map(function (row) {
      return row.slice();
    });
    state.types = result.types.slice();
    state.log = copyLog(result.log);
    state.removedRows = copyRemovedRows(result.removedRows);
    state.removedCols = copyRemovedCols(result.removedCols);
    state.report = copyReport(result.report);
    state.titleCaseOverrides = {};
    state.chart = null;
    return state;
  }

  function resetArtifacts(state) {
    if (!state) {
      return state;
    }
    state.log = [];
    state.removedRows = [];
    state.removedCols = [];
    state.report = emptyReport();
    state.chart = null;
    return state;
  }

  /* ---------------------------------------------------------------------
     Total-check (flags only; never edits rows)
     --------------------------------------------------------------------- */

  function normalizeOperator(operator) {
    var value = trimText(operator).toLowerCase();
    if (value === "x" || value === "×" || value === "*" || value === "multiply") {
      return "x";
    }
    if (value === "+" || value === "add") {
      return "+";
    }
    if (value === "-" || value === "−" || value === "subtract") {
      return "-";
    }
    if (value === "/" || value === "÷" || value === "divide") {
      return "/";
    }
    return "";
  }

  function computeOperation(a, b, operator) {
    if (operator === "x") {
      return a * b;
    }
    if (operator === "+") {
      return a + b;
    }
    if (operator === "-") {
      return a - b;
    }
    if (operator === "/") {
      if (b === 0) {
        return null;
      }
      return a / b;
    }
    return null;
  }

  function parseTolerance(value) {
    if (textOf(value).trim() === "") {
      return null;
    }
    var numeric = Number(value);
    if (!isFinite(numeric) || numeric < 0) {
      return null;
    }
    return numeric;
  }

  function evaluateTotals(headers, rows, config) {
    var settings = config || {};
    var width = Array.isArray(headers) ? headers.length : 0;
    var dataRows = Array.isArray(rows) ? rows : [];
    var aCol = Number(settings.aCol);
    var bCol = Number(settings.bCol);
    var expectedCol = Number(settings.expectedCol);
    var operator = normalizeOperator(settings.operator);
    var tolerance = parseTolerance(settings.tolerance);

    function fail(message) {
      return {
        ok: false,
        error: message,
        operator: operator,
        tolerance: tolerance,
        results: [],
        totalRows: dataRows.length,
        compared: 0,
        mismatches: 0,
        invalid: 0,
        flagged: 0
      };
    }

    if (!width) {
      return fail("There are no columns to check yet.");
    }
    if (!Number.isInteger(aCol) || aCol < 0 || aCol >= width ||
        !Number.isInteger(bCol) || bCol < 0 || bCol >= width ||
        !Number.isInteger(expectedCol) || expectedCol < 0 || expectedCol >= width) {
      return fail("Pick a valid column for A, B, and the expected total.");
    }
    if (!operator) {
      return fail("Pick one of the supported operators: ×, +, −, or ÷.");
    }
    if (tolerance === null) {
      return fail("Tolerance must be a number that is 0 or greater.");
    }

    var results = [];
    var mismatches = 0;
    var invalid = 0;

    for (var row = 0; row < dataRows.length; row += 1) {
      var values = Array.isArray(dataRows[row]) ? dataRows[row] : [];
      var aText = trimText(values[aCol]);
      var bText = trimText(values[bCol]);
      var expectedText = trimText(values[expectedCol]);
      var a = parseNumber(aText);
      var b = parseNumber(bText);
      var expected = parseNumber(expectedText);
      var result = {
        row: row,
        aText: aText,
        bText: bText,
        expectedText: expectedText,
        a: a,
        b: b,
        expected: expected,
        computed: null,
        difference: null,
        status: "ok",
        flagged: false,
        message: "Matches"
      };

      var problems = [];
      if (a === null) {
        problems.push("A is not a number");
      }
      if (b === null) {
        problems.push("B is not a number");
      }
      if (expected === null) {
        problems.push("expected total is not a number");
      }
      if (problems.length) {
        result.status = "invalid";
        result.flagged = true;
        result.message = problems.join("; ");
        invalid += 1;
        results.push(result);
        continue;
      }

      var computed = computeOperation(a, b, operator);
      if (computed === null) {
        result.status = "invalid";
        result.flagged = true;
        result.message = "Cannot divide by zero";
        invalid += 1;
        results.push(result);
        continue;
      }

      var difference = computed - expected;
      result.computed = computed;
      result.difference = difference;
      if (Math.abs(difference) > tolerance + 1e-9) {
        result.status = "mismatch";
        result.flagged = true;
        result.message = "Off by " + formatSigned(difference);
        mismatches += 1;
      }
      results.push(result);
    }

    return {
      ok: true,
      error: "",
      operator: operator,
      tolerance: tolerance,
      results: results,
      totalRows: dataRows.length,
      compared: results.length,
      mismatches: mismatches,
      invalid: invalid,
      flagged: mismatches + invalid
    };
  }

  function formatSigned(value) {
    if (!isFinite(value)) {
      return "—";
    }
    var rounded = Math.round(value * 1e6) / 1e6;
    if (rounded === 0) {
      return "0";
    }
    return (rounded > 0 ? "+" : "") + String(rounded);
  }

  namespace.cleanEngine = Object.freeze({
    REASONS: REASONS,
    REASON_LABELS: REASON_LABELS,
    RULES: RULES,
    preview: preview,
    clean: preview,
    applyResult: applyResult,
    resetArtifacts: resetArtifacts,
    parseWordNumber: parseWordNumber,
    titleCase: titleCase,
    classifyTextColumn: classifyTextColumn,
    CLASSIFICATION_LABELS: CLASSIFICATION_LABELS,
    evaluateTotals: evaluateTotals,
    emptyReport: emptyReport
  });
})();
