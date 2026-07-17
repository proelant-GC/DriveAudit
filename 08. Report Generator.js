/**
 * Main function to orchestrate the creation of the Google Doc Executive Summary.
 */
function generateExecutiveSummary() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  
  try {
    csheet.toast('Generating Executive Summary. This requires querying millions of rows, please wait ~30 seconds...', 'Report Started', 30);
    
    // 1. Gather Data 
    const excludedDomains = getExcludedDomains(); // Fetches Internal + Trusted domains
    
    const totals = getReportTotals_();
    const ageData = countFilesByAgeAndDCL(); 
    
    // Use the dedicated Report Generator helpers to get summarized Link Sharing Data
    const publicLinkData = getLinkSharingSummary_('Public Link (ANYONE)', 'ANYONE'); 
    const domainLinkData = getLinkSharingSummary_('Domain Link (Internal)', 'DOMAIN'); 
    
    const topDomains = getTopExternal_('domain', excludedDomains);
    const topUsers = getTopExternal_('user', excludedDomains);
    const topExtS1 = getTopUsersByLabel_(LABEL_S1, false, excludedDomains);
    const topExtS2 = getTopUsersByLabel_(LABEL_S2, false, excludedDomains);
    const topExtS3 = getTopUsersByLabel_(LABEL_S3, false, excludedDomains);
    const topOwnerS1 = getTopUsersByLabel_(LABEL_S1, true, excludedDomains);
    const topOwnerS2 = getTopUsersByLabel_(LABEL_S2, true, excludedDomains);

    csheet.toast('Data fetched successfully! Generating formatting in Google Docs...', 'Compiling Document', 10);

    // 2. Create the Document
    const docName = 'Drive Audit Executive Summary - ' + new Date().toLocaleDateString();
    const doc = DocumentApp.create(docName);
    const body = doc.getBody();

    // Set Page Orientation to Landscape (A4) and reduce margins to 0.5 inches
    body.setPageWidth(841.89);
    body.setPageHeight(595.28);
    body.setMarginTop(36);
    body.setMarginBottom(36);
    body.setMarginLeft(36);
    body.setMarginRight(36);

    // 3. Document Styling
    const title = body.insertParagraph(0, '🛡️ Google Drive Audit: Executive Summary');
    title.setHeading(DocumentApp.ParagraphHeading.TITLE).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    body.appendParagraph(`Report Generated on: ${new Date().toLocaleString()}`).setAlignment(DocumentApp.HorizontalAlignment.CENTER);
    body.appendHorizontalRule();

    // Section 1: Global Overview
    body.appendParagraph('1. Global Overview').setHeading(DocumentApp.ParagraphHeading.HEADING1);
    body.appendParagraph(`Total Active Files (Excluding Folders/Shortcuts/Trashed): ${Number(totals.total).toLocaleString('en-US')}`);
    body.appendListItem(`${LABEL_S1}: ${Number(totals.s1).toLocaleString('en-US')} files`);
    body.appendListItem(`${LABEL_S2}: ${Number(totals.s2).toLocaleString('en-US')} files`);
    body.appendListItem(`${LABEL_S3}: ${Number(totals.s3).toLocaleString('en-US')} files`);
    body.appendListItem(`${LABEL_S4}: ${Number(totals.s4).toLocaleString('en-US')} files`);

    // Section 2: File Age Analysis
    body.appendParagraph('2. File Age Analysis (Based on Last Edit)').setHeading(DocumentApp.ParagraphHeading.HEADING1);
    appendStyledTable_(body, 'File Age Distribution & Data Classification', ageData);

    // Section 3: Link Sharing Exposure
    body.appendParagraph('3. Link Sharing Exposure').setHeading(DocumentApp.ParagraphHeading.HEADING1);
    appendStyledTable_(body, 'Files Shared via Public Link', publicLinkData);
    appendStyledTable_(body, 'Files Shared via Domain Link', domainLinkData);

    // Section 4: External Sharing Exposure
    body.appendParagraph('4. External Sharing Exposure').setHeading(DocumentApp.ParagraphHeading.HEADING1);
    appendStyledTable_(body, 'Top 10 External Domains Shared With (Excl. Trusted)', topDomains);
    appendStyledTable_(body, 'Top 10 External Users Shared With (Excl. Trusted)', topUsers);

    // Section 5: High-Risk External Exposure
    body.appendParagraph('5. High-Risk External Exposure (Specific Labels)').setHeading(DocumentApp.ParagraphHeading.HEADING1);
    appendStyledTable_(body, `Top 10 External Users with [${LABEL_S1}] Access`, topExtS1);
    appendStyledTable_(body, `Top 10 External Users with [${LABEL_S2}] Access`, topExtS2);
    appendStyledTable_(body, `Top 10 External Users with [${LABEL_S3}] Access`, topExtS3);

    // Section 6: High-Risk Internal Ownership
    body.appendParagraph('6. High-Risk Internal Ownership').setHeading(DocumentApp.ParagraphHeading.HEADING1);
    appendStyledTable_(body, `Top 10 File Owners of [${LABEL_S1}] Files`, topOwnerS1);
    appendStyledTable_(body, `Top 10 File Owners of [${LABEL_S2}] Files`, topOwnerS2);

    doc.saveAndClose();
    const docUrl = doc.getUrl();

    logAction(`SUCCESS | Function: generateExecutiveSummary | URL: ${docUrl}`);
    
    // Display the URL in a friendly pop-up
    const htmlOutput = HtmlService.createHtmlOutput(`<div style="font-family: Arial; padding: 10px;">
        <h3>✅ Report Generated Successfully</h3>
        <p>Your Executive Summary has been saved to your root Google Drive.</p>
        <a href="${docUrl}" target="_blank" style="display:inline-block; padding:10px 20px; background:#1a73e8; color:white; text-decoration:none; border-radius:4px;">Open Report</a>
      </div>`)
      .setWidth(400)
      .setHeight(200);
    SpreadsheetApp.getUi().showModalDialog(htmlOutput, 'Drive Audit Report');

  } catch (error) {
    logAction(`ERROR | Function: generateExecutiveSummary | Details: ${error.message}`);
    ui.alert('An error occurred during report generation. Check the Logs tab for details.\n\nError: ' + error.message);
  }
}

