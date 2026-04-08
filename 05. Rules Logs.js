function logDLPRuleEventsLabelChanged() {
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  let sheet = ss.getSheetByName('LabelChange');
  
  if (!sheet) {
    sheet = ss.insertSheet('LabelChange');
    const headers = ['Resource Title', 'Resource ID', 'Resource Owner', 'Rule Name', 'Date', 'Old Value', 'New Value'];
    sheet.appendRow(headers);
  }

  const userKey = 'all';
  const applicationName = 'rules'; 
  let allRows = [];
  let pageToken = null;
  const MAX_ITEMS = 5000;
  let matchCounter = 0; 
  let rulesPulled = 0;

  try {
    do {
      const optionalArgs = {
        eventName: 'label_field_value_changed', 
        maxResults: 100,
        filters: "data_source==DRIVE",
        pageToken: pageToken
      };

      const response = AdminReports.Activities.list(userKey, applicationName, optionalArgs);
      
      if (!response || !response.items) {
        console.log('No more items returned from API.');
        break;
      } else {
        rulesPulled += 100;
        console.log('Pulled ' + rulesPulled + ' from logs so far');
      }

      const activities = response.items;

      activities.forEach(activity => {
        if (allRows.length >= MAX_ITEMS) return;

        activity.events.forEach(event => {
          const params = event.parameters;
          const getParam = (name) => {
            const p = params.find(p => p.name === name);
            if (!p) return '';
            return p.multiValue ? p.multiValue.join(', ') : (p.value || p.intValue || p.boolValue || '');
          };

          const ruleName = getParam('rule_name');

          // Updated to use the global parameter
          if (ruleName && ruleName.indexOf(DLP_RULE_PREFIX) === 0) {
            const row = [
              getParam('resource_title'),       
              getParam('resource_id'),          
              getParam('resource_owner_email'), 
              ruleName,            
              activity.id.time,                 
              getParam('old_value'),   
              getParam('new_value')
            ];

            allRows.push(row);
            matchCounter++;
            console.log(`[MATCH #${matchCounter}] Found Rule: ${ruleName} | Title: ${row[0]} | Date: ${row[4]}`);
          }
        });
      });

      pageToken = response.nextPageToken;

    } while (pageToken && allRows.length < MAX_ITEMS);

    if (allRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, allRows.length, allRows[0].length).setValues(allRows);
      
      processLargeSheet(sheet); 
      console.log(`Process Complete. Total ${DLP_RULE_PREFIX} matches written to sheet: ${matchCounter}`);
    } else {
      console.log(`Finished. No ${DLP_RULE_PREFIX} content_matched events found in this log slice.`);
    }

  } catch (err) {
    console.error('API Error: ' + err.message);
  }
}

function logDLPRuleEventsContentMatched() {
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  let sheet = ss.getSheetByName('RuleTriggered');
  
  if (!sheet) {
    sheet = ss.insertSheet('RuleTriggered');
    const headers = ['Resource Title', 'Resource ID', 'Resource Owner', 'Rule Name', 'Date', 'Context', 'Detectors', 'Threshold'];
    sheet.appendRow(headers);
  }

  const userKey = 'all';
  const applicationName = 'rules'; 
  let allRows = [];
  let pageToken = null;
  const MAX_ITEMS = 2000;
  let matchCounter = 0; 
  let rulesPulled = 0;

  try {
    do {
      const optionalArgs = {
        eventName: 'content_matched', 
        maxResults: 100,
        pageToken: pageToken
      };

      const response = AdminReports.Activities.list(userKey, applicationName, optionalArgs);
      
      if (!response || !response.items) {
        console.log('No more items returned from API.');
        break;
      } else {
        rulesPulled += 100;
        console.log('Pulled ' + rulesPulled + ' from logs so far');
      }

      const activities = response.items;

      activities.forEach(activity => {
        if (allRows.length >= MAX_ITEMS) return;

        activity.events.forEach(event => {
          const params = event.parameters;
          const getParam = (name) => {
            const p = params.find(p => p.name === name);
            if (!p) return '';
            return p.multiValue ? p.multiValue.join(', ') : (p.value || p.intValue || p.boolValue || '');
          };

          const ruleName = getParam('rule_name');

          // Updated to use the global parameter
          if (ruleName && ruleName.indexOf(DLP_RULE_PREFIX) === 0) {
            const row = [
              getParam('resource_title'),       
              getParam('resource_id'),          
              getParam('resource_owner_email'), 
              ruleName,            
              activity.id.time,                 
              getParam('evaluation_context'),   
              getParam('matched_detectors'),    
              getParam('matched_threshold')     
            ];

            allRows.push(row);
            matchCounter++;
            console.log(`[MATCH #${matchCounter}] Found Rule: ${ruleName} | Title: ${row[0]} | Date: ${row[4]}`);
          }
        });
      });

      pageToken = response.nextPageToken;

    } while (pageToken && allRows.length < MAX_ITEMS);

    if (allRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, allRows.length, allRows[0].length).setValues(allRows);
      
      processLargeSheet(sheet); 
      console.log(`Process Complete. Total ${DLP_RULE_PREFIX} matches written to sheet: ${matchCounter}`);
    } else {
      console.log(`Finished. No ${DLP_RULE_PREFIX} content_matched events found in this log slice.`);
    }

  } catch (err) {
    console.error('API Error: ' + err.message);
  }
}

// ... (The debug functions at the bottom of 05. Rules Logs.js remain unchanged) ...