(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};

  var STAGE_IDS = Object.freeze(["upload", "extract", "clean", "analyze", "export"]);
  var STAGE_LABELS = Object.freeze({
    upload: "Upload",
    extract: "Extract & Fix",
    clean: "Clean",
    analyze: "Analyze & Charts",
    export: "Export"
  });

  function createInitialState() {
    return {
      source: { fileName: "", fileType: "", size: 0 },
      raw: { headers: [], rows: [], confidence: [] },
      tableRows: [],
      headerRow: 0,
      tableErrors: [],
      ingestLog: [],
      headers: [],
      rows: [],
      types: [],
      titleCaseOverrides: {},
      log: [],
      removedRows: [],
      removedCols: [],
      report: {
        removedDupes: 0,
        removedEmptyRows: 0,
        removedEmptyCols: 0,
        filled: 0,
        trimmed: 0,
        normalized: 0,
        wordsConverted: 0
      },
      stage: "upload",
      unlocked: { upload: true },
      chart: null
    };
  }

  var currentState = createInitialState();

  function isStageId(stageId) {
    return STAGE_IDS.indexOf(stageId) !== -1;
  }

  function getState() {
    return currentState;
  }

  function resetState() {
    currentState = createInitialState();
    return currentState;
  }

  function getNextStage(stageId) {
    var index = STAGE_IDS.indexOf(stageId);
    return index >= 0 && index < STAGE_IDS.length - 1 ? STAGE_IDS[index + 1] : null;
  }

  function isUnlocked(stageId) {
    return isStageId(stageId) && currentState.unlocked[stageId] === true;
  }

  function unlockStage(stageId) {
    if (!isStageId(stageId) || currentState.unlocked[stageId] === true) {
      return false;
    }

    currentState.unlocked[stageId] = true;
    return true;
  }

  function enterStage(stageId) {
    if (!isUnlocked(stageId)) {
      return false;
    }

    currentState.stage = stageId;
    return true;
  }

  function advance() {
    var nextStage = getNextStage(currentState.stage);
    if (!nextStage) {
      return null;
    }

    var newlyUnlocked = unlockStage(nextStage);
    currentState.stage = nextStage;
    return { stage: nextStage, newlyUnlocked: newlyUnlocked };
  }

  namespace.state = Object.freeze({
    STAGE_IDS: STAGE_IDS,
    STAGE_LABELS: STAGE_LABELS,
    createInitialState: createInitialState,
    getState: getState,
    resetState: resetState,
    isStageId: isStageId,
    getNextStage: getNextStage,
    isUnlocked: isUnlocked,
    unlockStage: unlockStage,
    enterStage: enterStage,
    advance: advance
  });
})();
