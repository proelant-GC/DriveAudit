/**
 * Executes a BigQuery query to count unique label display names, including NULL values, and returns the results.
 * This function is designed for Google Apps Script.
 *
 * Assumes PROJECT_ID, DATASET_ID, and TABLE_ID are defined globally.
 * For example:
 * const PROJECT_ID = 'drive-bq-export';
 * const DATASET_ID = 'Drive_export';
 * const TABLE_ID = 'inventory';
 */
function countDCL() {
  // This SQL query counts each unique value in the specified field,
  // treating NULL values as a separate category labeled 'NULL_VALUE'.
  // It uses LEFT JOIN with UNNEST to include records that may not have labels,
  // and filters out any records that are folders.
  const query = `
    SELECT
        IFNULL(field_value.selection_value.display_name, 'NULL_VALUE') AS display_name,
        COUNT(*) AS value_count
    FROM
        \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
        LEFT JOIN UNNEST(applied_labels) AS label
        LEFT JOIN UNNEST(label.field_values) AS field_value
    WHERE
        mime_type != 'application/vnd.google-apps.folder'
    GROUP BY
        display_name
    ORDER BY
        value_count DESC
  `;

  const options = {
    query: query,
    useLegacySql: false // Use standard SQL, which is required for UNNEST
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

  const resultCount = queryResults.getTotalRows();
  console.log(`Found ${resultCount} unique values (including NULLs).`);

  const rows = queryResults.getRows();
  if (!rows) {
      console.log("No rows returned.");
      return [["display_name", "value_count"]]; // Return header only if no results
  }

  var resultValues = [];

  // Iterate through the query results and build the output array.
  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i].getF();
    const rowValues = [];
    // For each column, add its value to the row array.
    for (let j = 0; j < cols.length; j++) {
      rowValues.push(cols[j].getV());
    }
    resultValues.push(rowValues);
  }

  // Define the header row to match the columns from the SQL query.
  const header = ["display_name", "value_count"];
  resultValues.unshift(header);

  console.log("Returning result set with header.");
  return resultValues;
}


/**
 * Retrieves records from BigQuery that are not folders and have a NULL value for the specified label's display_name.
 * This function is designed for Google Apps Script.
 *
 * Assumes PROJECT_ID, DATASET_ID, and TABLE_ID are defined globally.
 * For example:
 * const PROJECT_ID = 'drive-bq-export';
 * const DATASET_ID = 'Drive_export';
 * const TABLE_ID = 'inventory';
 */
function getFilesWithNullLabel() {
  // This SQL query selects specific fields for files that are not folders
  // and where the selection_value.display_name is not set. It handles
  // files with no labels at all, or files where the specific label value is null.
  const query = `
    SELECT
        t.id,
        t.owner.user.email,
        t.owner.shared_drive.id,
        t.creator.user.email,
        t.title,
        t.mime_type,
        t.create_time_micros
    FROM
        \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
        LEFT JOIN UNNEST(t.applied_labels) AS label
        LEFT JOIN UNNEST(label.field_values) AS field_value
    WHERE
        t.mime_type != 'application/vnd.google-apps.folder'
    GROUP BY
        t.id,
        t.owner.user.email,
        t.owner.shared_drive.id,
        t.creator.user.email,
        t.title,
        t.mime_type,
        t.create_time_micros
    HAVING
        -- This condition ensures we only get files where no display_name is set.
        -- It counts non-null display_names for each file; a count of 0 means none exist.
        COUNT(field_value.selection_value.display_name) = 0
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

  const resultCount = queryResults.getTotalRows();
  console.log(`Found ${resultCount} records with a NULL display_name.`);

  const rows = queryResults.getRows();
  if (!rows) {
      console.log("No rows returned.");
      // Return header only if no results
      return [["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_micros"]];
  }

  var resultValues = [];

  // Iterate through the query results and build the output array.
  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i].getF();
    const rowValues = [];
    // For each column, add its value to the row array.
    for (let j = 0; j < cols.length; j++) {
      rowValues.push(cols[j].getV());
    }
    resultValues.push(rowValues);
  }

  // Define the header row to match the columns from the SQL query.
  const header = ["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_micros"];
  resultValues.unshift(header);

  console.log("Returning result set with header.");
  return resultValues;
}



/**
 * Executes a BigQuery query to count unique label display names, including NULL values, and returns the results.
 * This function is designed for Google Apps Script.
 *
 * Assumes PROJECT_ID, DATASET_ID, and TABLE_ID are defined globally.
 * For example:
 * const PROJECT_ID = 'drive-bq-export';
 * const DATASET_ID = 'Drive_export';
 * const TABLE_ID = 'inventory';
 */
function OLDcountDCL() {
  // This SQL query counts each unique value in the specified field,
  // treating NULL values as a separate category labeled 'NULL_VALUE'.
  // It uses LEFT JOIN with UNNEST to include records that may not have labels.
  const query = `
    SELECT
        IFNULL(field_value.selection_value.display_name, 'NULL_VALUE') AS display_name,
        COUNT(*) AS value_count
    FROM
        \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
        LEFT JOIN UNNEST(applied_labels) AS label
        LEFT JOIN UNNEST(label.field_values) AS field_value
    GROUP BY
        display_name
    ORDER BY
        value_count DESC
  `;

  const options = {
    query: query,
    useLegacySql: false // Use standard SQL, which is required for UNNEST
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

  const resultCount = queryResults.getTotalRows();
  console.log(`Found ${resultCount} unique values (including NULLs).`);

  const rows = queryResults.getRows();
  if (!rows) {
      console.log("No rows returned.");
      return [["display_name", "value_count"]]; // Return header only if no results
  }

  var resultValues = [];

  // Iterate through the query results and build the output array.
  for (let i = 0; i < rows.length; i++) {
    const cols = rows[i].getF();
    const rowValues = [];
    // For each column, add its value to the row array.
    for (let j = 0; j < cols.length; j++) {
      rowValues.push(cols[j].getV());
    }
    resultValues.push(rowValues);
  }

  // Define the header row to match the columns from the SQL query.
  const header = ["display_name", "value_count"];
  resultValues.unshift(header);

  console.log("Returning result set with header.");
  return resultValues;
}