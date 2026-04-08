function testPullLogs() 
{
  const userKey = 'all';
  const applicationName = 'rules';
  const optionalArgs = {
    maxResults: 100 // Adjust as needed for historical depth
  };
  const response = AdminReports.Activities.list(userKey, applicationName, optionalArgs);
  var debug = true
}
