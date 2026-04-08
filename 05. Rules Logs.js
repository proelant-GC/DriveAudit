function logDLPRuleEventsLabelChanged() {
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  let sheet = ss.getSheetByName('LabelChange');
  
  if (!sheet) {
    sheet = ss.insertSheet('LabelChange');
    const headers = ['Resource Title', 'Resource ID', 'Resource Owner', 'Rule Name', 'Date', 'Old Value', 'New Value'];
    sheet.appendRow(headers).getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f3f3f3');
  }

  const userKey = 'all';
  const applicationName = 'rules'; 
  let allRows = [];
  let pageToken = null;
  const MAX_ITEMS = 5000;
  let matchCounter = 0; // Initialize counter for matches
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
        //rulesPulled+=response.items.length;
        rulesPulled+=100;
        console.log('Pulled '+rulesPulled+' from logs so far');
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

          // Filter for rule names starting with "DP"
          if (ruleName && ruleName.indexOf('DP') === 0) {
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
            
            // Debug Logger with Counter
            matchCounter++;
            console.log(`[MATCH #${matchCounter}] Found Rule: ${ruleName} | Title: ${row[0]} | Date: ${row[4]}`);
          }
        });
      });

      pageToken = response.nextPageToken;

    } while (pageToken && allRows.length < MAX_ITEMS);

    if (allRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, allRows.length, allRows[0].length).setValues(allRows);
      console.log(`Process Complete. Total DP matches written to sheet: ${matchCounter}`);
    } else {
      console.log('Finished. No DP content_matched events found in this log slice.');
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
    sheet.appendRow(headers).getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f3f3f3');
  }

  const userKey = 'all';
  const applicationName = 'rules'; 
  let allRows = [];
  let pageToken = null;
  const MAX_ITEMS = 2000;
  let matchCounter = 0; // Initialize counter for matches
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
        //rulesPulled+=response.items.length;
        rulesPulled+=100;
        console.log('Pulled '+rulesPulled+' from logs so far');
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

          // Filter for rule names starting with "DP"
          if (ruleName && ruleName.indexOf('DP') === 0) {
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
            
            // Debug Logger with Counter
            matchCounter++;
            console.log(`[MATCH #${matchCounter}] Found Rule: ${ruleName} | Title: ${row[0]} | Date: ${row[4]}`);
          }
        });
      });

      pageToken = response.nextPageToken;

    } while (pageToken && allRows.length < MAX_ITEMS);

    if (allRows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, allRows.length, allRows[0].length).setValues(allRows);
      console.log(`Process Complete. Total DP matches written to sheet: ${matchCounter}`);
    } else {
      console.log('Finished. No DP content_matched events found in this log slice.');
    }

  } catch (err) {
    console.error('API Error: ' + err.message);
  }
}

/**
 * Run this to see the raw data structure in the Execution Log
 */
function debugRulesApplicationAll() {
  const userKey = 'all';
  const applicationName = 'rules'; 
  
  try {
    const response = AdminReports.Activities.list(userKey, applicationName, {
      maxResults: 20 // We only need a few to inspect the structure
    });
    
    const activities = response.items;

    if (!activities || activities.length === 0) {
      console.log('No activities found in the "rules" application.');
      return;
    }

    activities.forEach((activity, index) => {
      console.log(`--- ACTIVITY ${index + 1} ---`);
      console.log(`Event Name: ${activity.events[0].name}`);
      console.log(`Time: ${activity.id.time}`);
      
      const params = activity.events[0].parameters;
      
      if (params) {
        console.log('Parameters found:');
        params.forEach(p => {
          // Log the key name and whichever value field is populated
          let val = p.value || p.multiValue || p.intValue || p.boolValue || 'NULL';
          console.log(`  > ${p.name}: ${val}`);
        });
      } else {
        console.log('No parameters found for this event.');
      }
    });

  } catch (err) {
    console.error('Debug failed: ' + err.message);
  }
}


/**
 * Updated to use API-side filters for efficiency.
 * Restricts the list to data_source: DRIVE directly in the request.
 */
function debugRulesApplicationDrive() {
  const userKey = 'all';
  const applicationName = 'rules'; 
  
  try {
    const response = AdminReports.Activities.list(userKey, applicationName, {
      maxResults: 50,
      // API Filter for efficiency: only retrieve Drive-related rule events
      filters: "data_source==DRIVE"
    });
    
    const activities = response.items;

    if (!activities || activities.length === 0) {
      console.log('No activities found in the "rules" application for data_source: DRIVE.');
      return;
    }

    let driveMatchCount = 0;

    activities.forEach((activity) => {
      activity.events.forEach(event => {
        const params = event.parameters;
        if (!params) return;

        driveMatchCount++;
        console.log(`--- DRIVE ACTIVITY ${driveMatchCount} ---`);
        console.log(`Event Name: ${event.name}`);
        console.log(`Time: ${activity.id.time}`);
        
        console.log('Parameters:');
        params.forEach(p => {
          let val = p.value || p.multiValue || p.intValue || p.boolValue || 'NULL';
          console.log(`  > ${p.name}: ${val}`);
        });
      });
    });

    if (driveMatchCount === 0) {
      console.log('No matching activities found in this sample.');
    }

  } catch (err) {
    console.error('Debug failed: ' + err.message);
  }
}

/**
 * Updated to use API-side filters for efficiency.
 * Restricts the list to eventName: label_field_value_changed and data_source: DRIVE.
 */
function debugRulesApplicationDriveLabelChanged() {
  const userKey = 'all';
  const applicationName = 'rules'; 
  
  try {
    const response = AdminReports.Activities.list(userKey, applicationName, {
      eventName: 'label_field_value_changed', // Added specific event name to drill down
      maxResults: 50,
      // API Filter for efficiency: only retrieve Drive-related rule events
      filters: "data_source==DRIVE"
    });
    
    const activities = response.items;

    if (!activities || activities.length === 0) {
      console.log('No activities found in the "rules" application for label_field_value_changed with data_source: DRIVE.');
      return;
    }

    let driveMatchCount = 0;

    activities.forEach((activity) => {
      activity.events.forEach(event => {
        const params = event.parameters;
        if (!params) return;

        driveMatchCount++;
        console.log(`--- DRIVE LABEL CHANGE ${driveMatchCount} ---`);
        console.log(`Event Name: ${event.name}`);
        console.log(`Time: ${activity.id.time}`);
        
        console.log('Parameters:');
        params.forEach(p => {
          let val = p.value || p.multiValue || p.intValue || p.boolValue || 'NULL';
          console.log(`  > ${p.name}: ${val}`);
        });
      });
    });

    if (driveMatchCount === 0) {
      console.log('No matching label change activities found in this sample.');
    }

  } catch (err) {
    console.error('Debug failed: ' + err.message);
  }
}