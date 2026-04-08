function showEmailPermissionPrompt() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  var response = ui.prompt('Find all files shared with', 'Enter the emailaddress (user@domain.com):', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() === ui.Button.OK) 
  {
    var emailAddress = response.getResponseText();
    console.log(emailAddress);
    var validEMail = isValidEmail(emailAddress);
    if (validEMail) 
    {
      csheet.toast('Valid eMail: ' + emailAddress+' starting retrieval of files ... please wait', "Notification", 5); // Display for 5 seconds
      var results = findItemsSharedWith(emailAddress);
      csheet.toast('Found ' + results.length+' starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
      
      var sheet = ssheet.getSheetByName(emailAddress);
      if (!sheet) 
      {
        sheet = ssheet.insertSheet(emailAddress);
      }
      sheet.clearContents();
      sheet.getRange(1,1,results.length,results[0].length).setValues(results);
      csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
    } else {
      ui.alert('Invalid eMail. Please enter a valid email address');
    } 
  }
}

function showDomainPermissionPrompt() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  var response = ui.prompt('Find all files shared with', 'Enter the domain (domain.com):', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() === ui.Button.OK) 
  {
    var domain= response.getResponseText();
    console.log(domain);
    csheet.toast('Valid domain: ' + domain+' starting retrieval of files ... please wait', "Notification", 5); // Display for 5 seconds
    var results = findItemsSharedWithDomain(domain);
    csheet.toast('Found ' + results.length+' starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
     
    var sheet = ssheet.getSheetByName(domain);
    if (!sheet) 
    {
      sheet = ssheet.insertSheet(domain);
    }
    sheet.clearContents();
    sheet.getRange(1,1,results.length,results[0].length).setValues(results);
    processLargeSheet(sheet);
    csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
    
  }
}

function showEmailOwnedPrompt() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  var response = ui.prompt('Find all files owned', 'Enter the emailaddress (user@domain.com):', ui.ButtonSet.OK_CANCEL);
  if (response.getSelectedButton() === ui.Button.OK) 
  {
    var emailAddress = response.getResponseText();
    console.log(emailAddress);
    var validEMail = isValidEmail(emailAddress);
    if (validEMail) 
    {
      csheet.toast('Valid eMail: ' + emailAddress+' starting retrieval of files ... please wait', "Notification", 5); // Display for 5 seconds
      var results = findItemsOwnedBy(emailAddress);
      csheet.toast('Found ' + results.length+' starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
      
      var sheet = ssheet.getSheetByName(emailAddress);
      if (!sheet) 
      {
        sheet = ssheet.insertSheet(emailAddress);
      }
      sheet.clearContents();
      sheet.getRange(1,1,results.length,results[0].length).setValues(results);
      csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
    } else {
      ui.alert('Invalid eMail. Please enter a valid email address');
    } 
  }
}


function startUpdateCountDCL() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of all DCL  ... please wait', "Notification", 5); // Display for 5 seconds
  var results = countDCL() ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('DCL');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('DCL');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}

function startCountNullDCL() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of all DCL Null Values  ... please wait', "Notification", 5); // Display for 5 seconds
  var results = getFilesWithNullLabel() ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('DCL NULL');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('DCL NULL');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}

function startAllSharedList() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of all unique sharees ... please wait', "Notification", 5); // Display for 5 seconds
  var results = listUniquePermissions() ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('_Shared With');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('_Shared With');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}

function startAllExtSharedList() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of all unique sharees ... please wait', "Notification", 5); // Display for 5 seconds
  var results = listUniqueExtPermissions(INTERNAL_DOMAINS) ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('_Shared With Externally');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('_Shared With Externally');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}

function startAllDCLDomainsSharedList() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of all unique domains shared with ... please wait', "Notification", 5); // Display for 5 seconds
  var results = countDCLperDomain() ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('_DCL per Domains shared With');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('_DCL per Domains shared With');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}


