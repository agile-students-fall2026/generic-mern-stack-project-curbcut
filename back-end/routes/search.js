import express from 'express'
import readData from '../data/readData.js'
import Building from '../models/Building.js'
import Location from '../models/Location.js'

// Gillani's route: GET /api/search?q=ramp
const router = express.Router()

// All the words a report can be found by: its title, category, description,
// and the names of its building and its entrance or floor
function getReportSearchText(report, locations) {
  let text = report.category + ' ' + report.description

  // Some reports also have a title
  if (report.title) {
    text = text + ' ' + report.title
  }

  // Find the entrance or floor this report is about, and add its names
  for (const item of locations) {
    if (
      item.locationId === report.entranceId ||
      item.locationId === report.floorId
    ) {
      text = text + ' ' + item.buildingName + ' ' + item.locationName
    }
  }

  // Small letters, so "Kimmel" and "kimmel" both match
  return text.toLowerCase()
}

// Sends the supported buildings and the reports that match what was typed
async function sendSearchResults(request, response) {
  // What the user typed, without extra spaces and in small letters.
  // If nothing was typed, everything matches.
  let searchText = ''

  // Only accept text. An address like ?q=a&q=b sends a list, which would
  // break .trim()
  if (typeof request.query.q === 'string') {
    searchText = request.query.q.trim().toLowerCase()
  }

  // Buildings and locations come from MongoDB. '-_id -__v' leaves out the
  // fields MongoDB adds, so the front end gets the same data as before.
  const buildings = await Building.find(
    { availability: 'available' },
    '-_id -__v',
  )
  const locations = await Location.find({}, '-_id -__v')

  // Reports still come from the JSON file until the Report model is ready
  const reports = readData('reports.json')

  // Supported buildings whose name contains what the user typed, with how
  // many entrances and floors each one has
  const matchingBuildings = []

  for (const building of buildings) {
    if (building.name.toLowerCase().includes(searchText)) {
      const result = building.toObject()

      result.entranceCount = await Location.countDocuments({
        buildingId: building.id,
        locationType: 'entrance',
      })
      result.floorCount = await Location.countDocuments({
        buildingId: building.id,
        locationType: 'floor',
      })

      matchingBuildings.push(result)
    }
  }

  // Reports whose words contain what the user typed
  const matchingReports = []

  for (const report of reports) {
    if (getReportSearchText(report, locations).includes(searchText)) {
      matchingReports.push(report)
    }
  }

  response.json({ buildings: matchingBuildings, reports: matchingReports })
}

// When someone asks for /api/search, run sendSearchResults
router.get('/', sendSearchResults)

export default router
