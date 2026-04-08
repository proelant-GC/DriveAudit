/**
 * Analyzes file permissions to count, per domain, how many files fall under each
 * data classification label.
 * This function is designed for Google Apps Script.
 *
 * Assumes PROJECT_ID, DATASET_ID, and TABLE_ID are defined globally.
 * For example:
 * const PROJECT_ID = 'drive-bq-export';
 * const DATASET_ID = 'Drive_export';
 * const TABLE_ID = 'inventory';
 *
 * @returns {Array<Array<string|number>>} A 2D array showing domains and the count of files for each DCL label.
 */
function countDCLperDomain() {
  // --- Step 1: Get all unique DCL labels to build the dynamic header ---
  const headerQuery = `
    SELECT DISTINCT
      IFNULL(field_value.selection_value.display_name, 'NULL_VALUE') AS dcl_label
    FROM
      \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
      LEFT JOIN UNNEST(t.applied_labels) AS label
      LEFT JOIN UNNEST(label.field_values) AS field_value
    WHERE
      t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut')
    ORDER BY
      dcl_label
  `;

  const dclLabels = runQuery_(headerQuery).map(row => row.getF()[0].getV());
  const header = ["shared with", "total files", ...dclLabels];

  // --- Step 2: Get the main data: counts of files per domain and DCL label ---
  const dataQuery = `
    SELECT
      p.domain,
      IFNULL(fv.selection_value.display_name, 'NULL_VALUE') AS dcl_label,
      COUNT(DISTINCT t.id) AS file_count
    FROM
      \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t,
      UNNEST(t.access.permissions) AS p
    LEFT JOIN
      UNNEST(t.applied_labels) AS l
    LEFT JOIN
      UNNEST(l.field_values) AS fv
    WHERE
      t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut')
      AND p.domain IS NOT NULL
    GROUP BY
      p.domain,
      dcl_label
    ORDER BY
      p.domain,
      dcl_label
  `;

  const queryResultRows = runQuery_(dataQuery);
  if (!queryResultRows) {
    console.log("No data returned from main query.");
    return [header]; // Return header only if no results
  }

  // --- Step 3: Process and pivot the data in JavaScript ---
  const domainData = new Map();

  // Iterate through query results to populate the map.
  for (const row of queryResultRows) {
    const cols = row.getF();
    const domain = cols[0].getV();
    const dclLabel = cols[1].getV();
    const count = parseInt(cols[2].getV(), 10);

    if (!domainData.has(domain)) {
      // Initialize a new entry for this domain if it's the first time we see it.
      const newEntry = { total_files: 0 };
      dclLabels.forEach(label => newEntry[label] = 0);
      domainData.set(domain, newEntry);
    }

    const currentDomainData = domainData.get(domain);
    currentDomainData[dclLabel] = count;
    currentDomainData.total_files += count;
  }

  // Convert the map into a 2D array for the final output.
  let resultValues = [];
  for (const [domain, counts] of domainData.entries()) {
    const row = [domain, counts.total_files];
    dclLabels.forEach(label => {
      row.push(counts[label] || 0);
    });
    resultValues.push(row);
  }
  
  // Sort the results by the total number of files in descending order.
  resultValues.sort((a, b) => b[1] - a[1]);

  resultValues.unshift(header);

  console.log(`Returning DCL counts for ${domainData.size} domains.`);
  return resultValues;
}

/**
 * Helper function to run a BigQuery query and wait for completion.
 * @param {string} query - The SQL query string.
 * @returns {Array} An array of row objects from the query result.
 * @private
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
 * Retrieves file records shared with a specific domain that have a specific DCL label.
 * This function is designed for Google Apps Script.
 *
 * Assumes PROJECT_ID, DATASET_ID, and TABLE_ID are defined globally.
 * For example:
 * const PROJECT_ID = 'drive-bq-export';
 * const DATASET_ID = 'Drive_export';
 * const TABLE_ID = 'inventory';
 *
 * @param {string} domain The domain to filter permissions by (e.g., 'gmail.com').
 * @param {string} dclLabel The DCL label to filter by (e.g., 'Confidential', or 'NULL_VALUE' for files with no label).
 * @returns {Array<Array<string|number|boolean>>} A 2D array of file details with a header row.
 */
