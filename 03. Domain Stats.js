/**
 * Lists unique domains shared with, filtering out blank and excluded domains,
 * including total files and S1-S4 DCL breakdowns.
 */
function listUniqueDomainsSharedWith(excludedDomains) {
  const excludedStr = excludedDomains.map(d => `'${d}'`).join(',');
  
  const query = `
    WITH FileLabels AS (
      SELECT 
        id,
        (SELECT fv.selection_value.display_name 
         FROM UNNEST(applied_labels) l, UNNEST(l.field_values) fv 
         WHERE fv.selection_value.display_name LIKE 'S%' LIMIT 1) AS dcl_label
      FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
      WHERE mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut')
    )
    SELECT
      p.domain,
      COUNT(DISTINCT t.id) AS total_files,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S1}' THEN t.id END) AS s1_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S2}' THEN t.id END) AS s2_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S3}' THEN t.id END) AS s3_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S4}' THEN t.id END) AS s4_count
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    LEFT JOIN FileLabels fl ON t.id = fl.id
    CROSS JOIN UNNEST(t.access.permissions) AS p
    WHERE p.domain IS NOT NULL 
      AND TRIM(p.domain) != '' 
      AND p.domain NOT IN (${excludedStr})
    GROUP BY p.domain
    ORDER BY total_files DESC
  `;
  
  const queryResultRows = runQuery_(query);
  const header = ["Shared With Domain", "Total Files", LABEL_S1, LABEL_S2, LABEL_S3, LABEL_S4];
  
  if (!queryResultRows) return [header];
  
  const resultValues = [header];
  for (const row of queryResultRows) {
    const cols = row.getF();
    resultValues.push([
      cols[0].getV(),
      parseInt(cols[1].getV(), 10) || 0,
      parseInt(cols[2].getV(), 10) || 0,
      parseInt(cols[3].getV(), 10) || 0,
      parseInt(cols[4].getV(), 10) || 0,
      parseInt(cols[5].getV(), 10) || 0
    ]);
  }
  return resultValues;
}

/**
 * Lists all unique users (emails) shared with, filtering out blanks,
 * extracting their domain natively in SQL.
 */
function listUniquePermissions() {
  const query = `
    WITH FileLabels AS (
      SELECT 
        id,
        (SELECT fv.selection_value.display_name 
         FROM UNNEST(applied_labels) l, UNNEST(l.field_values) fv 
         WHERE fv.selection_value.display_name LIKE 'S%' LIMIT 1) AS dcl_label
      FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
      WHERE mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut')
    )
    SELECT
      LOWER(p.email) AS email,
      SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] AS domain,
      COUNT(DISTINCT t.id) AS total_files,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S1}' THEN t.id END) AS s1_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S2}' THEN t.id END) AS s2_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S3}' THEN t.id END) AS s3_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S4}' THEN t.id END) AS s4_count
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    LEFT JOIN FileLabels fl ON t.id = fl.id
    CROSS JOIN UNNEST(t.access.permissions) AS p
    WHERE p.email IS NOT NULL 
      AND SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] IS NOT NULL 
      AND TRIM(SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)]) != ''
    GROUP BY email, domain
    ORDER BY total_files DESC
  `;
  
  const queryResultRows = runQuery_(query);
  const header = ["Shared With Email", "Domain", "Total Files", LABEL_S1, LABEL_S2, LABEL_S3, LABEL_S4];
  
  if (!queryResultRows) return [header];
  
  const resultValues = [header];
  for (const row of queryResultRows) {
    const cols = row.getF();
    resultValues.push([
      cols[0].getV(),
      cols[1].getV(),
      parseInt(cols[2].getV(), 10) || 0,
      parseInt(cols[3].getV(), 10) || 0,
      parseInt(cols[4].getV(), 10) || 0,
      parseInt(cols[5].getV(), 10) || 0,
      parseInt(cols[6].getV(), 10) || 0
    ]);
  }
  return resultValues;
}

/**
 * Lists external users shared with, dynamically filtering out excluded domains and blanks.
 */