// ==========================================
// BIGQUERY HELPER QUERIES FOR THE DOC
// ==========================================

function getReportTotals_() {
  const query = `
    SELECT
      COUNT(DISTINCT t.id) AS total_files,
      COUNT(DISTINCT CASE WHEN fv.selection_value.display_name = '${LABEL_S1}' THEN t.id END) AS s1,
      COUNT(DISTINCT CASE WHEN fv.selection_value.display_name = '${LABEL_S2}' THEN t.id END) AS s2,
      COUNT(DISTINCT CASE WHEN fv.selection_value.display_name = '${LABEL_S3}' THEN t.id END) AS s3,
      COUNT(DISTINCT CASE WHEN fv.selection_value.display_name = '${LABEL_S4}' THEN t.id END) AS s4
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    LEFT JOIN UNNEST(t.applied_labels) AS l
    LEFT JOIN UNNEST(l.field_values) AS fv
    WHERE t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut') AND t.trashed = FALSE
  `;
  const rows = runQuery_(query);
  if (rows && rows.length > 0) {
    const c = rows[0].getF();
    return {
      total: c[0].getV(), s1: c[1].getV()||0, s2: c[2].getV()||0, s3: c[3].getV()||0, s4: c[4].getV()||0
    };
  }
  return {total: 0, s1: 0, s2: 0, s3: 0, s4: 0};
}

/**
 * Helper to fetch aggregated DCL counts for Link Sharing explicitly for the Google Doc Report
 */
function getLinkSharingSummary_(typeLabel, matchType) {
  const query = `
    WITH FileLabels AS (
      SELECT id, (SELECT fv.selection_value.display_name FROM UNNEST(applied_labels) l, UNNEST(l.field_values) fv WHERE fv.selection_value.display_name LIKE 'S%' LIMIT 1) AS dcl_label
      FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
      WHERE mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut') AND trashed = FALSE
    )
    SELECT
      '${typeLabel}' AS Link_Type,
      COUNT(DISTINCT t.id) as total,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S1}' THEN t.id END) AS s1,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S2}' THEN t.id END) AS s2,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S3}' THEN t.id END) AS s3,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S4}' THEN t.id END) AS s4
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    LEFT JOIN FileLabels fl ON t.id = fl.id
    WHERE EXISTS (
      SELECT 1 FROM UNNEST(t.access.permissions) AS p 
      WHERE UPPER(p.type) = '${matchType}'
    )
    AND t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut') AND t.trashed = FALSE
  `;
  
  const rows = runQuery_(query);
  const res = [["Link Type", "Total Files", LABEL_S1, LABEL_S2, LABEL_S3, LABEL_S4]];
  if (rows) {
    rows.forEach(r => {
       const c = r.getF();
       res.push([
         c[0].getV(), 
         Number(c[1].getV()) || 0, 
         Number(c[2].getV()) || 0, 
         Number(c[3].getV()) || 0, 
         Number(c[4].getV()) || 0, 
         Number(c[5].getV()) || 0
       ]);
    });
  }
  return res;
}

