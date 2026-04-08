const MASTER_SHEET_ID = "12CZSOW7uYJOyd2rnsbSIl8ikFfk123fITM0RwcGHXJc";
const PROJECT_ID = 'gws-drive-inventory-491810'; // Replace 'your_project_id' with your actual Google Cloud project ID
const DATASET_ID = 'gws_drive_inventory'; // Replace 'your_dataset_id' with your actual BigQuery dataset ID
const TABLE_ID = 'inventory';  // Replace 'your_table_id' with your actual BigQuery table ID
const DLP_RULES_MAX_PROCESS_DATE = "2026-01-01"; //Date up untill the DLP rules will be examinded for the reporting
const LABEL_S1 = "S1 - Zeer Vertrouwelijk";
const LABEL_S2 = "S2 - Vertrouwelijk";
const LABEL_S3 = "S3 - Intern";
const LABEL_S4 = "S4 - Publiek";
const INTERNAL_DOMAINS = ["laurens.nl","thuiszorgrotterdam.nl","dignusfriends.nl","laurenshoreca.nl","sv.laurens.nl"];
const START_TIME = new Date().getTime();
const MAX_RUNTIME_MS = 25 * 60 * 1000; // 25-minute safety buffer
const FONT_FAMILY = 'Roboto Mono';
const LOG_STR = 'Logs';


function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('🛡️ Drive Audit')
    .addSubMenu(
      ui.createMenu('🔍 File Searches')
        .addItem('👤 Find All files shared with...', 'showEmailPermissionPrompt')
        .addItem('👑 Find All files owned by...', 'showEmailOwnedPrompt')
        .addItem('🌐 Find All files shared with domain', 'showDomainPermissionPrompt')
      )
    .addSubMenu(
      ui.createMenu('📊 Impact Analysis')
        .addItem('👥 All unique Users shared with', 'startAllSharedList')
        .addItem('📤 External Users shared with', 'startAllExtSharedList')
        .addItem('🏢 Unique domains shared with', 'startAllDomainsSharedList')
        .addItem('🏷️ Data Classification per Unique domain', 'startAllDCLDomainsSharedList')
      )
    .addSubMenu(
      ui.createMenu('🏷️ Data Classification Labels')
        .addItem('🔢 Count Data Classification Labels', 'startUpdateCountDCL')
        .addItem('🚫 List Files with Label: NULL', 'startCountNullDCL')  
    )    
    .addSubMenu(
      ui.createMenu('🔬 Research')
        .addItem('🔎 Show Files for a DCL for a domain', 'showsearchdomainforDCLPrompt')
        .addItem('🏢 Show Files for a domain', 'runExternalSharesReportWithPrompt')
        .addItem('🔓 List all public link shared files', 'startAllPublicList')
        .addItem('🔗 List all domain link shared files', 'startAllDomainList')
        .addItem('☁️ List all S3 files shared externally', 'startListImpact')
    )
    .addSubMenu(
      ui.createMenu('🛠️ Tools')
        .addItem('🖌️ Format Current Sheet', 'runFormatOnActive')
    )
    .addToUi();
}

/**
 * Wrapper to trigger the parameterized function from the UI
 */
function runFormatOnActive() {
  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  console.log(sheet.getSheetName());
  processLargeSheet(sheet);
}