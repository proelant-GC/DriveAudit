function showEmailPermissionPrompt() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet(); 
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  const response = ui.prompt('Find all files shared with', 'Enter the emailaddress (user@domain.com):', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() === ui.Button.OK) {
    const emailAddress = response.getResponseText().trim();
    
    if (isValidEmail(emailAddress)) {
      try {
        csheet.toast(`Valid eMail: ${emailAddress}. Starting retrieval of files ... please wait`, "Notification", 5); 
        const results = findItemsSharedWith(emailAddress);
        csheet.toast(`Found ${results.length} records. Starting export to tab ... please wait`, "Notification", 5); 
        
        let sheet = ssheet.getSheetByName(emailAddress);
        if (!sheet) {
          sheet = ssheet.insertSheet(emailAddress);
        }
        
        safeWriteToSheet(sheet, results);
        processLargeSheet(sheet); 
        logAction(`SUCCESS | Function: showEmailPermissionPrompt | Param: ${emailAddress} | Records: ${results.length}`);
        csheet.toast('Export to tab in sheet complete', "Notification", 5);
      } catch (error) {
        logAction(`ERROR | Function: showEmailPermissionPrompt | Param: ${emailAddress} | Details: ${error.message}`);
        ui.alert('An error occurred during execution. Check the Logs tab for details.');
      }
    } else {
      ui.alert('Invalid eMail. Please enter a valid email address');
    } 
  }
}

function showDomainPermissionPrompt() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  const response = ui.prompt('Find all files shared with', 'Enter the domain (domain.com):', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() === ui.Button.OK) {
    const domain= response.getResponseText().trim();
    
    try {
      csheet.toast(`Valid domain: ${domain}. Starting retrieval of files ... please wait`, "Notification", 5);
      const results = findItemsSharedWithDomain(domain);
      csheet.toast(`Found ${results.length} records. Starting export to tab ... please wait`, "Notification", 5);
       
      let sheet = ssheet.getSheetByName(domain);
      if (!sheet) {
        sheet = ssheet.insertSheet(domain);
      }

      safeWriteToSheet(sheet, results);
      processLargeSheet(sheet); 
      logAction(`SUCCESS | Function: showDomainPermissionPrompt | Param: ${domain} | Records: ${results.length}`);
      csheet.toast('Export to tab in sheet complete', "Notification", 5);
    } catch (error) {
      logAction(`ERROR | Function: showDomainPermissionPrompt | Param: ${domain} | Details: ${error.message}`);
      ui.alert('An error occurred during execution. Check the Logs tab for details.');
    }
  }
}

function showEmailOwnedPrompt() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  const response = ui.prompt('Find all files owned', 'Enter the emailaddress (user@domain.com):', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() === ui.Button.OK) {
    const emailAddress = response.getResponseText().trim();
    
    if (isValidEmail(emailAddress)) {
      try {
        csheet.toast(`Valid eMail: ${emailAddress}. Starting retrieval of files ... please wait`, "Notification", 5);
        const results = findItemsOwnedBy(emailAddress);
        csheet.toast(`Found ${results.length} records. Starting export to tab ... please wait`, "Notification", 5);
        
        let sheet = ssheet.getSheetByName(emailAddress);
        if (!sheet) {
          sheet = ssheet.insertSheet(emailAddress);
        }

        safeWriteToSheet(sheet, results);
        processLargeSheet(sheet); 
        logAction(`SUCCESS | Function: showEmailOwnedPrompt | Param: ${emailAddress} | Records: ${results.length}`);
        csheet.toast('Export to tab in sheet complete', "Notification", 5);
      } catch (error) {
        logAction(`ERROR | Function: showEmailOwnedPrompt | Param: ${emailAddress} | Details: ${error.message}`);
        ui.alert('An error occurred during execution. Check the Logs tab for details.');
      }
    } else {
      ui.alert('Invalid eMail. Please enter a valid email address');
    } 
  }
}

