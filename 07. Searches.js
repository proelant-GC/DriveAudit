function findItemsSharedWith(emailAddress) {
  const query = `
    SELECT 
      id, 
      owner.user.email, 
      creator.user.email, 
      title, 
      trashed, 
      mime_type,
      ARRAY_TO_STRING(
        ARRAY(
          SELECT 
            CASE 
              WHEN UPPER(p.type) = 'ANYONE' THEN 'PUBLIC LINK - ' || p.role
              WHEN UPPER(p.type) = 'DOMAIN' THEN 'INTERNAL LINK - ' || p.role
              ELSE IFNULL(p.email, 'Unknown') || ' - ' || p.role
            END
          FROM UNNEST(access.permissions) AS p
          WHERE p.email IS NOT NULL OR UPPER(p.type) IN ('ANYONE', 'DOMAIN')
          ORDER BY CASE WHEN LOWER(p.email) = LOWER('${emailAddress}') THEN 0 ELSE 1 END ASC, p.email ASC
        ), '\\n'
      ) AS Permissions
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
    WHERE EXISTS (
      SELECT 1
      FROM UNNEST(access.permissions) AS permission
      WHERE permission.email = '${emailAddress}'
    )
  `;
  
  const options = {
    query: query,
    useLegacySql: false 
  };
  
  const queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const resultCount = parseInt(queryResults.getTotalRows(), 10) || 0;
  console.log(`findItemsSharedWith total rows: ${resultCount}`);
  
  const resultValues = [];
  const tableRows = queryResults.getRows();
  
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
  
  const header = ["id", "owner.user.email", "creator.user.email", "title", "trashed", "mime_type", "Permissions"];
  resultValues.unshift(header);
  
  return resultValues;
}

function findItemsSharedWithDomain(domain) {
  const query = `
    SELECT 
      id, 
      owner.user.email, 
      creator.user.email, 
      title, 
      trashed, 
      mime_type,
      ARRAY_TO_STRING(
        ARRAY(
          SELECT 
            CASE 
              WHEN UPPER(p.type) = 'ANYONE' THEN 'PUBLIC LINK - ' || p.role
              WHEN UPPER(p.type) = 'DOMAIN' THEN 'INTERNAL LINK - ' || p.role
              ELSE IFNULL(p.email, 'Unknown') || ' - ' || p.role
            END
          FROM UNNEST(access.permissions) AS p
          WHERE p.email IS NOT NULL OR UPPER(p.type) IN ('ANYONE', 'DOMAIN')
          ORDER BY p.email ASC
        ), '\\n'
      ) AS Permissions
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
    WHERE EXISTS (
      SELECT 1
      FROM UNNEST(access.permissions) AS permission
      WHERE permission.domain = '${domain}'
    )
  `;
  
  const options = {
    query: query,
    useLegacySql: false 
  };
  
  console.log(query);
  const queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const resultCount = parseInt(queryResults.getTotalRows(), 10) || 0;
  console.log(`findItemsSharedWithDomain total rows: ${resultCount}`);
  
  const resultValues = []; 
  const tableRows = queryResults.getRows();
  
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
  
  const header = ["id", "owner.user.email", "creator.user.email", "title", "trashed", "mime_type", "Permissions"];
  resultValues.unshift(header);
  
  return resultValues;
}

function findItemsOwnedBy(emailAddress) {
  const query = `
    SELECT 
      id, 
      owner.user.email, 
      creator.user.email, 
      title, 
      trashed, 
      mime_type,
      ARRAY_TO_STRING(
        ARRAY(
          SELECT 
            CASE 
              WHEN UPPER(p.type) = 'ANYONE' THEN 'PUBLIC LINK - ' || p.role
              WHEN UPPER(p.type) = 'DOMAIN' THEN 'INTERNAL LINK - ' || p.role
              ELSE IFNULL(p.email, 'Unknown') || ' - ' || p.role
            END
          FROM UNNEST(access.permissions) AS p
          WHERE p.email IS NOT NULL OR UPPER(p.type) IN ('ANYONE', 'DOMAIN')
          ORDER BY CASE WHEN LOWER(p.email) = LOWER('${emailAddress}') THEN 0 ELSE 1 END ASC, p.email ASC
        ), '\\n'
      ) AS Permissions
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
    WHERE owner.user.email = '${emailAddress}'
  `;
  
  const options = {
    query: query,
    useLegacySql: false 
  };
  
  const queryResults = BigQuery.Jobs.query(options, PROJECT_ID);
  const resultCount = parseInt(queryResults.getTotalRows(), 10) || 0;
  console.log(`findItemsOwnedBy total rows: ${resultCount}`);
  
  const resultValues = [];
  const tableRows = queryResults.getRows();
  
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
  
  const header = ["id", "owner.user.email", "creator.user.email", "title", "trashed", "mime_type", "Permissions"];
  resultValues.unshift(header);
  
  return resultValues;
}