function epochToDate(epoch) 
{
  // Ensure epoch is a number
  epoch = Number(epoch);
  // Check if epoch is in seconds or milliseconds
  if (epoch < 10000000000) { // Assuming timestamps after year 2286 will be in milliseconds
    epoch *= 1000; // Convert seconds to milliseconds
  }
  return new Date(epoch);
}




function testEpoch()
{
  var date = epochToDate(1471423027.524) 
  var debug = true;
}

function isValidEmail(email) 
{
  // Use a regular expression to validate the email format
  var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; 
  return emailRegex.test(email);
}

function isValidDate(dateString) 
{
  var regex = /^\d{4}-\d{2}-\d{2}$/;  
  if (!regex.test(dateString)) 
  {
    return false;
  }
  var parts = dateString.split('-');
  var year = parseInt(parts[0], 10);
  var month = parseInt(parts[1], 10);
  var day = parseInt(parts[2], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) 
  {
    return false;
  }
  var date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== day) 
  {
    return false;
  }
  if (date >= new Date())
  {
    return false;
  }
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
    // Even rows = light purple tint, Odd rows = White
    const color = (rowNum % 2 === 0) ? "#f3f4ff" : "#ffffff";
    
    // Create a row of identical colors to fill the width
    colorArray.push(new Array(lastCol).fill(color));
  }
  
  sheet.getRange(startRow, 1, batchSize, lastCol).setBackgrounds(colorArray);
}