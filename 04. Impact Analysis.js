/**
 * Analyzes file permissions to count, per domain, how many files fall under each
 * data classification label.
 */
function countDCLperDomain() {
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
    return [header]; 
  }

  const domainData = new Map();

  for (const row of queryResultRows) {
    const cols = row.getF();
    const domain = cols[0].getV();
    const dclLabel = cols[1].getV();
    const count = parseInt(cols[2].getV(), 10);

    if (!domainData.has(domain)) {
      const newEntry = { total_files: 0 };
      dclLabels.forEach(label => newEntry[label] = 0);
      domainData.set(domain, newEntry);
    }

    const currentDomainData = domainData.get(domain);
    currentDomainData[dclLabel] = count;
    currentDomainData.total_files += count;
  }

  let resultValues = [];
  for (const [domain, counts] of domainData.entries()) {
    const row = [domain, counts.total_files];
    dclLabels.forEach(label => {
      row.push(counts[label] || 0);
    });
    resultValues.push(row);
  }
  
  resultValues.sort((a, b) => b[1] - a[1]);
  resultValues.unshift(header);

  console.log(`Returning DCL counts for ${domainData.size} domains.`);
  return resultValues;
}

/**
 * Retrieves file records shared with a specific domain that have a specific DCL label.
 */
function getFilesByDomainAndDCL(domain, dclLabel) {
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
        LOGICAL_OR(IFNULL(fv.selection_value.display_name, 'NULL_VALUE') = '${dclLabel}')
  `;

  const queryResultRows = runQuery_(query); 
  if (!queryResultRows) {
    console.log("No data returned from query.");
    return [["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_iso", "trashed", "all_permissions"]];
  }

  const resultValues = [];
  const header = ["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_iso", "trashed", "all_permissions"];

  for (const row of queryResultRows) {
    const cols = row.getF();
    const processedRow = [
      cols[0].getV(), 
      cols[1].getV(), 
      cols[2].getV(), 
      cols[3].getV(), 
      cols[4].getV(), 
      cols[5].getV(), 
      microsToISOString_(cols[6].getV()), 
      cols[7].getV(), 
      cols[8].getV()  
    ];
    resultValues.push(processedRow);
  }

  resultValues.unshift(header);
  console.log(`Returning ${resultValues.length - 1} records for domain '${domain}' and label '${dclLabel}'.`);
  return resultValues;
}

/**
 * Retrieves file records shared with a specific domain that also have external permissions.
 */
function getFilesByDomainWithExternalShares(domain, internalDomains) {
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
    return [["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_iso", "trashed", "Data_Classification_Label", "External_Permissions"]];
  }

  const resultValues = [];
  const header = ["id", "owner.user.email", "owner.shared_drive.id", "creator.user.email", "title", "mime_type", "create_time_iso", "trashed", "Data_Classification_Label", "External_Permissions"];

  for (const row of queryResultRows) {
    const cols = row.getF();
    const processedRow = [
      cols[0].getV(), 
      cols[1].getV(), 
      cols[2].getV(), 
      cols[3].getV(), 
      cols[4].getV(), 
      cols[5].getV(), 
      microsToISOString_(cols[6].getV()), 
      cols[7].getV(), 
      cols[8].getV(), 
      cols[9].getV()  
    ];
    resultValues.push(processedRow);
  }

  resultValues.unshift(header);
  console.log(`Returning ${resultValues.length - 1} records for domain '${domain}' with external shares.`);
  return resultValues;
}

/**
 * Finds files with the 'S3 - Internal Use' label that are shared with external accounts.
 */
function findInternalFilesSharedExternally() {
  const dclLabel = LABEL_S3;
  const internalDomains = INTERNAL_DOMAINS;
  const domainList = internalDomains.map(d => `'${d}'`).join(', ');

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
        AND EXISTS (
            SELECT 1
            FROM UNNEST(t.applied_labels) AS l, UNNEST(l.field_values) AS fv
            WHERE fv.selection_value.display_name = '${dclLabel}'
        )
        AND p.role != 'owner'
        AND (
            p.type = 'anyone' 
            OR (p.domain IS NOT NULL AND p.domain NOT IN (${domainList})) 
            OR (
                p.email IS NOT NULL
                AND REGEXP_CONTAINS(p.email, r'@') 
                AND SPLIT(p.email, '@')[SAFE_OFFSET(1)] NOT IN (${domainList})
            )
        )
  `;

  const queryResultRows = runQuery_(query); 
  if (!queryResultRows) {
    console.log("No data returned from query. No externally shared internal files found.");
    return [["File ID", "File Title", "Owner", "MIME Type", "Creation Time ISO", "Share Type", "Share Role", "Shared With Email", "Shared With Domain"]];
  }

  const resultValues = [];
  const header = ["File ID", "File Title", "Owner", "MIME Type", "Creation Time ISO", "Share Type", "Share Role", "Shared With Email", "Shared With Domain"];
  resultValues.push(header); 

  for (const row of queryResultRows) {
    const cols = row.getF();
    const processedRow = [
      cols[0].getV(), 
      cols[1].getV(), 
      cols[2].getV(), 
      cols[3].getV(), 
      microsToISOString_(cols[4].getV()), 
      cols[5].getV(), 
      cols[6].getV(), 
      cols[7].getV(), 
      cols[8].getV()  
    ];
    resultValues.push(processedRow);
  }
  
  console.log(`Found ${resultValues.length - 1} instances of internal files shared externally.`);
  return resultValues;
}