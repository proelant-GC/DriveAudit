function listUniqueDomainsSharedWith() 
{
  const query = `
                WITH UnnestedEmails AS 
                 (
                  SELECT id,permission
                  FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`,
                  UNNEST(access.permissions) AS permission
                 ) SELECT permission.domain, COUNT(*) AS aantal
                FROM UnnestedEmails
                GROUP BY permission.domain
                ORDER BY 2 desc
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
  header = ["shared with", "number of files"];
  resultValues.unshift(header);
  return resultValues;
}


function listUniquePermissions() 
{
  const query = `
                WITH UnnestedEmails AS 
                 (
                  SELECT id,permission
                  FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`,
                  UNNEST(access.permissions) AS permission
                 ) SELECT  lower(permission.email) as email, COUNT(*) AS aantal
                FROM UnnestedEmails
                GROUP BY lower(permission.email)
                ORDER BY 2 desc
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
  // Iterate through query results to add the domain
  for (var i = 0; i < resultValues.length; i++) 
  {
    var row = resultValues[i];
    var email = row[0];
    if (email) 
    {
      var domain = email.split("@")[1];
    } else {
      var domain = "";
    }
    
    row.splice(1,0,domain);
  }  
  header = ["shared with", "domain", "number of files"];
  resultValues.unshift(header);
  return resultValues;
}

/**
 * Lists unique permissions on files, filtering out specified internal domains.
 * This function is designed for Google Apps Script.
 *
 * Assumes PROJECT_ID, DATASET_ID, and TABLE_ID are defined globally.
 * For example:
 * const PROJECT_ID = 'drive-bq-export';
 * const DATASET_ID = 'Drive_export';
 * const TABLE_ID = 'inventory';
 *
 * @param {string[]} internalDomains - An array of domain names to exclude from the results.
 * e.g., ["example.com", "yourcompany.com"]
 * @returns {Array<Array<string|number>>} A 2D array of external permissions with a header row.
 */
function listUniqueExtPermissions(internalDomains) {
  // This query unnests all permissions and counts the number of files shared with each unique email.
  //internalDomains=INTERNAL_DOMAINS;
  const query = `
    WITH UnnestedEmails AS (
      SELECT
        id,
        permission
      FROM
        \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`,
        UNNEST(access.permissions) AS permission
    )
    SELECT
      LOWER(permission.email) as email,
      COUNT(*) AS file_count
    FROM
      UnnestedEmails
    WHERE
      permission.email IS NOT NULL
    GROUP BY
      LOWER(permission.email)
    ORDER BY
      file_count DESC
  `;

  const options = {
    query: query,
    useLegacySql: false // Use standard SQL
  };

  // Execute the query using the BigQuery Advanced Service in Google Apps Script.
  const queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const jobId = queryResults.getJobReference().getJobId();

  // Wait for the query to complete.
  let sleepTimeMs = 500;
  while (!queryResults.getJobComplete()) {
    Utilities.sleep(sleepTimeMs);
    sleepTimeMs *= 2; // Exponential backoff
    queryResults = BigQuery.Jobs.getQueryResults(PROJECT_ID, jobId);
  }

  const rows = queryResults.getRows();
  if (!rows) {
      console.log("No rows returned.");
      return [["shared with", "domain", "number of files"]]; // Return header only
  }

  const externalPermissions = [];

  // Iterate through query results, extract domain, and filter out internal ones.
  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i].getF();
    const email = cols[0].getV();
    const count = cols[1].getV();

    if (email) {
      const domain = email.split("@")[1] || ""; // Get domain, or empty string if none

      // Check if the extracted domain is NOT in the internalDomains list.
      if (!internalDomains.includes(domain)) {
        // If it's an external domain, add it to our results array.
        externalPermissions.push([email, domain, count]);
      }
    }
  }

  // Define the header row for the final output.
  const header = ["shared with", "domain", "number of files"];
  externalPermissions.unshift(header);

  console.log(`Returning ${externalPermissions.length - 1} external permissions.`);
  return externalPermissions;
}

/**
 * Lists files shared with "anyone" and includes their data classification label.
 * This function queries a BigQuery audit table.
 * @returns {Array<Array<string>>} A 2D array of file details with a header row.
 */
function listFilesSharedPublic() {
    // These variables like PROJECT_ID must be defined in your script's scope
    // const PROJECT_ID = 'your-gcp-project-id';
    // const DATASET_ID = 'your_dataset_id';
    // const TABLE_ID = 'your_table_id';

    // 1. QUERY MODIFICATION: Added the new field using a scalar subquery.
    // This safely retrieves the display name of the first label found.
    // NOTE: The path 'labels' is a common schema for Drive audit logs. 
    // You may need to adjust it if your schema is different.
    const query = `
    SELECT
        t.id,
        t.owner.user.email,
        t.title,
        t.create_time_micros,
        t.last_modified_time_micros,
        t.mime_type,
        -- Correctly drilling down through the nested arrays
        (
          SELECT f.selection_value.display_name 
          FROM UNNEST(t.applied_labels) AS l, 
               UNNEST(l.field_values) AS f 
          WHERE f.selection_value.display_name IS NOT NULL 
          LIMIT 1
        ) AS Data_Classification_Label
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    WHERE EXISTS (
        SELECT 1
        FROM UNNEST(t.access.permissions) AS permission
        WHERE permission.type = "ANYONE"
    )