function getFilesByDomainAndDCL(domain, dclLabel) {
  // This query finds files shared with a specific domain that also match a specific DCL label.
  // It groups by file to avoid duplicates and aggregates all permissions into a single field.
  const query = `
    SELECT
        t.id,
        t.owner.user.email,
        t.owner.shared_drive.id,
        t.creator.user.email,
        t.title,
        t.mime_type,
        t.create_time_micros,
        t.trashed,
        ARRAY_TO_STRING(ARRAY(SELECT p.email FROM UNNEST(t.access.permissions) p WHERE p.email IS NOT NULL), ', ') AS all_permissions
    FROM
        \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t,
        UNNEST(t.access.permissions) AS p
    LEFT JOIN
        UNNEST(t.applied_labels) AS l
    LEFT JOIN
        UNNEST(l.field_values) AS fv
    WHERE
        p.domain = '${domain}'
        AND t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut')
    GROUP BY
        t.id, t.owner.user.email, t.owner.shared_drive.id, t.creator.user.email, t.title, t.mime_type, t.create_time_micros, t.trashed, all_permissions
    HAVING
        -- This condition filters the grouped files to ensure at least one of their labels matches the target DCL label.
        -- LOGICAL_OR aggregates boolean checks across all rows within the group.
        LOGICAL_OR(IFNULL(fv.selection_value.display_name, 'NULL_VALUE') = '${dclLabel}')
  `;

  const queryResultRows = runQuery_(query); // Assumes runQuery_ helper function exists
  if (!queryResultRows) {
    console.log("No data returned from query.");
    return [
      ["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_iso", "trashed", "all_permissions"]
    ];
  }

  // --- Process the results into a 2D array ---
  const resultValues = [];
  const header = ["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_iso", "trashed", "all_permissions"];

  for (const row of queryResultRows) {
    const cols = row.getF();
    const processedRow = [
      cols[0].getV(), // id
      cols[1].getV(), // owner.user.email
      cols[2].getV(), // owner.shared_drive.id
      cols[3].getV(), // creator.user.email
      cols[4].getV(), // title
      cols[5].getV(), // mime_type
      microsToISOString_(cols[6].getV()), // create_time_micros converted to ISO
      cols[7].getV(), // trashed
      cols[8].getV()  // all_permissions
    ];
    resultValues.push(processedRow);
  }

  resultValues.unshift(header);
  console.log(`Returning ${resultValues.length - 1} records for domain '${domain}' and label '${dclLabel}'.`);
  return resultValues;
}

/**
 * Converts a microsecond timestamp string to a full ISO 8601 date string.
 * @param {string} micros - The timestamp in microseconds as a string.
 * @returns {string} The formatted ISO date string (e.g., "2023-10-27T10:00:00.000Z").
 * @private
 */
function microsToISOString_(micros) {
  if (!micros) {
    return null;
  }
  // Convert microseconds string to milliseconds number for the Date object
  const millis = Number(micros) / 1000;
  return new Date(millis).toISOString();
}

/**
 * Helper function to run a BigQuery query and wait for completion.
 * This should be defined elsewhere in your project.
 * @param {string} query - The SQL query string.
 * @returns {Array} An array of row objects from the query result.
 * @private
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
 * Retrieves file records shared with a specific domain that also have external permissions.
 *
 * @param {string} domain The domain to filter for (e.g., 'yourcompany.com').
 * @param {string[]} internalDomains An array of internal domains to be excluded from the external shares list.
 * @returns {Array<Array<string|number|boolean>>} A 2D array of file details with a header row.
 */
function getFilesByDomainWithExternalShares(domain, internalDomains) 
{
  // This query finds files shared with a specific domain, identifies their DCL label,
  // and lists any permissions that are NOT on the internal domains list.
  //domain = "erikweijers.nl"
  const internalDomainsString = internalDomains.map(d => `'${d}'`).join(', ');
  const query = `
    SELECT
        t.id,
        t.owner.user.email,
        t.owner.shared_drive.id,
        t.creator.user.email,
        t.title,
        t.mime_type,
        t.create_time_micros,
        t.trashed,
        IFNULL(fv.selection_value.display_name, 'NULL_VALUE') AS Data_Classification_Label,
        ARRAY_TO_STRING(
            ARRAY(
                SELECT p_ext.email
                FROM UNNEST(t.access.permissions) p_ext
                WHERE p_ext.domain IS NOT NULL AND p_ext.domain NOT IN (${internalDomainsString})
            ), ', '
        ) AS External_Permissions
    FROM
        \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t,
        UNNEST(t.access.permissions) AS p
    LEFT JOIN
        UNNEST(t.applied_labels) AS l
    LEFT JOIN
        UNNEST(l.field_values) AS fv
    WHERE
        p.domain = '${domain}'
        AND t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut')
    GROUP BY
        t.id, t.owner.user.email, t.owner.shared_drive.id, t.creator.user.email, t.title, t.mime_type, t.create_time_micros, t.trashed, Data_Classification_Label, External_Permissions
    HAVING
        External_Permissions IS NOT NULL AND External_Permissions != ''
  `;

  const queryResultRows = runQuery_(query);
  if (!queryResultRows) {
    console.log("No data returned from query.");
    return [
      ["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_iso", "trashed", "Data_Classification_Label", "External_Permissions"]
    ];
  }

  // --- Process the results into a 2D array ---
  const resultValues = [];
  const header = ["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_iso", "trashed", "Data_Classification_Label", "External_Permissions"];

  for (const row of queryResultRows) {
    const cols = row.getF();
    const processedRow = [
      cols[0].getV(), // id
      cols[1].getV(), // owner.user.email
      cols[2].getV(), // owner.shared_drive.id
      cols[3].getV(), // creator.user.email
      cols[4].getV(), // title
      cols[5].getV(), // mime_type
      microsToISOString_(cols[6].getV()), // create_time_micros converted to ISO
      cols[7].getV(), // trashed
      cols[8].getV(), // Data_Classification_Label
      cols[9].getV()  // External_Permissions
    ];
    resultValues.push(processedRow);
  }

  resultValues.unshift(header);
  console.log(`Returning ${resultValues.length - 1} records for domain '${domain}' with external shares.`);
  return resultValues;
}