function getTopExternal_(type, excludedDomains) {
  const excludedStr = excludedDomains.map(d => `'${d}'`).join(',');
  const selectField = type === 'domain' ? 'p.domain AS entity' : 'LOWER(p.email) AS entity';
  const whereClause = type === 'domain'
    ? `p.domain IS NOT NULL AND TRIM(p.domain) != '' AND p.domain NOT IN (${excludedStr})`
    : `p.email IS NOT NULL AND SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] IS NOT NULL AND TRIM(SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)]) != '' AND SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] NOT IN (${excludedStr})`;

  const query = `
    WITH FileLabels AS (
      SELECT id, (SELECT fv.selection_value.display_name FROM UNNEST(applied_labels) l, UNNEST(l.field_values) fv WHERE fv.selection_value.display_name LIKE 'S%' LIMIT 1) AS dcl_label
      FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
      WHERE mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut') AND trashed = FALSE
    )
    SELECT ${selectField}, COUNT(DISTINCT t.id) as total,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S1}' THEN t.id END) AS s1,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S2}' THEN t.id END) AS s2,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S3}' THEN t.id END) AS s3,
      COUNT(DISTINCT CASE WHEN fl.dcl_label = '${LABEL_S4}' THEN t.id END) AS s4
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    LEFT JOIN FileLabels fl ON t.id = fl.id
    CROSS JOIN UNNEST(t.access.permissions) AS p
    WHERE ${whereClause}
    GROUP BY entity ORDER BY total DESC LIMIT 10
  `;
  
  const rows = runQuery_(query);
  const res = [["Entity", "Total Files", LABEL_S1, LABEL_S2, LABEL_S3, LABEL_S4]];
  if (rows) {
    rows.forEach(r => {
       const c = r.getF();
       res.push([
         c[0].getV(), 
         Number(c[1].getV()) || 0, 
         Number(c[2].getV()) || 0, 
         Number(c[3].getV()) || 0, 
         Number(c[4].getV()) || 0, 
         Number(c[5].getV()) || 0
       ]);
    });
  }
  return res;
}

function getTopUsersByLabel_(label, isOwner, excludedDomains) {
  let selectField = '';
  let joinClause = '';
  let whereClause = `t.mime_type NOT IN ('application/vnd.google-apps.folder', 'application/vnd.google-apps.shortcut') AND t.trashed = FALSE`;
  
  if (isOwner) {
     selectField = 't.owner.user.email AS entity';
     whereClause += ` AND t.owner.user.email IS NOT NULL AND TRIM(t.owner.user.email) != ''`;
  } else {
     const excludedStr = excludedDomains.map(d => `'${d}'`).join(',');
     selectField = 'LOWER(p.email) AS entity';
     joinClause = `CROSS JOIN UNNEST(t.access.permissions) AS p`;
     whereClause += ` AND p.email IS NOT NULL AND SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] IS NOT NULL AND TRIM(SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)]) != '' AND SPLIT(LOWER(p.email), '@')[SAFE_OFFSET(1)] NOT IN (${excludedStr})`;
  }

  const query = `
    SELECT ${selectField}, COUNT(DISTINCT t.id) as total
    FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\` AS t
    ${joinClause}
    WHERE ${whereClause}
      AND EXISTS (SELECT 1 FROM UNNEST(t.applied_labels) l, UNNEST(l.field_values) fv WHERE fv.selection_value.display_name = '${label}')
    GROUP BY entity ORDER BY total DESC LIMIT 10
  `;
  
  const rows = runQuery_(query);
  const res = [["Email Address", "Total Files"]];
  if (rows) {
    rows.forEach(r => {
       const c = r.getF();
       res.push([c[0].getV(), Number(c[1].getV()) || 0]);
    });
  }
  return res;
}

// ==========================================
// DOCUMENT FORMATTING HELPER
// ==========================================

function appendStyledTable_(body, title, data2D) {
  body.appendParagraph(title).setHeading(DocumentApp.ParagraphHeading.HEADING2);
  
  if (!data2D || data2D.length <= 1) {
    body.appendParagraph("No data available for this metric.").setItalic(true);
    return;
  }
  
  // Format numbers with strict thousand separators ('en-US') before appending to the Document
  const stringData = data2D.map((row, rowIndex) => 
    row.map((cell, colIndex) => {
      // If it's a metric column (index 1 or higher) and not the header row, format it.
      if (rowIndex > 0 && colIndex > 0) {
        const num = Number(cell);
        if (!isNaN(num)) {
          return num.toLocaleString('en-US'); // Strict enforcement of commas
        }
      }
      return String(cell);
    })
  );
  
  const table = body.appendTable(stringData);
  const headerRow = table.getRow(0);
  headerRow.editAsText().setBold(true);
  
  // Style Header Row (Blue background, white text)
  for (let i = 0; i < headerRow.getNumCells(); i++) {
    headerRow.getCell(i).setBackgroundColor('#6d9eeb');
    headerRow.getCell(i).editAsText().setForegroundColor('#ffffff');
  }
}