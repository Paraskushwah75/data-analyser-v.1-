(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};
  var ingest = namespace.ingest;

  var MAX_CHART_POINTS = 200;
  var CHART_TYPES = Object.freeze(["bar", "line", "pie"]);
  var CHART_COLORS = Object.freeze([
    "#f5d76e",
    "#7cc8a4",
    "#e89a78",
    "#8fb9ee",
    "#d59be6",
    "#f2b56b",
    "#9ad8d2",
    "#e6a4b4",
    "#b8d07d",
    "#c7b299"
  ]);

  function textOf(value) {
    return value === null || typeof value === "undefined" ? "" : String(value);
  }

  function trimText(value) {
    return textOf(value).trim();
  }

  function parseNumber(value) {
    if (ingest && typeof ingest.parseNumber === "function") {
      return ingest.parseNumber(value);
    }
    var text = trimText(value);
    if (!text) {
      return null;
    }
    var numeric = Number(text.replace(/,/g, ""));
    return isFinite(numeric) ? numeric : null;
  }

  function columnLabel(headers, col) {
    return trimText(headers[col]) || ("Column " + (col + 1));
  }

  /* ---------------------------------------------------------------------
     Review validations (v1.1 Priority 5)
     --------------------------------------------------------------------- */

  var BASIC_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var EMAIL_HEADER_PATTERN = /e-?mail/i;
  var REVERSED_NAME_PATTERN = /^[A-Za-z][A-Za-z'\u2019\-]*(?:\s+[A-Za-z][A-Za-z'\u2019\-]*)*,\s+[A-Za-z][A-Za-z'\u2019\-]*(?:\s+[A-Za-z][A-Za-z'\u2019\-]*)*$/;
  var SPELLING_CANDIDATE_PATTERN = /^[a-z][a-z .'\u2019\-]*$/;
  var MAX_SPELLING_DISTINCT = 12;

  function isErrorToken(value) {
    if (ingest && typeof ingest.isExcelErrorToken === "function") {
      return ingest.isExcelErrorToken(value);
    }
    return /^#(?:VALUE!|REF!|N\/A|DIV\/0!|NAME\?|NUM!|NULL!|SPILL!|CALC!|GETTING_DATA)$/.test(trimText(value));
  }

  function levenshteinDistance(left, right) {
    var a = textOf(left);
    var b = textOf(right);
    if (a === b) {
      return 0;
    }
    if (!a.length) {
      return b.length;
    }
    if (!b.length) {
      return a.length;
    }
    var previous = [];
    var current = [];
    var row;
    var col;
    for (col = 0; col <= b.length; col += 1) {
      previous[col] = col;
    }
    for (row = 1; row <= a.length; row += 1) {
      current[0] = row;
      for (col = 1; col <= b.length; col += 1) {
        var cost = a.charAt(row - 1) === b.charAt(col - 1) ? 0 : 1;
        current[col] = Math.min(
          previous[col] + 1,
          current[col - 1] + 1,
          previous[col - 1] + cost
        );
      }
      for (col = 0; col <= b.length; col += 1) {
        previous[col] = current[col];
      }
    }
    return previous[b.length];
  }

  function duplicateHeaderFlags(headers) {
    var counts = Object.create(null);
    var keys = [];
    for (var col = 0; col < headers.length; col += 1) {
      var key = trimText(headers[col]).toLowerCase();
      keys.push(key);
      if (key) {
        counts[key] = (counts[key] || 0) + 1;
      }
    }
    return keys.map(function (key) {
      return Boolean(key) && counts[key] > 1;
    });
  }

  function buildSpellingGroups(candidates) {
    if (!Array.isArray(candidates) || candidates.length < 2 || candidates.length > MAX_SPELLING_DISTINCT) {
      return [];
    }
    var parent = [];
    var index;
    for (index = 0; index < candidates.length; index += 1) {
      parent[index] = index;
    }
    function find(value) {
      var root = value;
      while (parent[root] !== root) {
        root = parent[root];
      }
      while (parent[value] !== value) {
        var next = parent[value];
        parent[value] = root;
        value = next;
      }
      return root;
    }
    function union(left, right) {
      var leftRoot = find(left);
      var rightRoot = find(right);
      if (leftRoot !== rightRoot) {
        parent[rightRoot] = leftRoot;
      }
    }

    for (var first = 0; first < candidates.length; first += 1) {
      for (var second = first + 1; second < candidates.length; second += 1) {
        var a = candidates[first];
        var b = candidates[second];
        if (Math.min(a.length, b.length) < 3) {
          continue;
        }
        var distance = levenshteinDistance(a, b);
        if (distance >= 1 && distance <= 2 && (a.charAt(0) === b.charAt(0) || distance === 1)) {
          union(first, second);
        }
      }
    }

    var byRoot = Object.create(null);
    var roots = [];
    for (index = 0; index < candidates.length; index += 1) {
      var root = find(index);
      if (!byRoot[root]) {
        byRoot[root] = [];
        roots.push(root);
      }
      byRoot[root].push(candidates[index]);
    }
    var groups = [];
    roots.forEach(function (item) {
      var variants = byRoot[item].slice().sort();
      if (variants.length >= 2) {
        groups.push({ variants: variants });
      }
    });
    groups.sort(function (left, right) {
      return left.variants[0] < right.variants[0] ? -1 : (left.variants[0] > right.variants[0] ? 1 : 0);
    });
    return groups;
  }

  function medianOf(sorted) {
    if (!sorted.length) {
      return null;
    }
    var middle = Math.floor(sorted.length / 2);
    if (sorted.length % 2 === 1) {
      return sorted[middle];
    }
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function computeColumnStats(headers, rows) {
    var safeHeaders = Array.isArray(headers) ? headers : [];
    var safeRows = Array.isArray(rows) ? rows : [];
    var width = safeHeaders.length;
    var inferred = ingest && typeof ingest.inferTypes === "function"
      ? ingest.inferTypes(safeHeaders, safeRows)
      : [];
    var stats = [];
    var duplicateHeaders = duplicateHeaderFlags(safeHeaders);

    for (var col = 0; col < width; col += 1) {
      var count = 0;
      var numericValues = [];
      var invalidCells = [];
      var caseMap = Object.create(null);
      var columnRaw = [];
      var columnHeader = columnLabel(safeHeaders, col);
      var emailHeader = EMAIL_HEADER_PATTERN.test(columnHeader);
      var doubleSpaces = [];
      var reversedNames = [];
      var brokenEmails = [];
      var spellingSeen = Object.create(null);
      var spellingCandidates = [];

      for (var row = 0; row < safeRows.length; row += 1) {
        var rawValue = Array.isArray(safeRows[row]) ? safeRows[row][col] : "";
        columnRaw.push(rawValue);
        var text = trimText(rawValue);
        if (text === "") {
          continue;
        }
        count += 1;

        var numeric = parseNumber(rawValue);
        if (numeric !== null) {
          numericValues.push(numeric);
        } else {
          invalidCells.push({ row: row, value: text });
        }

        var lower = text.toLowerCase();
        if (!caseMap[lower]) {
          caseMap[lower] = { key: lower, seen: Object.create(null), variants: [] };
        }
        if (!caseMap[lower].seen[text]) {
          caseMap[lower].seen[text] = true;
          caseMap[lower].variants.push(text);
        }

        if (!isErrorToken(text)) {
          if (/ {2,}/.test(text)) {
            doubleSpaces.push({ row: row, value: text });
          }
          if (REVERSED_NAME_PATTERN.test(text)) {
            reversedNames.push({ row: row, value: text });
          }
          if ((/\S@|@\S/.test(text) || emailHeader) && !BASIC_EMAIL_PATTERN.test(text)) {
            brokenEmails.push({ row: row, value: text });
          }
          if (lower.length >= 3 && lower.indexOf("@") === -1 &&
              !/^https?:\/\//.test(lower) && !/^www\./.test(lower) &&
              SPELLING_CANDIDATE_PATTERN.test(lower) && !spellingSeen[lower]) {
            spellingSeen[lower] = true;
            spellingCandidates.push(lower);
          }
        }
      }

      var dateSummary = ingest && typeof ingest.analyzeDateColumn === "function"
        ? ingest.analyzeDateColumn(columnRaw)
        : null;
      var dateFormats = dateSummary && Array.isArray(dateSummary.formats) ? dateSummary.formats.slice() : [];
      var mixedDateFormats = dateFormats.length > 1;
      var impossibleDates = [];
      if (dateSummary && Array.isArray(dateSummary.cells)) {
        for (var dateIndex = 0; dateIndex < dateSummary.cells.length; dateIndex += 1) {
          var dateCell = dateSummary.cells[dateIndex];
          if (dateCell && dateCell.dateLike && !dateCell.valid) {
            impossibleDates.push({
              row: dateIndex,
              value: trimText(columnRaw[dateIndex]) || dateCell.text || ""
            });
          }
        }
      }
      var spellingGroups = buildSpellingGroups(spellingCandidates);

      var numericCount = numericValues.length;
      var numericShare = count > 0 ? numericCount / count : 0;
      var numericLike = numericCount > 0 && numericShare >= 0.5;
      var invalidExamples = numericLike && invalidCells.length
        ? invalidCells.slice(0, 5).map(function (item) {
          return { row: item.row, value: item.value };
        })
        : [];
      var invalidCount = numericLike ? (count - numericCount) : 0;

      var sortedNumbers = numericValues.slice().sort(function (left, right) {
        return left - right;
      });
      var min = numericLike && sortedNumbers.length ? sortedNumbers[0] : null;
      var max = numericLike && sortedNumbers.length ? sortedNumbers[sortedNumbers.length - 1] : null;
      var mean = null;
      var median = null;
      if (numericLike && numericCount > 0) {
        var sum = 0;
        for (var index = 0; index < numericValues.length; index += 1) {
          sum += numericValues[index];
        }
        mean = sum / numericCount;
        median = medianOf(sortedNumbers);
      }

      var caseGroups = [];
      Object.keys(caseMap).sort().forEach(function (key) {
        if (caseMap[key].variants.length > 1) {
          caseGroups.push({
            key: key,
            variants: caseMap[key].variants.slice().sort(function (left, right) {
              return left < right ? -1 : (left > right ? 1 : 0);
            })
          });
        }
      });

      stats.push({
        col: col,
        column: columnLabel(safeHeaders, col),
        type: numericLike ? "number" : (inferred[col] || "text"),
        count: count,
        empty: Math.max(0, safeRows.length - count),
        numericCount: numericCount,
        numericLike: numericLike,
        min: min,
        max: max,
        mean: mean,
        median: median,
        invalidCount: invalidCount,
        invalidExamples: invalidExamples,
        caseInconsistent: caseGroups.length > 0,
        caseGroups: caseGroups,
        duplicateHeader: duplicateHeaders[col] === true,
        dateFormats: dateFormats,
        mixedDateFormats: mixedDateFormats,
        impossibleDates: impossibleDates,
        reversedNames: reversedNames,
        doubleSpaces: doubleSpaces,
        brokenEmails: brokenEmails,
        spellingGroups: spellingGroups,
        flagged: invalidCount > 0 || caseGroups.length > 0 ||
          duplicateHeaders[col] === true || mixedDateFormats || impossibleDates.length > 0 ||
          reversedNames.length > 0 || doubleSpaces.length > 0 || brokenEmails.length > 0 || spellingGroups.length > 0
      });
    }

    return stats;
  }

  function defaultChartConfig(headers, rows) {
    var safeHeaders = Array.isArray(headers) ? headers : [];
    if (!safeHeaders.length) {
      return null;
    }
    var stats = computeColumnStats(safeHeaders, rows || []);
    var labelCol = 0;
    for (var first = 0; first < stats.length; first += 1) {
      if (!stats[first].numericLike) {
        labelCol = first;
        break;
      }
    }

    var valueCol = -1;
    var preferred = /total|expected|subtotal|amount|sum|revenue|sales/i;
    var secondary = /salary|price|score/i;
    for (var col = 0; col < stats.length; col += 1) {
      if (stats[col].numericLike && preferred.test(stats[col].column)) {
        valueCol = col;
        break;
      }
    }
    if (valueCol < 0) {
      for (var secondPass = 0; secondPass < stats.length; secondPass += 1) {
        if (stats[secondPass].numericLike && secondary.test(stats[secondPass].column)) {
          valueCol = secondPass;
          break;
        }
      }
    }
    if (valueCol < 0) {
      for (var next = 0; next < stats.length; next += 1) {
        if (stats[next].numericLike) {
          valueCol = next;
          break;
        }
      }
    }
    if (valueCol < 0) {
      for (var any = 0; any < stats.length; any += 1) {
        if (stats[any].numericCount > 0) {
          valueCol = any;
          break;
        }
      }
    }
    if (valueCol < 0) {
      return null;
    }

    return { type: "bar", labelCol: labelCol, valueCol: valueCol };
  }

  function buildChartData(headers, rows, config) {
    var safeHeaders = Array.isArray(headers) ? headers : [];
    var safeRows = Array.isArray(rows) ? rows : [];
    var settings = config || {};
    var type = trimText(settings.type).toLowerCase() || "bar";
    var labelCol = Number(settings.labelCol);
    var valueCol = Number(settings.valueCol);

    function fail(message) {
      return {
        ok: false,
        error: message,
        type: type,
        labelCol: labelCol,
        valueCol: valueCol,
        labels: [],
        values: [],
        usedRows: 0,
        totalRows: safeRows.length,
        skipped: 0,
        truncated: false
      };
    }

    if (CHART_TYPES.indexOf(type) === -1) {
      return fail("Choose a bar, line, or pie chart.");
    }
    if (!safeHeaders.length) {
      return fail("There are no columns to chart yet.");
    }
    if (!Number.isInteger(labelCol) || labelCol < 0 || labelCol >= safeHeaders.length ||
        !Number.isInteger(valueCol) || valueCol < 0 || valueCol >= safeHeaders.length) {
      return fail("Pick a valid label column and numeric value column.");
    }

    var labels = [];
    var values = [];
    var skipped = 0;
    var truncated = false;

    for (var row = 0; row < safeRows.length; row += 1) {
      var rowValues = Array.isArray(safeRows[row]) ? safeRows[row] : [];
      var numeric = parseNumber(rowValues[valueCol]);
      if (numeric === null) {
        skipped += 1;
        continue;
      }
      if (values.length >= MAX_CHART_POINTS) {
        truncated = true;
        break;
      }
      var label = trimText(rowValues[labelCol]);
      if (label === "") {
        label = "Row " + (row + 1);
      }
      if (label.length > 48) {
        label = label.slice(0, 45) + "…";
      }
      labels.push(label);
      values.push(numeric);
    }

    if (!values.length) {
      return fail("The chosen value column has no numeric values to chart.");
    }

    return {
      ok: true,
      error: "",
      type: type,
      labelCol: labelCol,
      valueCol: valueCol,
      labelColumn: columnLabel(safeHeaders, labelCol),
      valueColumn: columnLabel(safeHeaders, valueCol),
      labels: labels,
      values: values,
      usedRows: values.length,
      totalRows: safeRows.length,
      skipped: skipped,
      truncated: truncated
    };
  }

  namespace.analyzeEngine = Object.freeze({
    MAX_CHART_POINTS: MAX_CHART_POINTS,
    CHART_TYPES: CHART_TYPES,
    CHART_COLORS: CHART_COLORS,
    computeColumnStats: computeColumnStats,
    defaultChartConfig: defaultChartConfig,
    buildChartData: buildChartData,
    levenshteinDistance: levenshteinDistance,
    BASIC_EMAIL_PATTERN: BASIC_EMAIL_PATTERN
  });
})();