`;

    const request = {
        query: query,
        useLegacySql: false // Use standard SQL
    };

    const queryResults = BigQuery.Jobs.query(request, PROJECT_ID);
    const tableRows = queryResults.getRows();

    if (!tableRows) {
        console.log("No results found.");
        // Update the header here as well for the case of no results
        return [["id", "owner.user.email", "title", "create_time_micros", "last_modified_time_micros", "mime_type", "Data_Classification_Label"]];
    }
    
    console.log(`Processing ${tableRows.length} rows.`);

    const resultValues = [];
    
    // The rest of this processing loop doesn't need to change.
    // It will automatically handle the new column added by the query.
    for (let i = 0; i < tableRows.length; i++) {
        const cols = tableRows[i].f;
        const rowValues = [];
        
        for (let j = 0; j < cols.length; j++) {
            let value = cols[j].v;

            // This condition correctly handles the date columns,
            // which remain at indices 3 and 4.
            if (j === 3 || j === 4) {
                // Assuming epochToDate is a function you have defined elsewhere
                value = epochToDate(value); 
            }
            rowValues.push(value);
        }
        resultValues.push(rowValues);
    }

    // 2. HEADER MODIFICATION: Added the new column name to the header array.
    const header = ["id", "owner.user.email", "title", "create_time_micros", "last_modified_time_micros", "mime_type", "Data_Classification_Label"];
    resultValues.unshift(header); // Add header to the beginning of the array

    return resultValues;
}

/**
 * Example helper function to convert epoch microseconds to a readable date string.
 * @param {string|number} microSecondsEpoch The timestamp in microseconds.
 * @returns {string} A formatted date string.
 */
function epochToDate(microSecondsEpoch) {
    if (!microSecondsEpoch) return '';
    // BigQuery can return large numbers as strings, so convert to Number.
    // Divide by 1000 to get milliseconds for the JavaScript Date object.
    const milliSecondsEpoch = Number(microSecondsEpoch) / 1000;
    return new Date(milliSecondsEpoch).toISOString();
}

function listFilesSharedDomain() {
  const query = `
    SELECT DISTINCT 
      id, 
      owner.user.email, 
      title, 
      mime_type, 
      p.allow_file_discovery, 
      p.permission_id,
      p.domain, 
      p.email AS shared_with
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`,
    UNNEST(access.permissions) AS p
    WHERE EXISTS (
      SELECT 1
      FROM UNNEST(access.permissions) AS permission
      WHERE UPPER(permission.type) = 'DOMAIN'
    )
  `;
  
  const options = {
    query: query,
    useLegacySql: false // Use standard SQL
  };
  
  const queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const resultCount = parseInt(queryResults.getTotalRows(), 10) || 0;
  console.log(`listFilesSharedDomain total rows: ${resultCount}`);
  
  const resultValues = [];
  const tableRows = queryResults.getRows();
  
  // SAFE CHECK: Ensure tableRows is actually defined before accessing .length
  if (tableRows && tableRows.length > 0) {
    for (let i = 0; i < tableRows.length; i++) {
      const cols = tableRows[i].getF();
      const rowValues = [];
      
      for (let j = 0; j < cols.length; j++) {
        rowValues.push(cols[j].getV());
      }
      resultValues.push(rowValues);
    } 
  }
  
  // Safely prepend the header row even if the results are empty
  const header = ["id", "owner.user.email", "title", "mime_type", "allow file discovery", "permission_ID", "domain", "shared with"];
  resultValues.unshift(header);
  
  return resultValues;
}
