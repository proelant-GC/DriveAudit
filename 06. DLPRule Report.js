/**
 * DLP Rule Reporter - Full Implementation
 * Processes action_complete and label_field_value_changed events.
 * * Instructions:
 * 1. Run resetDlpEnvironment()
 * 2. Run setupDlpTrigger()
 * 3. (Optional) Run runDlpAuditJob() to start immediately
 */

function runDlpAuditJob() {
  const startTime = Date.now();
  const SAFETY_LIMIT_MS = 22 * 60 * 1000; 
  const props = PropertiesService.getScriptProperties();
  
  // Parse the cutoff date from the global parameter
  const cutoffDate = new Date(DLP_RULES_MAX_PROCESS_DATE).getTime();

  setupBqTable();

  let pageToken = props.getProperty('DLP_NEXT_PAGE') || null;
  let totalProcessed = parseInt(props.getProperty('DLP_TOTAL_COUNT') || '0');
  let reachedCutoff = false;
  let pageCounter = 0;

  console.log(`--- Starting Run. Cutoff Date: ${DLP_RULES_MAX_PROCESS_DATE} ---`);

  try {
    do {
      pageCounter++;
      const options = { maxResults: 500 }; 
      if (pageToken) options.pageToken = pageToken;

      const response = AdminReports.Activities.list('all', 'rules', options);
      const activities = response.items || [];
      const bqRows = [];

      // Progress Heartbeat
      if (activities.length > 0) {
        const currentLogTime = activities[0].id.time;
        console.log(`[Page ${pageCounter}] Currently processing events from: ${currentLogTime}`);
      }

      for (let activity of activities) {
        const logTime = new Date(activity.id.time).getTime();
        
        // STOP if the log is older than your global limit
        if (logTime < cutoffDate) {
          reachedCutoff = true;
          break; 
        }

        (activity.events || []).forEach(event => {
          // Filter for specific label-adjustment events
          if (event.name === 'action_complete' || event.name === 'label_field_value_changed') {
            let ruleName = '', fileId = '';
            (event.parameters || []).forEach(p => {
              if (p.name === 'RULE_NAME') ruleName = p.value;
              if (p.name === 'RESOURCE_ID') fileId = p.value;
            });

            if (ruleName && fileId) {
              bqRows.push({
                file_id: fileId,
                rule_name: ruleName,
                timestamp: logTime / 1000
              });
            }
          }
        });
      }

      if (bqRows.length > 0) {
        pushToBigQuery(bqRows);
        totalProcessed += bqRows.length;
      }

      if (reachedCutoff) {
        console.log(`>>> Reached Cutoff Date (${DLP_RULES_MAX_PROCESS_DATE}). Stopping search.`);
        pageToken = null;
        break;
      }

      pageToken = response.nextPageToken;
      
      // Save progress and stop if nearing 22 mins to avoid crash
      if (Date.now() - startTime > SAFETY_LIMIT_MS) {
        if (pageToken) props.setProperty('DLP_NEXT_PAGE', pageToken);
        props.setProperty('DLP_TOTAL_COUNT', totalProcessed.toString());
        console.log(`--- Safety Pause: 22m reached. Total events found so far: ${totalProcessed} ---`);
        return; 
      }

    } while (pageToken);

    // Finalize process
    console.log(`COMPLETED: No more logs to process. Total records found: ${totalProcessed}`);
    props.deleteProperty('DLP_NEXT_PAGE');
    props.deleteProperty('DLP_TOTAL_COUNT');
    generateFinalReport();
    removeDlpTrigger(); // Automatically kill the recurring task

  } catch (err) {
    console.error("Runtime error: " + err.message);
  }
}

// --- BigQuery & Spreadsheet Helpers ---

function setupBqTable() {
  try {
    BigQuery.Tables.get(PROJECT_ID, DATASET_ID, TABLE_ID);
  } catch (e) {
    console.log(`Creating fresh table: ${TABLE_ID}`);
    const table = {
      tableReference: { projectId: PROJECT_ID, datasetId: DATASET_ID, tableId: TABLE_ID },
      schema: {
        fields: [
          { name: 'file_id', type: 'STRING' },
          { name: 'rule_name', type: 'STRING' },
          { name: 'timestamp', type: 'FLOAT' }
        ]
      }
    };
    BigQuery.Tables.insert(table, PROJECT_ID, DATASET_ID);
  }
}

function pushToBigQuery(rows) {
  const data = {
    skipInvalidRows: true,
    ignoreUnknownValues: true,
    rows: rows.map(r => ({ json: r }))
  };
  BigQuery.Tabledata.insertAll(data, PROJECT_ID, DATASET_ID, TABLE_ID);
}

function generateFinalReport() {
  console.log("Generating final deduplicated report in BigQuery...");
  const query = `
    SELECT rule_name, COUNT(DISTINCT file_id) as unique_files
    FROM (
      SELECT file_id, rule_name, 
      ROW_NUMBER() OVER(PARTITION BY file_id ORDER BY timestamp DESC) as rn
      FROM \`${PROJECT_ID}.${DATASET_ID}.${TABLE_ID}\`
    )
    WHERE rn = 1
    GROUP BY rule_name
    ORDER BY unique_files DESC
  `;

  const request = { query: query, useLegacySql: false };
  const queryResults = BigQuery.Jobs.query(request, PROJECT_ID);
  
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  let sheet = ss.getSheetByName('DLP Rule Report') || ss.insertSheet('DLP Rule Report');
  sheet.clear();
  
  const output = [['Rule Name', 'Unique Files Adjusted']];
  if (queryResults.rows) {
    queryResults.rows.forEach(row => output.push([row.f[0].v, row.f[1].v]));
  } else {
    output.push(['No data found for the specified period.', '0']);
  }
  
  sheet.getRange(1, 1, output.length, output[0].length).setValues(output);
  sheet.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#f3f3f3');
  sheet.autoResizeColumns(1, 2);
  console.log("Spreadsheet 'DLP Rule Report' updated successfully.");
}

// --- Trigger & Environment Management ---

function setupDlpTrigger() {
  const functionName = 'runDlpAuditJob';
  removeDlpTrigger();
  ScriptApp.newTrigger(functionName)
    .timeBased()
    .everyMinutes(30)
    .create();
  console.log(`Trigger set: ${functionName} will run every 30 minutes.`);
}

function removeDlpTrigger() {
  const functionName = 'runDlpAuditJob';
  const allTriggers = ScriptApp.getProjectTriggers();
  for (let trigger of allTriggers) {
    if (trigger.getHandlerFunction() === functionName) {
      ScriptApp.deleteTrigger(trigger);
    }
  }
  console.log(`Existing triggers for ${functionName} removed.`);
}

function resetDlpEnvironment() {
  const props = PropertiesService.getScriptProperties();
  
  // Clear Properties
  props.deleteProperty('DLP_NEXT_PAGE');
  props.deleteProperty('DLP_TOTAL_COUNT');
  
  // Delete BQ Table
  try {
    BigQuery.Tables.remove(PROJECT_ID, DATASET_ID, TABLE_ID);
    console.log(`BigQuery table ${TABLE_ID} deleted.`);
  } catch (e) {
    console.log("BigQuery table did not exist.");
  }
  
  // Clear Spreadsheet status
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  let sheet = ss.getSheetByName('DLP Rule Report');
  if (sheet) {
    sheet.clear().appendRow(['Status', 'Processing in progress... Check Apps Script Logs for details.']);
  }
  
  removeDlpTrigger();
  console.log("Environment reset. Ready for a new run.");
}