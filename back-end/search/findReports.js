import Report from '../models/Report.js'
import Location from '../models/Location.js'

// All the words a report can be found by: its category, description and
// status, and the building name, entrance or floor name and address of
// where it is
function getReportSearchText(report, locations) {
  let text = report.category + ' ' + report.description + ' ' + report.status

  // Find the entrance or floor this report is about, and add its words
  for (const item of locations) {
    if (
      item.locationId === report.entranceId ||
      item.locationId === report.floorId
    ) {
      text = text + ' ' + item.buildingName + ' ' + item.locationName

      // Some entrances also have a street address
      if (item.location) {
        text = text + ' ' + item.location
      }
    }
  }

  // Small letters, so "Kimmel" and "kimmel" both match
  return text.toLowerCase()
}

// Finds the reports whose words contain searchText, newest updated first.
// Search and Browse both use it, so they always find the same reports.
// An empty searchText finds every report.
async function findReports(searchText) {
  const reports = await Report.find({}, '-_id -__v').sort({ updatedAt: -1 })
  const locations = await Location.find({}, '-_id -__v')

  const matchingReports = []

  for (const report of reports) {
    if (getReportSearchText(report, locations).includes(searchText)) {
      matchingReports.push(report)
    }
  }

  return matchingReports
}

export default findReports
