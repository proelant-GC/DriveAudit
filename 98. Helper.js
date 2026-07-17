function epochToDate(epoch) {
  epoch = Number(epoch);
  if (epoch < 10000000000) { 
    epoch *= 1000; 
  }
  return new Date(epoch);
}

function testEpoch() {
  const date = epochToDate(1471423027.524); 
  const debug = true;
}

function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; 
  return emailRegex.test(email);
}

function isValidDate(dateString) {
  const regex = /^\d{4}-\d{2}-\d{2}$/;  
  if (!regex.test(dateString)) return false;
  
  const parts = dateString.split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== day) return false;
  if (date >= new Date()) return false;
  
  return true;
}                     

function logAction(message) {
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  let logSheet = ss.getSheetByName(LOG_STR);
  if (!logSheet) {
    logSheet = ss.insertSheet(LOG_STR);
  }
  logSheet.appendRow([new Date(), message]);
}

function applyManualBanding(sheet, startRow, batchSize, lastCol) {
  const colorArray = [];
  
  for (let r = 0; r < batchSize; r++) {
    const rowNum = startRow + r;
    const color = (rowNum % 2 === 0) ? "#f3f4ff" : "#ffffff";
    colorArray.push(new Array(lastCol).fill(color));
  }
  
  sheet.getRange(startRow, 1, batchSize, lastCol).setBackgrounds(colorArray);
}

/**
 * Central Helper function to run a BigQuery query and wait for completion.
 */
function runQuery_(query) {
  const options = { query: query, useLegacySql: false };
  let queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const jobId = queryResults.getJobReference().getJobId();

  let sleepTimeMs = 500;
  while (!queryResults.getJobComplete()) {
    Utilities.sleep(sleepTimeMs);
    sleepTimeMs *= 2;
    queryResults = BigQuery.Jobs.getQueryResults(PROJECT_ID, jobId);
  }

  return queryResults.getRows();
}

/**
 * Converts a microsecond timestamp string to a full ISO 8601 date string.
 */
function microsToISOString_(micros) {
  if (!micros) {
    return null;
  }
  const millis = Number(micros) / 1000;
  return new Date(millis).toISOString();
}

/**
 * Fetches domains from the TrustedDomains sheet and combines them with INTERNAL_DOMAINS.
 * Returns a deduplicated array of all domains that should be excluded from external reports.
 */
function getExcludedDomains() {
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  const sheet = ss.getSheetByName(TD_SHEET_NAME);
  let trustedDomains = [];
  
  if (sheet) {
    const lastRow = sheet.getLastRow();
    // Assuming Row 1 is a header. Only fetch if there's data in Row 2+
    if (lastRow > 1) {
      const data = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      trustedDomains = data.map(r => r[0].toString().trim().toLowerCase()).filter(String);
    }
  }
  
  // Combine internal and trusted domains, then use Set to remove any accidental duplicates
  const combined = [...INTERNAL_DOMAINS, ...trustedDomains];
  return [...new Set(combined)];
}