function listUniqueExtPermissions(excludedDomains) {
  const excludedStr = excludedDomains.map(d => `'${d}'`).join(',');
  
  const query = `
    WITH FileLabels AS (
      SELECT 
        id,
        (SELECT fv.selection_value.display_name 
         FROM UNNEST(applied_labels) l, UNNEST(l.field_values) fv 
         WHERE fv.selection_value.display_name LIKE 'S%' LIMIT 1) AS dcl_label
      FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
      WHERE mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut')
    )
    SELECT
      LOWER(p.email) AS email,
      SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] AS domain,
      COUNT(DISTINCT t.id) AS total_files,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S1}' THEN t.id END) AS s1_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S2}' THEN t.id END) AS s2_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S3}' THEN t.id END) AS s3_count,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S4}' THEN t.id END) AS s4_count
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    LEFT JOIN FileLabels fl ON t.id = fl.id
    CROSS JOIN UNNEST(t.access.permissions) AS p
    WHERE p.email IS NOT NULL 
      AND SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] IS NOT NULL 
      AND TRIM(SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)]) != ''
      AND SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] NOT IN (${excludedStr})
    GROUP BY email, domain
    ORDER BY total_files DESC
  `;
  
  const queryResultRows = runQuery_(query);
  const header = ["Shared With Email", "Domain", "Total Files", LABEL_S1, LABEL_S2, LABEL_S3, LABEL_S4];
  
  if (!queryResultRows) return [header];
  
  const resultValues = [header];
  for (const row of queryResultRows) {
    const cols = row.getF();
    resultValues.push([
      cols[0].getV(),
      cols[1].getV(),
      parseInt(cols[2].getV(), 10) || 0,
      parseInt(cols[3].getV(), 10) || 0,
      parseInt(cols[4].getV(), 10) || 0,
      parseInt(cols[5].getV(), 10) || 0,
      parseInt(cols[6].getV(), 10) || 0
    ]);
  }
  return resultValues;
}

/**
 * Lists individual files shared via 'ANYONE' (Public Link) and extracts their specific DCL.
 */
function listFilesSharedPublic() {
  const query = `
    SELECT
      t.id,
      t.owner.user.email,
      t.title,
      t.create_time_micros,
      t.last_modified_time_micros,
      t.mime_type,
      (
        SELECT fv.selection_value.display_name 
        FROM UNNEST(t.applied_labels) l, UNNEST(l.field_values) fv 
        WHERE fv.selection_value.display_name LIKE 'S%' LIMIT 1
      ) AS Data_Classification_Label
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    WHERE EXISTS (
      SELECT 1
      FROM UNNEST(t.access.permissions) AS permission
      WHERE UPPER(permission.type) = 'ANYONE'
    )
    AND t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut') 
    AND t.trashed = FALSE
  `;

  const queryResultRows = runQuery_(query);
  const header = ["id", "owner.user.email", "title", "create_time_iso", "last_modified_time_iso", "mime_type", "Data_Classification_Label"];
  
  if (!queryResultRows) return [header];
  
  const resultValues = [header];
  for (const row of queryResultRows) {
    const cols = row.getF();
    resultValues.push([
      cols[0].getV(),
      cols[1].getV(),
      cols[2].getV(),
      cols[3].getV() ? microsToISOString_(cols[3].getV()) : '', 
      cols[4].getV() ? microsToISOString_(cols[4].getV()) : '',
      cols[5].getV(),
      cols[6].getV()
    ]);
  }
  return resultValues;
}

/**
 * Lists individual files shared via 'DOMAIN' Link and extracts their specific DCL.
 */
function listFilesSharedDomain() {
  const query = `
    SELECT DISTINCT 
      t.id, 
      t.owner.user.email, 
      t.title, 
      t.mime_type, 
      p.allow_file_discovery, 
      p.permission_id,
      p.domain, 
      p.email AS shared_with,
      (
        SELECT fv.selection_value.display_name 
        FROM UNNEST(t.applied_labels) l, UNNEST(l.field_values) fv 
        WHERE fv.selection_value.display_name LIKE 'S%' LIMIT 1
      ) AS Data_Classification_Label
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t,
    UNNEST(t.access.permissions) AS p
    WHERE EXISTS (
      SELECT 1
      FROM UNNEST(t.access.permissions) AS permission
      WHERE UPPER(permission.type) = 'DOMAIN'
    )
    AND UPPER(p.type) = 'DOMAIN'
    AND t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut') 
    AND t.trashed = FALSE
  `;
  
  const queryResultRows = runQuery_(query);
  const header = ["id", "owner.user.email", "title", "mime_type", "allow file discovery", "permission_ID", "domain", "shared with", "Data_Classification_Label"];
  
  if (!queryResultRows) return [header];
  
  const resultValues = [header];
  for (const row of queryResultRows) {
    const cols = row.getF();
    resultValues.push([
      cols[0].getV(),
      cols[1].getV(),
      cols[2].getV(),
      cols[3].getV(),
      cols[4].getV(),
      cols[5].getV(),
      cols[6].getV(),
      cols[7].getV(),
      cols[8].getV()
    ]);
  }
  return resultValues;
}