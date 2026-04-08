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

      // 3. Freeze Header Row
      sheet.setFrozenRows(1);

      // 4. Global Styles - Set Font, Alignment, and temporarily CLIP for resizing
      const dataRange = sheet.getRange(1, 1, lastRow, lastCol);
      dataRange.setFontFamily(FONT_FAMILY)
               .setVerticalAlignment('top')
               .setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP); 
      
      // 5. Header Styling
      const header = sheet.getRange(1, 1, 1, lastCol);
      header.setFontWeight("bold")
            .setBackground('#6d9eeb') 
            .setFontColor('#ffffff');
      
      // 6. Column Sizing (Auto-resize unwrapped text, then cap)
      sheet.autoResizeColumns(1, lastCol);
      
      // Enforce minimum and maximum widths
      for (let col = 1; col <= lastCol; col++) {
        const width = sheet.getColumnWidth(col);
        if (width > 750) {
          sheet.setColumnWidth(col, 750);
        } else if (width < 150) {
          sheet.setColumnWidth(col, 150); // Prevents columns from becoming unreadably narrow
        }
      }

      // 7. Apply WRAP strategy AFTER sizing is locked in
      dataRange.setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
    }

    // --- PHASE B: Manual Zebra Striping ---
    const CHUNK_SIZE = 1500; 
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