function showsearchdomainforDCLPrompt() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
// --- Step 1: Prompt the user for the domain ---
  const domainResponse = ui.prompt(
    'Step 1: Enter Domain',
    'Please enter the domain you want to search for (e.g., gmail.com):',
    ui.ButtonSet.OK_CANCEL);

  // Exit if the user cancels or enters nothing
  if (domainResponse.getSelectedButton() !== ui.Button.OK || !domainResponse.getResponseText()) {
    return;
  }
  const domain = domainResponse.getResponseText().trim();

  // --- Step 2: Prompt the user to select a DCL Label ---
  // A standard prompt is used here to guide the user to enter one of the 4 choices.
  const dclPromptMessage = 'Step 2: Enter DCL Label\n\nPlease enter one of the following four choices:\n\n' +
                         '• '+LABEL_S1+'\n' +
                         '• '+LABEL_S2+'\n' +
                         '• '+LABEL_S3+'\n' +
                         '• '+LABEL_S4+'\n' +
                         '• NULL_VALUE (for files with no label)';
  const dclResponse = ui.prompt('Select DCL Label', dclPromptMessage, ui.ButtonSet.OK_CANCEL);

  // Exit if the user cancels or enters nothing
  if (dclResponse.getSelectedButton() !== ui.Button.OK || !dclResponse.getResponseText()) {
    return;
  }
  const dclLabel = dclResponse.getResponseText().trim();
  
  // --- Optional: Validate the user's input against the choices ---
  const validLabels = [LABEL_S1,LABEL_S2,LABEL_S3,LABEL_S4, 'NULL_VALUE'];
  if (!validLabels.includes(dclLabel)) {
      ui.alert('Invalid Label', `You entered "${dclLabel}". Please run the script again and enter one of the provided options.`, ui.ButtonSet.OK);
      return;
  }

  // --- Step 3: Call the original function with the collected input ---
  csheet.toast(`Searching for files shared with "+domain+" and labeled as "+dclLabel+". This may take a moment.`, 'Running Report',5);
  const results = getFilesByDomainAndDCL(domain, dclLabel);
  csheet.toast('Found ' + results.length+' starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheetName = domain + " - "+ dclLabel;
  console.log("Sheetname is "+sheetName)
  var sheet = ssheet.getSheetByName(sheetName);
  if (!sheet) 
  {
    sheet = ssheet.insertSheet(sheetName);
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}


/**
 * Creates a user interface to prompt for a domain, then runs a report to find
 * files shared with that domain that ALSO have shares outside a defined list of internal domains.
 */
function runExternalSharesReportWithPrompt() {
  const ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  // --- Step 1: Prompt the user for the domain ---
  const domainResponse = ui.prompt(
    'Enter Domain to Scan',
    'Please enter the domain for which you want to find externally shared files (e.g., yourcompany.com):',
    ui.ButtonSet.OK_CANCEL);

  // Exit if the user cancels or enters nothing
  if (domainResponse.getSelectedButton() !== ui.Button.OK || !domainResponse.getResponseText()) {
    return;
  }
  const domain = domainResponse.getResponseText().trim();
  
  // --- Step 2: Define internal domains and call the main function ---
  const internalDomains = INTERNAL_DOMAINS;
  
  csheet.toast("Searching for files shared with "+ domain +" that also have external permissions. This may take a moment.",'Report started',5);
  const results = getFilesByDomainWithExternalShares(domain, internalDomains);

  // --- Step 3: Display the results in a new sheet ---
  if (results && results.length > 1) {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet(`External Shares Report - ${domain}`);
    sheet.getRange(1, 1, results.length, results[0].length).setValues(results);
    sheet.autoResizeColumns(1, results[0].length);
    csheet.toast("Found "+results.length +" records. Results have been added to the sheet "+sheet.getName()+".",'Report Complete',5);
  } else {
    csheet.toast('No Results', 'No records were found matching your criteria.',5);
  }
}


function startAllDomainsSharedList() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of all unique domains shared with ... please wait', "Notification", 5); // Display for 5 seconds
  var results = listUniqueDomainsSharedWith() ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('_Domains shared With');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('_Domains shared With');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}

function startAllPublicList() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of public shared files ... please wait', "Notification", 5); // Display for 5 seconds
  var results = listFilesSharedPublic() ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('_Files shared public via LINK');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('_Files shared public via LINK');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}

function startAllDomainList() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of public shared files ... please wait', "Notification", 5); // Display for 5 seconds
  var results = listFilesSharedDomain() ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('_Files shared domain via LINK');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('_Files shared domain via LINK');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}

function startListImpact() 
{
  var ui = SpreadsheetApp.getUi();
  var csheet = SpreadsheetApp.getActiveSpreadsheet();
  var ssheet = SpreadsheetApp.openById(MASTER_SHEET_ID);
  csheet.toast('Starting retrieval of files with S3 - Internal but shared externally... please wait', "Notification", 5); // Display for 5 seconds
  var results = findInternalFilesSharedExternally() ;
  csheet.toast('Found ' + results.length+' unique entries, starting export to tab in sheet ... please wait', "Notification", 5); // Display for 5 seconds
  var sheet = ssheet.getSheetByName('_Files S3 Externally Shared');
  if (!sheet) 
  {
    sheet = ssheet.insertSheet('_Files S3 Externally Shared');
  }
  sheet.clearContents();
  sheet.getRange(1,1,results.length,results[0].length).setValues(results);
  csheet.toast('Export to tab in sheet complete', "Notification", 5); // Display for 5 seconds
}


