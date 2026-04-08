function findItemsSharedWith(emailAddress) 
{
  const query = `
    SELECT id, owner.user.email, creator.user.email, title, trashed, mime_type
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
    WHERE EXISTS (
      SELECT *
      FROM UNNEST(access.permissions) AS permission
      WHERE permission.email = '${emailAddress}')
  `;
  const options = {
    query: query,
    useLegacySql: false // Use standard SQL
  };
  const queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const resultCount = queryResults.getTotalRows();
  console.log(resultCount);
  const resultSchema = queryResults.getSchema();
  const rows = queryResults.getRows();
  var resultValues = new Array(resultCount);
  var tableRows = queryResults.getRows();
  console.log(tableRows.length)
  
  // Iterate through query results
  for (var i = 0; i < tableRows.length; i++) 
  {
    var cols = tableRows[i].getF();
    resultValues[i] = new Array(cols.length);
    // For each column, add values to the result array
    for (var j = 0; j < cols.length; j++) {
      resultValues[i][j] = cols[j].getV();
    }
  } 
  header = ["id", "owner.user.email", "creator.user.email", "title", "trashed", "mime_type"];
  resultValues.unshift(header);
  return resultValues;
}

function findItemsSharedWithDomain(domain)
{
  // The domain should be passed as the argument, e.g., 'yourcompany.com'
  //domain = 'gmail.com'; 

  const query = `
    SELECT id, owner.user.email, creator.user.email, title, trashed, mime_type
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
    WHERE EXISTS (
      SELECT *
      FROM UNNEST(access.permissions) AS permission
      -- Check if the domain in the permission matches the provided domain
      WHERE permission.domain = '${domain}')
  `;
  
  const options = {
    query: query,
    useLegacySql: false // Use standard SQL
  };
  console.log(query);
  const queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const resultCount = queryResults.getTotalRows();
  console.log(resultCount);
  const resultSchema = queryResults.getSchema();
  const rows = queryResults.getRows();
  
  // It's more conventional to use an empty array and push rows
  var resultValues = []; 
  var tableRows = queryResults.getRows();
  console.log(tableRows.length)
  
  // Iterate through query results
  for (var i = 0; i < tableRows.length; i++) 
  {
    var cols = tableRows[i].getF();
    var rowValues = [];
    // For each column, add values to the row array
    for (var j = 0; j < cols.length; j++) {
      rowValues.push(cols[j].getV());
    }
    resultValues.push(rowValues);
  } 
  
  header = ["id", "owner.user.email", "creator.user.email", "title", "trashed", "mime_type"];
  resultValues.unshift(header);
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  var sheet = ssheet.getSheetByName(domain);
    if (!sheet) 
    {
      sheet = ssheet.insertSheet(domain);
    }
    sheet.clearContents();
    sheet.getRange(1,1,resultValues.length,resultValues[0].length).setValues(resultValues);
  return resultValues;
}


function findItemsOwnedBy(emailAddress) 
{
  //emailAddress="p.roelant@laurens.nl";
  const query = `
    SELECT id, owner.user.email, creator.user.email, title, trashed, mime_type
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
    WHERE owner.user.email = '${emailAddress}'
  `;
  const options = {
    query: query,
    useLegacySql: false // Use standard SQL
  };
  const queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const resultCount = queryResults.getTotalRows();
  console.log(resultCount);
  const resultSchema = queryResults.getSchema();
  const rows = queryResults.getRows();
  var resultValues = new Array(resultCount);
  var tableRows = queryResults.getRows();
  console.log(tableRows.length)
  
  // Iterate through query results
  for (var i = 0; i < tableRows.length; i++) 
  {
    var cols = tableRows[i].getF();
    resultValues[i] = new Array(cols.length);
    // For each column, add values to the result array
    for (var j = 0; j < cols.length; j++) {
      resultValues[i][j] = cols[j].getV();
    }
  } 
  header = ["id", "owner.user.email", "creator.user.email", "title", "trashed", "mime_type"];
  resultValues.unshift(header);
  return resultValues;
}