// File: 90. Tools
function processLargeSheet(sheet) {
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  
  try {
    lock.waitLock(20000); 
    
    const lastRow = sheet.getLastRow();
    const lastCol = sheet.getLastColumn();
    const maxRows = sheet.getMaxRows();
    const maxCols = sheet.getMaxColumns();

    if (lastRow === 0 || lastCol === 0) return;

    let startRow = parseInt(props.getProperty('LAST_PROCESSED_ROW')) || 1;

    // --- PHASE A: Structural Cleanup (Run once) ---
    if (startRow === 1) {
      logAction(`Architect: Cleaning & Formatting ${sheet.getName()}`);
      
      // 1. Remove Empty Columns at the end
      if (maxCols > lastCol) {
        sheet.deleteColumns(lastCol + 1, maxCols - lastCol);
      }

      // 2. Remove Empty Rows at the end (Ghost rows)
      if (maxRows > lastRow) {
        sheet.deleteRows(lastRow + 1, maxRows - lastRow);
        logAction(`Pruned ${maxRows - lastRow} empty rows from bottom.`);
      }

      // 3. Global Styles
      const dataRange = sheet.getRange(1, 1, lastRow, lastCol);
      dataRange.setFontFamily(FONT_FAMILY);
      
      // 4. Header Styling
      const header = sheet.getRange(1, 1, 1, lastCol);
      header.setFontWeight("bold")
            .setBackground('#6d9eeb') // Deep Purple/Blue Header
            .setFontColor('#ffffff');
      
      sheet.autoResizeColumns(1, lastCol);
    }

    // --- PHASE B: Manual Zebra Striping ---
    const CHUNK_SIZE = 1500; // Increased chunk size for efficiency
    for (let i = (startRow === 1 ? 2 : startRow); i <= lastRow; i += CHUNK_SIZE) {
      
      if ((new Date().getTime() - START_TIME) > MAX_RUNTIME_MS) {
        props.setProperty('LAST_PROCESSED_ROW', i.toString());
        logAction(`Check-pointing at row ${i}...`);
        return;
      }

      let batchSize = Math.min(CHUNK_SIZE, lastRow - i + 1);
      applyManualBanding(sheet, i, batchSize, lastCol);
    }

    props.deleteProperty('LAST_PROCESSED_ROW');
    logAction(`Success: ${sheet.getName()} is now optimized and formatted.`);
    
  } catch (e) {
    logAction(`CRITICAL ERROR: ${e.toString()}`);
  } finally {
    lock.releaseLock();
  }
}