/**
 * Finds files with the 'S3 - Internal Use' label that are shared with external accounts.
 * An external account is any account whose domain is not in the internalDomains list.
 *
 * @returns {Array<Array<string>>} A 2D array of files and the external permissions, including a header row.
 */
function findInternalFilesSharedExternally() {
  // --- Configuration ---
  const dclLabel = LABEL_S3;
  const internalDomains = INTERNAL_DOMAINS;

  // Format the domain list for the SQL 'NOT IN' clause.
  const domainList = internalDomains.map(d => `'${d}'`).join(', ');

  // This query finds files with a specific label that have at least one external permission.
  // It unnests permissions and labels to filter rows directly, which is more efficient
  // than grouping and then filtering.
  const query = `
    SELECT
        t.id AS file_id,
        t.title,
        t.owner.user.email AS owner_email,
        t.mime_type,
        t.create_time_micros,
        p.type AS permission_type,
        p.role AS permission_role,
        p.email AS shared_with_email,
        p.domain AS shared_with_domain
    FROM
        \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t,
        UNNEST(t.access.permissions) AS p
    WHERE
        t.trashed = FALSE
        AND t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut')
        -- Condition 1: The file MUST have the specified DCL label.
        AND EXISTS (
            SELECT 1
            FROM UNNEST(t.applied_labels) AS l, UNNEST(l.field_values) AS fv
            WHERE fv.selection_value.display_name = '${dclLabel}'
        )
        -- Condition 2: The permission must be for an external entity.
        -- We ignore the owner's own permission entry.
        AND p.role != 'owner'
        AND (
            p.type = 'anyone' -- Rule A: Flag any public sharing.
            OR (p.domain IS NOT NULL AND p.domain NOT IN (${domainList})) -- Rule B: Flag shares to non-internal domains.
            OR (
                -- Rule C: Flag shares to user/group emails where the domain is not internal.
                p.email IS NOT NULL
                AND REGEXP_CONTAINS(p.email, r'@') -- Ensure it's an email-like string
                AND SPLIT(p.email, '@')[SAFE_OFFSET(1)] NOT IN (${domainList})
            )
        )
  `;

  const queryResultRows = runQuery_(query); // Assumes runQuery_ helper function exists
  if (!queryResultRows) {
    console.log("No data returned from query. No externally shared internal files found.");
    return [
      ["File ID", "File Title", "Owner", "MIME Type", "Creation Time ISO", "Share Type", "Share Role", "Shared With Email", "Shared With Domain"]
    ];
  }

  // --- Process the results into a 2D array ---
  const resultValues = [];
  const header = ["File ID", "File Title", "Owner", "MIME Type", "Creation Time ISO", "Share Type", "Share Role", "Shared With Email", "Shared With Domain"];
  resultValues.push(header); // Add header to the results

  for (const row of queryResultRows) {
    const cols = row.getF();
    const processedRow = [
      cols[0].getV(), // file_id
      cols[1].getV(), // title
      cols[2].getV(), // owner_email
      cols[3].getV(), // mime_type
      microsToISOString_(cols[4].getV()), // create_time_micros converted to ISO
      cols[5].getV(), // permission_type
      cols[6].getV(), // permission_role
      cols[7].getV(), // shared_with_email
      cols[8].getV()  // shared_with_domain
    ];
    resultValues.push(processedRow);
  }
  
  console.log(`Found ${resultValues.length - 1} instances of internal files shared externally.`);
  return resultValues;
}



/**
 * Converts a microsecond timestamp string to a full ISO 8601 date string.
 * @param {string} micros - The timestamp in microseconds as a string.
 * @returns {string} The formatted ISO date string (e.g., "2023-10-27T10:00:00.000Z").
 * @private
 */
function microsToISOString_(micros) {
  if (!micros) {
    return null;
  }
  const millis = Number(micros) / 1000;
  return new Date(millis).toISOString();
}

/**
 * Helper function to run a BigQuery query and wait for completion.
 * @param {string} query - The SQL query string.
 * @returns {Array} An array of row objects from the query result.
 * @private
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