function startUpdateCountDCL() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of all DCL ... please wait', "Notification", 5);
    const results = countDCL();
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('DCL');
    if (!sheet) {
      sheet = ssheet.insertSheet('DCL');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startUpdateCountDCL | Param: N/A | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startUpdateCountDCL | Param: N/A | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startCountNullDCL() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of all DCL Null Values ... please wait', "Notification", 5);
    const results = getFilesWithNullLabel();
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('DCL NULL');
    if (!sheet) {
      sheet = ssheet.insertSheet('DCL NULL');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startCountNullDCL | Param: N/A | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startCountNullDCL | Param: N/A | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startAllSharedList() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of all unique sharees ... please wait', "Notification", 5);
    const results = listUniquePermissions();
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_Shared With');
    if (!sheet) {
      sheet = ssheet.insertSheet('_Shared With');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startAllSharedList | Param: N/A | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startAllSharedList | Param: N/A | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startAllExtSharedList() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of all unique external sharees ... please wait', "Notification", 5);
    const excludedDomains = getExcludedDomains(); // Fetches Internal + Trusted Domains
    const results = listUniqueExtPermissions(excludedDomains);
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_Shared With Externally');
    if (!sheet) {
      sheet = ssheet.insertSheet('_Shared With Externally');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startAllExtSharedList | Param: Excluded Domains Applied | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startAllExtSharedList | Param: Excluded Domains Applied | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startAllDCLDomainsSharedList() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of DCL per domain ... please wait', "Notification", 5);
    const results = countDCLperDomain();
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_DCL per Domains shared With');
    if (!sheet) {
      sheet = ssheet.insertSheet('_DCL per Domains shared With');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startAllDCLDomainsSharedList | Param: N/A | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startAllDCLDomainsSharedList | Param: N/A | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function showsearchdomainforDCLPrompt() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);

  const domainResponse = ui.prompt(
    'Step 1: Enter Domain',
    'Please enter the domain you want to search for (e.g., gmail.com):',
    ui.ButtonSet.OK_CANCEL);

  if (domainResponse.getSelectedButton() !== ui.Button.OK || !domainResponse.getResponseText()) return;
  const domain = domainResponse.getResponseText().trim();

  const dclPromptMessage = 'Step 2: Enter DCL Label\n\nPlease enter one of the following four choices:\n\n' +
                         '• '+LABEL_S1+'\n' +
                         '• '+LABEL_S2+'\n' +
                         '• '+LABEL_S3+'\n' +
                         '• '+LABEL_S4+'\n' +
                         '• NULL_VALUE (for files with no label)';
  const dclResponse = ui.prompt('Select DCL Label', dclPromptMessage, ui.ButtonSet.OK_CANCEL);

  if (dclResponse.getSelectedButton() !== ui.Button.OK || !dclResponse.getResponseText()) return;
  const dclLabel = dclResponse.getResponseText().trim();
  
  const validLabels = [LABEL_S1, LABEL_S2, LABEL_S3, LABEL_S4, 'NULL_VALUE'];
  if (!validLabels.includes(dclLabel)) {
      ui.alert('Invalid Label', `You entered "${dclLabel}". Please run the script again and enter one of the provided options.`, ui.ButtonSet.OK);
      return;
  }

  try {
    csheet.toast(`Searching for files shared with ${domain} and labeled as ${dclLabel}. This may take a moment.`, 'Running Report', 5);
    const results = getFilesByDomainAndDCL(domain, dclLabel);
    csheet.toast(`Found ${results.length} records. Starting export to tab ... please wait`, "Notification", 5);
    
    const sheetName = domain + " - " + dclLabel;
    
    let sheet = ssheet.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ssheet.insertSheet(sheetName);
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: showsearchdomainforDCLPrompt | Params: ${domain}, ${dclLabel} | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: showsearchdomainforDCLPrompt | Params: ${domain}, ${dclLabel} | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function runExternalSharesReportWithPrompt() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  const domainResponse = ui.prompt(
    'Enter Domain to Scan',
    'Please enter the domain for which you want to find externally shared files (e.g., yourcompany.com):',
    ui.ButtonSet.OK_CANCEL);

  if (domainResponse.getSelectedButton() !== ui.Button.OK || !domainResponse.getResponseText()) return;
  const domain = domainResponse.getResponseText().trim();
  const excludedDomains = getExcludedDomains(); // Fetches Internal + Trusted Domains
  
  try {
    csheet.toast(`Searching for files shared with ${domain} that also have external permissions.`, 'Report started', 5);
    const results = getFilesByDomainWithExternalShares(domain, excludedDomains);

    if (results && results.length > 1) {
      let sheet = ssheet.getSheetByName(`External Shares Report - ${domain}`);
      if (!sheet) {
        sheet = ssheet.insertSheet(`External Shares Report - ${domain}`);
      }

      safeWriteToSheet(sheet, results);
      processLargeSheet(sheet); 
      logAction(`SUCCESS | Function: runExternalSharesReportWithPrompt | Param: ${domain} | Records: ${results.length}`);
      csheet.toast(`Found ${results.length} records. Added to sheet ${sheet.getName()}.`, 'Report Complete', 5);
    } else {
      logAction(`SUCCESS | Function: runExternalSharesReportWithPrompt | Param: ${domain} | Records: 0`);
      csheet.toast('No Results', 'No records were found matching your criteria.', 5);
    }
  } catch (error) {
    logAction(`ERROR | Function: runExternalSharesReportWithPrompt | Param: ${domain} | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startAllDomainsSharedList() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of all unique domains shared with ... please wait', "Notification", 5);
    const excludedDomains = getExcludedDomains(); // Fetches Internal + Trusted Domains
    const results = listUniqueDomainsSharedWith(excludedDomains);
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_Domains shared With');
    if (!sheet) {
      sheet = ssheet.insertSheet('_Domains shared With');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startAllDomainsSharedList | Param: Excluded Domains Applied | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startAllDomainsSharedList | Param: Excluded Domains Applied | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startAllPublicList() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of public shared files ... please wait', "Notification", 5);
    const results = listFilesSharedPublic();
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_Files shared public via LINK');
    if (!sheet) {
      sheet = ssheet.insertSheet('_Files shared public via LINK');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startAllPublicList | Param: N/A | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startAllPublicList | Param: N/A | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startAllDomainList() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of domain shared files ... please wait', "Notification", 5);
    const results = listFilesSharedDomain();
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_Files shared domain via LINK');
    if (!sheet) {
      sheet = ssheet.insertSheet('_Files shared domain via LINK');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startAllDomainList | Param: N/A | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startAllDomainList | Param: N/A | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startListImpact() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of files with S3 - Internal but shared externally... please wait', "Notification", 5);
    const excludedDomains = getExcludedDomains(); // Fetches Internal + Trusted Domains
    const results = findInternalFilesSharedExternally(excludedDomains);
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_Files S3 Externally Shared');
    if (!sheet) {
      sheet = ssheet.insertSheet('_Files S3 Externally Shared');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startListImpact | Param: Excluded Domains Applied | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startListImpact | Param: Excluded Domains Applied | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startListImpactS1() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of files with S1  - Zeer Vertrouwelijk but shared externally... please wait', "Notification", 5);
    const excludedDomains = getExcludedDomains(); // Fetches Internal + Trusted Domains
    const results = findS1FilesSharedExternally(excludedDomains);
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_Files S1 Externally Shared');
    if (!sheet) {
      sheet = ssheet.insertSheet('_Files S1 Externally Shared');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startListImpactS1 | Param: Excluded Domains Applied | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startListImpactS1 | Param: Excluded Domains Applied | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startListImpactS2() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of files with S2 - Vertrouwelijk but shared externally... please wait', "Notification", 5);
    const excludedDomains = getExcludedDomains(); // Fetches Internal + Trusted Domains
    const results = findS2FilesSharedExternally(excludedDomains);
    csheet.toast(`Found ${results.length} unique entries. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_Files S2 Externally Shared');
    if (!sheet) {
      sheet = ssheet.insertSheet('_Files S2 Externally Shared');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startListImpactS2 | Param: Excluded Domains Applied | Records: ${results.length}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startListImpactS2 | Param: Excluded Domains Applied | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

function startAgeAnalysis() {
  const ui = SpreadsheetApp.getUi();
  const csheet = SpreadsheetApp.getActiveSpreadsheet();
  const ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  
  try {
    csheet.toast('Starting retrieval of file age analysis ... please wait', "Notification", 5);
    const results = countFilesByAgeAndDCL();
    csheet.toast(`Found ${results.length - 1} age buckets. Starting export ... please wait`, "Notification", 5);
    
    let sheet = ssheet.getSheetByName('_File Age Analysis');
    if (!sheet) {
      sheet = ssheet.insertSheet('_File Age Analysis');
    }

    safeWriteToSheet(sheet, results);
    processLargeSheet(sheet); 
    logAction(`SUCCESS | Function: startAgeAnalysis | Param: N/A | Records: ${results.length - 1}`);
    csheet.toast('Export to tab in sheet complete', "Notification", 5);
  } catch (error) {
    logAction(`ERROR | Function: startAgeAnalysis | Param: N/A | Details: ${error.message}`);
    ui.alert('An error occurred during execution. Check the Logs tab for details.');
  }
}

/**
 * Safely writes array data to a sheet.
 * Prevents "Out of Bounds" crashes by automatically adding rows/columns if needed.
 */
function safeWriteToSheet(sheet, results) {
  if (!results || results.length === 0) return;
  
  const neededRows = results.length;
  const neededCols = results[0].length;
  
  if (sheet.getMaxRows() < neededRows) {
    sheet.insertRowsAfter(sheet.getMaxRows(), neededRows - sheet.getMaxRows());
  }
  
  if (sheet.getMaxColumns() < neededCols) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), neededCols - sheet.getMaxColumns());
  }
  
  sheet.clearContents();
  sheet.getRange(1, 1, neededRows, neededCols).setValues(results);
}