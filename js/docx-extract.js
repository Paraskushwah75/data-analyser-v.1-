(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};

  var MAX_TABLE_COLUMNS = 200;
  var MAX_COLUMN_SPAN = 100;
  var MAX_ROW_SPAN = 5000;

  var CORRUPT_MESSAGE =
    "We couldn’t read that Word document. It may be damaged or not a real .docx file.";
  var PROTECTED_MESSAGE =
    "This Word file is password-protected or saved in the older .doc format. Remove the password or save it as an unencrypted .docx, then upload again.";
  var EMPTY_MESSAGE =
    "This Word document doesn’t contain any readable text or tables. If it’s scanned or image-only, export a text-based version or retype it as a CSV.";
  var PARSER_MESSAGE =
    "The Word parser (mammoth) didn’t load. Check your internet connection, reload the page, and try again.";

  var BLOCK_TAGS = {
    ADDRESS: true,
    ARTICLE: true,
    ASIDE: true,
    BLOCKQUOTE: true,
    DD: true,
    DIV: true,
    DL: true,
    DT: true,
    FIGCAPTION: true,
    FIGURE: true,
    FOOTER: true,
    H1: true,
    H2: true,
    H3: true,
    H4: true,
    H5: true,
    H6: true,
    HEADER: true,
    LI: true,
    MAIN: true,
    NAV: true,
    OL: true,
    P: true,
    PRE: true,
    SECTION: true,
    TABLE: true,
    TD: true,
    TH: true,
    TR: true,
    UL: true
  };

  function docxError(message) {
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

  function toByteView(input) {
    if (input instanceof ArrayBuffer) {
      return new Uint8Array(input);
    }
    if (input instanceof Uint8Array) {
      return input;
    }
    if (typeof ArrayBuffer !== "undefined" && ArrayBuffer.isView && ArrayBuffer.isView(input)) {
      return new Uint8Array(input.buffer, input.byteOffset || 0, input.byteLength);
    }
    return new Uint8Array(0);
  }

  function toArrayBuffer(input, bytes) {
    if (input instanceof ArrayBuffer) {
      return input;
    }
    if (bytes.length === input.byteLength) {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
    return bytes.slice().buffer;
  }

  function startsWith(bytes, signature) {
    if (bytes.length < signature.length) {
      return false;
    }
    for (var index = 0; index < signature.length; index += 1) {
      if (bytes[index] !== signature[index]) {
        return false;
      }
    }
    return true;
  }

  function isZipContainer(bytes) {
    return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
      startsWith(bytes, [0x50, 0x4b, 0x05, 0x06]) ||
      startsWith(bytes, [0x50, 0x4b, 0x07, 0x08]);
  }

  function isCfbContainer(bytes) {
    return startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  }

  function clampSpan(rawValue, max) {
    var parsed = parseInt(rawValue, 10);
    if (!isFinite(parsed) || parsed < 1) {
      return 1;
    }
    return Math.min(parsed, max);
  }

  /* -----------------------------------------------------------------------
     Text extraction from inert parsed HTML cells
     ----------------------------------------------------------------------- */

  function extractNodeText(node) {
    var parts = [];

    function walk(current) {
      if (!current) {
        return;
      }
      if (current.nodeType === 3) {
        if (current.nodeValue) {
          parts.push(current.nodeValue);
        }
        return;
      }
      if (current.nodeType !== 1) {
        return;
      }

      var tag = String(current.nodeName || "").toUpperCase();
      if (tag === "BR") {
        parts.push(" ");
        return;
      }

      var isBlock = Boolean(BLOCK_TAGS[tag]);
      if (isBlock) {
        parts.push(" ");
      }

      var child = current.firstChild;
      while (child) {
        walk(child);
        child = child.nextSibling;
      }

      if (isBlock) {
        parts.push(" ");
      }
    }

    walk(node);
    return normalizeText(parts.join(""));
  }

  function isBlankRow(row) {
    for (var index = 0; index < row.length; index += 1) {
      if (row[index] !== "") {
        return false;
      }
    }
    return true;
  }

  function trimBlankRows(rows) {
    var start = 0;
    var end = rows.length;
    while (start < end && isBlankRow(rows[start])) {
      start += 1;
    }
    while (end > start && isBlankRow(rows[end - 1])) {
      end -= 1;
    }
    return rows.slice(start, end);
  }

  /* -----------------------------------------------------------------------
     Convert one HTML table into a rectangular matrix
     ----------------------------------------------------------------------- */

  function buildTableMatrix(table) {
    var rowElements = table && table.rows ? table.rows : null;
    if (!rowElements || rowElements.length === 0) {
      return null;
    }

    var values = [];
    var occupied = [];
    var activeSpans = [];
    var rowCount = rowElements.length;
    var maxColumnsSeen = 0;

    for (var rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
      values[rowIndex] = [];
      occupied[rowIndex] = [];

      for (var spanIndex = 0; spanIndex < activeSpans.length; spanIndex += 1) {
        var span = activeSpans[spanIndex];
        if (rowIndex < span.endRow && span.col < MAX_TABLE_COLUMNS) {
          occupied[rowIndex][span.col] = true;
          if (typeof values[rowIndex][span.col] === "undefined") {
            values[rowIndex][span.col] = "";
          }
        }
      }

      var cells = rowElements[rowIndex].cells || [];
      var column = 0;

      for (var cellIndex = 0; cellIndex < cells.length; cellIndex += 1) {
        while (column < MAX_TABLE_COLUMNS && occupied[rowIndex][column]) {
          column += 1;
        }
        if (column >= MAX_TABLE_COLUMNS) {
          break;
        }

        var cell = cells[cellIndex];
        var text = extractNodeText(cell);
        var colSpan = clampSpan(cell.getAttribute("colspan"), MAX_COLUMN_SPAN);
        var rowSpan = clampSpan(cell.getAttribute("rowspan"), MAX_ROW_SPAN);

        for (var offset = 0; offset < colSpan && column + offset < MAX_TABLE_COLUMNS; offset += 1) {
          var targetColumn = column + offset;
          occupied[rowIndex][targetColumn] = true;
          values[rowIndex][targetColumn] = offset === 0 ? text : "";
          if (rowSpan > 1) {
            activeSpans.push({
              col: targetColumn,
              endRow: Math.min(rowCount, rowIndex + rowSpan)
            });
          }
        }

        column += colSpan;
        if (column > maxColumnsSeen) {
          maxColumnsSeen = column;
        }
      }
    }

    if (maxColumnsSeen > MAX_TABLE_COLUMNS) {
      maxColumnsSeen = MAX_TABLE_COLUMNS;
    }

    var width = 0;
    for (var r = 0; r < rowCount; r += 1) {
      var rowValues = values[r] || [];
      for (var c = 0; c < rowValues.length && c < MAX_TABLE_COLUMNS; c += 1) {
        if (typeof rowValues[c] === "string" && rowValues[c] !== "" && c + 1 > width) {
          width = c + 1;
        }
      }
    }

    if (width === 0) {
      return null;
    }

    var matrix = [];
    for (var rowBuild = 0; rowBuild < rowCount; rowBuild += 1) {
      var outputRow = [];
      for (var colBuild = 0; colBuild < width; colBuild += 1) {
        var cellValue = values[rowBuild] ? values[rowBuild][colBuild] : "";
        outputRow.push(typeof cellValue === "string" ? normalizeText(cellValue) : "");
      }
      matrix.push(outputRow);
    }

    matrix = trimBlankRows(matrix);
    if (!matrix.length) {
      return null;
    }

    return {
      rows: matrix,
      width: width,
      cellCount: matrix.length * width
    };
  }

  function chooseLargestTable(doc) {
    var tables = doc.querySelectorAll("table");
    var candidates = [];
    var best = null;

    for (var index = 0; index < tables.length; index += 1) {
      var matrix = buildTableMatrix(tables[index]);
      if (!matrix) {
        continue;
      }
      candidates.push(matrix);
      if (!best ||
          matrix.cellCount > best.cellCount ||
          (matrix.cellCount === best.cellCount && matrix.rows.length > best.rows.length) ||
          (matrix.cellCount === best.cellCount && matrix.rows.length === best.rows.length &&
            matrix.width > best.width)) {
        best = matrix;
      }
    }

    return {
      best: best,
      tableCount: candidates.length,
      totalTableElements: tables.length
    };
  }

  /* -----------------------------------------------------------------------
     Paragraph fallback when the document has no usable table
     ----------------------------------------------------------------------- */

  async function extractParagraphs(arrayBuffer, mammoth, messageList) {
    if (typeof mammoth.extractRawText !== "function") {
      throw docxError(CORRUPT_MESSAGE);
    }

    var result;
    try {
      result = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
    } catch (error) {
      if (error && error.isFriendly === true) {
        throw error;
      }
      throw docxError(CORRUPT_MESSAGE);
    }

    var rawText = result && typeof result.value === "string" ? result.value : "";
    var lines = rawText.split(/\r?\n+/);
    var paragraphs = [];

    for (var index = 0; index < lines.length; index += 1) {
      var text = normalizeText(lines[index]);
      if (text) {
        paragraphs.push(text);
      }
    }

    if (!paragraphs.length) {
      throw docxError(EMPTY_MESSAGE);
    }

    return {
      headers: ["Text"],
      rows: paragraphs.map(function (line) {
        return [line];
      }),
      confidence: [65],
      notices: messageList.concat([
        "No table was found in this Word document, so each non-empty paragraph became one row under a single “Text” column. Check the extraction carefully."
      ]),
      mode: "paragraphs"
    };
  }

  /* -----------------------------------------------------------------------
     Main extraction
     ----------------------------------------------------------------------- */

  async function extractDocx(input) {
    var mammoth = window.mammoth;
    if (!mammoth || typeof mammoth.convertToHtml !== "function") {
      throw docxError(PARSER_MESSAGE);
    }

    var bytes = toByteView(input);
    if (bytes.length === 0) {
      throw docxError("That file is empty (0 bytes).");
    }

    if (!isZipContainer(bytes)) {
      if (isCfbContainer(bytes)) {
        throw docxError(PROTECTED_MESSAGE);
      }
      throw docxError(CORRUPT_MESSAGE);
    }

    if (typeof window.DOMParser !== "function") {
      throw docxError(CORRUPT_MESSAGE);
    }

    var arrayBuffer = toArrayBuffer(input, bytes);
    var html;
    try {
      var result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
      html = result && typeof result.value === "string" ? result.value : "";
    } catch (error) {
      if (error && error.isFriendly === true) {
        throw error;
      }
      throw docxError(CORRUPT_MESSAGE);
    }

    var doc;
    try {
      doc = new window.DOMParser().parseFromString(html, "text/html");
    } catch (parseError) {
      throw docxError(CORRUPT_MESSAGE);
    }

    if (!doc || !doc.body) {
      throw docxError(CORRUPT_MESSAGE);
    }

    var tableChoice = chooseLargestTable(doc);
    if (tableChoice.best) {
      var matrix = tableChoice.best;
      var headers = matrix.rows[0].slice();
      var notices = [];

      if (tableChoice.tableCount > 1) {
        notices.push(
          "Found " + tableChoice.tableCount + " non-empty tables in this Word document; used the largest one (" +
          matrix.rows.length + " rows × " + matrix.width + " columns including the header)."
        );
      }

      return {
        headers: headers,
        rows: matrix.rows.slice(1).map(function (row) {
          return row.slice();
        }),
        confidence: headers.map(function () {
          return 100;
        }),
        notices: notices,
        tables: tableChoice.tableCount,
        mode: "table"
      };
    }

    return await extractParagraphs(arrayBuffer, mammoth, []);
  }

  namespace.docxExtract = Object.freeze({
    extractDocx: extractDocx
  });
})();
