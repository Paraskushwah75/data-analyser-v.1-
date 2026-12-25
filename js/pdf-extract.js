(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};

  var PDF_WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  var MAX_PDF_PAGES = 50;

  var SCANNED_MESSAGE =
    "This PDF has no selectable text layer, so it’s probably a scanned image. Messy Data Studio can’t read scanned PDFs yet — export a text-based PDF from a spreadsheet or Word, or retype the table as a CSV.";
  var CORRUPT_MESSAGE =
    "We couldn’t open that PDF. It may be damaged or not a real PDF file.";
  var PASSWORD_MESSAGE =
    "This PDF is password-protected. Remove the password, save the unlocked copy, and upload that instead.";

  function pdfError(message) {
    var error = new Error(message);
    error.name = "ExtractionError";
    error.isFriendly = true;
    return error;
  }

  function normalizeText(value) {
    return String(value === null || typeof value === "undefined" ? "" : value)
      .replace(/\s+/g, " ")
      .trim();
  }

  function openErrorMessage(error) {
    var name = error && error.name ? String(error.name) : "";
    var message = error && error.message ? String(error.message) : "";
    if (name === "PasswordException" || /password/i.test(name) || /password/i.test(message)) {
      return PASSWORD_MESSAGE;
    }
    return CORRUPT_MESSAGE;
  }

  /* -----------------------------------------------------------------------
     Turn pdf.js text items into lines and horizontal segments
     ----------------------------------------------------------------------- */

  function collectItems(textContent) {
    var source = textContent && Array.isArray(textContent.items) ? textContent.items : [];
    var items = [];

    for (var index = 0; index < source.length; index += 1) {
      var raw = source[index];
      if (!raw || typeof raw.str !== "string") {
        continue;
      }

      var rawText = raw.str;
      var text = normalizeText(rawText);
      if (!text) {
        continue;
      }

      var transform = raw.transform;
      if (!transform || typeof transform.length !== "number" || transform.length < 6) {
        continue;
      }

      var x = Number(transform[4]);
      var y = Number(transform[5]);
      if (!isFinite(x) || !isFinite(y)) {
        continue;
      }

      var height = Number(raw.height);
      if (!isFinite(height) || height <= 0) {
        height = Math.hypot(Number(transform[2]) || 0, Number(transform[3]) || 0);
      }
      if (!isFinite(height) || height <= 0) {
        height = Math.abs(Number(transform[3])) || Math.abs(Number(transform[0])) || 10;
      }
      if (!isFinite(height) || height <= 0) {
        height = 10;
      }

      var width = Number(raw.width);
      if (!isFinite(width) || width < 0) {
        width = text.length * height * 0.5;
      }

      items.push({
        text: text,
        x: x,
        y: y,
        width: width,
        height: height,
        leadingSpace: /^\s/.test(rawText),
        trailingSpace: /\s$/.test(rawText)
      });
    }

    return items;
  }

  function buildSegments(items) {
    var ordered = items.slice().sort(function (a, b) {
      if (a.x !== b.x) {
        return a.x - b.x;
      }
      return a.y - b.y;
    });

    var segments = [];
    var current = null;

    for (var index = 0; index < ordered.length; index += 1) {
      var item = ordered[index];
      var em = Math.max(4, item.height || 10);

      if (!current) {
        current = {
          x: item.x,
          right: item.x + item.width,
          height: em,
          text: item.text,
          trailingSpace: item.trailingSpace
        };
        segments.push(current);
        continue;
      }

      var gap = item.x - current.right;
      var reference = Math.max(current.height, em);
      var joinTolerance = Math.max(1.5, reference * 0.45);

      if (gap > joinTolerance) {
        current = {
          x: item.x,
          right: item.x + item.width,
          height: em,
          text: item.text,
          trailingSpace: item.trailingSpace
        };
        segments.push(current);
        continue;
      }

      var needsSpace = current.trailingSpace || item.leadingSpace ||
        gap > Math.max(0.8, reference * 0.16);
      if (needsSpace && current.text && !/\s$/.test(current.text)) {
        current.text += " ";
      }
      current.text += item.text;
      current.right = Math.max(current.right, item.x + item.width);
      current.height = Math.max(current.height, em);
      current.trailingSpace = item.trailingSpace;
    }

    var cleaned = [];
    for (var segIndex = 0; segIndex < segments.length; segIndex += 1) {
      var segment = segments[segIndex];
      segment.text = normalizeText(segment.text);
      if (!segment.text) {
        continue;
      }
      if (segment.right < segment.x) {
        segment.right = segment.x + segment.text.length * segment.height * 0.5;
      }
      cleaned.push(segment);
    }
    return cleaned;
  }

  function buildLines(items) {
    var ordered = items.slice().sort(function (a, b) {
      if (b.y !== a.y) {
        return b.y - a.y;
      }
      return a.x - b.x;
    });

    var lines = [];

    for (var index = 0; index < ordered.length; index += 1) {
      var item = ordered[index];
      var match = null;
      var smallestOffset = Infinity;

      for (var lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
        var line = lines[lineIndex];
        var tolerance = Math.max(2, Math.min(item.height, line.height) * 0.45);
        var offset = Math.abs(item.y - line.y);
        if (offset <= tolerance && offset < smallestOffset) {
          match = line;
          smallestOffset = offset;
        }
      }

      if (match) {
        match.items.push(item);
        match.height = Math.max(match.height, item.height);
      } else {
        lines.push({
          y: item.y,
          height: item.height,
          items: [item]
        });
      }
    }

    lines.sort(function (a, b) {
      return b.y - a.y;
    });

    var result = [];
    for (var lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
      var segments = buildSegments(lines[lineIdx].items);
      if (segments.length) {
        result.push({
          y: lines[lineIdx].y,
          height: lines[lineIdx].height,
          segments: segments
        });
      }
    }
    return result;
  }

  /* -----------------------------------------------------------------------
     Cluster segment x-intervals into columns
     ----------------------------------------------------------------------- */

  function clusterColumns(segments) {
    var ordered = segments.slice().sort(function (a, b) {
      if (a.x !== b.x) {
        return a.x - b.x;
      }
      return a.right - b.right;
    });

    var columns = [];

    for (var index = 0; index < ordered.length; index += 1) {
      var segment = ordered[index];
      var bestColumn = null;
      var bestOverlap = 0;
      var nearestColumn = null;
      var nearestGap = Infinity;
      var nearTolerance = Math.max(2, Math.min(6, (segment.height || 10) * 0.28));

      for (var columnIndex = 0; columnIndex < columns.length; columnIndex += 1) {
        var column = columns[columnIndex];
        var overlap = Math.min(segment.right, column.right) - Math.max(segment.x, column.left);
        if (overlap > 0) {
          if (overlap > bestOverlap) {
            bestOverlap = overlap;
            bestColumn = column;
          }
        } else {
          var gap = segment.x > column.right
            ? segment.x - column.right
            : column.left - segment.right;
          if (gap <= nearTolerance && gap < nearestGap) {
            nearestGap = gap;
            nearestColumn = column;
          }
        }
      }

      var target = bestColumn || nearestColumn;
      if (target) {
        target.left = Math.min(target.left, segment.x);
        target.right = Math.max(target.right, segment.right);
        target.segments.push(segment);
      } else {
        columns.push({
          left: segment.x,
          right: segment.right,
          segments: [segment]
        });
      }
    }

    columns.sort(function (a, b) {
      if (a.left !== b.left) {
        return a.left - b.left;
      }
      return a.right - b.right;
    });

    return columns;
  }

  function columnIndexForSegment(segment, columns) {
    var bestIndex = 0;
    var bestOverlap = -Infinity;
    var nearestIndex = 0;
    var nearestDistance = Infinity;
    var segmentCenter = (segment.x + segment.right) / 2;

    for (var index = 0; index < columns.length; index += 1) {
      var column = columns[index];
      var overlap = Math.min(segment.right, column.right) - Math.max(segment.x, column.left);
      if (overlap > bestOverlap) {
        bestOverlap = overlap;
        bestIndex = index;
      }
      var center = (column.left + column.right) / 2;
      var distance = Math.abs(segmentCenter - center);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    }

    if (bestOverlap > 0) {
      return bestIndex;
    }
    return nearestIndex;
  }

  function populatedCount(row) {
    var count = 0;
    for (var index = 0; index < row.length; index += 1) {
      if (normalizeText(row[index]) !== "") {
        count += 1;
      }
    }
    return count;
  }

  function rowKey(row) {
    var cells = [];
    for (var index = 0; index < row.length; index += 1) {
      cells.push(normalizeText(row[index]).toLowerCase());
    }
    return cells.join("\u0001");
  }

  /* -----------------------------------------------------------------------
     Confidence heuristic
     ----------------------------------------------------------------------- */

  function computeConfidence(headers, rows, singleColumn) {
    var confidence = [];
    var dataCount = rows.length;

    for (var col = 0; col < headers.length; col += 1) {
      var score = 98;

      if (normalizeText(headers[col]) === "") {
        score -= 20;
      }
      if (singleColumn) {
        score -= 12;
      }

      if (dataCount === 0) {
        score -= 20;
      } else {
        var emptyCount = 0;
        for (var row = 0; row < dataCount; row += 1) {
          if (normalizeText(rows[row][col]) === "") {
            emptyCount += 1;
          }
        }
        score -= Math.round((emptyCount / dataCount) * 40);
      }

      score = Math.max(35, Math.min(98, Math.round(score)));
      confidence.push(score);
    }

    return confidence;
  }

  /* -----------------------------------------------------------------------
     Main extraction
     ----------------------------------------------------------------------- */

  async function extractPdf(bytes) {
    var lib = window.pdfjsLib;
    if (!lib || typeof lib.getDocument !== "function") {
      throw pdfError(
        "The PDF parser (pdf.js) didn’t load. Check your internet connection, reload the page, and try again."
      );
    }

    if (lib.GlobalWorkerOptions) {
      lib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
    }

    var pdf = null;

    try {
      var loadingTask;
      try {
        loadingTask = lib.getDocument({
          data: bytes,
          isEvalSupported: false,
          disableFontFace: true
        });
        pdf = await loadingTask.promise;
      } catch (openError) {
        throw pdfError(openErrorMessage(openError));
      }

      var pageCount = Number(pdf.numPages) || 0;
      if (pageCount < 1) {
        throw pdfError(CORRUPT_MESSAGE);
      }
      if (pageCount > MAX_PDF_PAGES) {
        throw pdfError(
          "This PDF has " + pageCount + " pages. The limit is " + MAX_PDF_PAGES +
          " pages — split the PDF and upload a section at a time."
        );
      }

      var pageLines = [];
      var textItemCount = 0;
      var pagesWithoutText = 0;

      for (var pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
        var lines = [];
        try {
          var page = await pdf.getPage(pageNumber);
          var content = await page.getTextContent();
          var items = collectItems(content);
          if (items.length) {
            textItemCount += items.length;
            lines = buildLines(items);
          }
        } catch (pageError) {
          lines = [];
        }

        if (!lines.length) {
          pagesWithoutText += 1;
        }
        pageLines.push(lines);
      }

      if (textItemCount === 0) {
        throw pdfError(SCANNED_MESSAGE);
      }

      var allSegments = [];
      var tableSegments = [];
      var page = 0;
      var lineIndex = 0;
      for (page = 0; page < pageLines.length; page += 1) {
        for (lineIndex = 0; lineIndex < pageLines[page].length; lineIndex += 1) {
          var lineSegments = pageLines[page][lineIndex].segments;
          for (var segIndex = 0; segIndex < lineSegments.length; segIndex += 1) {
            allSegments.push(lineSegments[segIndex]);
            if (lineSegments.length >= 2) {
              tableSegments.push(lineSegments[segIndex]);
            }
          }
        }
      }

      var columns = clusterColumns(tableSegments.length ? tableSegments : allSegments);
      if (!columns.length) {
        throw pdfError(SCANNED_MESSAGE);
      }

      var allRows = [];
      for (page = 0; page < pageLines.length; page += 1) {
        for (lineIndex = 0; lineIndex < pageLines[page].length; lineIndex += 1) {
          var line = pageLines[page][lineIndex];
          var row = [];
          for (var colIndex = 0; colIndex < columns.length; colIndex += 1) {
            row.push("");
          }

          for (var index = 0; index < line.segments.length; index += 1) {
            var segment = line.segments[index];
            var columnIndex = columnIndexForSegment(segment, columns);
            if (row[columnIndex]) {
              row[columnIndex] = normalizeText(row[columnIndex] + " " + segment.text);
            } else {
              row[columnIndex] = segment.text;
            }
          }

          if (populatedCount(row) > 0) {
            allRows.push(row);
          }
        }
      }

      if (!allRows.length) {
        throw pdfError(SCANNED_MESSAGE);
      }

      var headerIndex = -1;
      for (var rowIndex = 0; rowIndex < allRows.length; rowIndex += 1) {
        if (populatedCount(allRows[rowIndex]) >= 2) {
          headerIndex = rowIndex;
          break;
        }
      }

      var singleColumn = headerIndex === -1;
      var headerRow;
      var dataRows;
      var skippedAbove = 0;
      var repeatedHeaders = 0;

      if (singleColumn) {
        headerRow = allRows[0].slice();
        dataRows = allRows.slice(1);
      } else {
        headerRow = allRows[headerIndex].slice();
        skippedAbove = headerIndex;
        var headerKey = rowKey(headerRow);
        dataRows = [];
        for (var candidateIndex = headerIndex + 1; candidateIndex < allRows.length; candidateIndex += 1) {
          var candidate = allRows[candidateIndex].slice();
          if (rowKey(candidate) === headerKey) {
            repeatedHeaders += 1;
            continue;
          }
          dataRows.push(candidate);
        }
      }

      var width = columns.length;
      for (var h = 0; h < width; h += 1) {
        headerRow[h] = normalizeText(headerRow[h]);
      }
      for (var r = 0; r < dataRows.length; r += 1) {
        for (var c = 0; c < width; c += 1) {
          dataRows[r][c] = normalizeText(dataRows[r][c]);
        }
      }

      var notices = [];
      if (pagesWithoutText > 0) {
        notices.push(
          pagesWithoutText + " of " + pageCount + " PDF pages had no selectable text and " +
          (pagesWithoutText === 1 ? "was" : "were") + " skipped."
        );
      }
      if (repeatedHeaders > 0) {
        notices.push(
          "Skipped " + repeatedHeaders + " repeated header " +
          (repeatedHeaders === 1 ? "row" : "rows") + " on later pages."
        );
      }
      if (skippedAbove > 0) {
        notices.push(
          "Ignored " + skippedAbove + " line" + (skippedAbove === 1 ? "" : "s") +
          " above the detected table header (title or notes)."
        );
      }
      if (singleColumn) {
        notices.push("Only one column of text was detected; each line became one row.");
      }
      if (dataRows.length === 0) {
        notices.push("No data rows were found under the header. Use “Add row” if you need to enter data.");
      }

      return {
        headers: headerRow,
        rows: dataRows,
        confidence: computeConfidence(headerRow, dataRows, singleColumn),
        notices: notices,
        pages: pageCount,
        pagesWithoutText: pagesWithoutText
      };
    } catch (error) {
      if (error && error.isFriendly === true) {
        throw error;
      }
      throw pdfError(CORRUPT_MESSAGE);
    } finally {
      if (pdf) {
        try {
          await pdf.destroy();
        } catch (destroyError) {
          /* Nothing useful to do if cleanup fails. */
        }
      }
    }
  }

  namespace.pdfExtract = Object.freeze({
    MAX_PDF_PAGES: MAX_PDF_PAGES,
    PDF_WORKER_URL: PDF_WORKER_URL,
    extractPdf: extractPdf
  });
})();
