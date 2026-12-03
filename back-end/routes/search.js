import express from 'express'
import Building from '../models/Building.js'
import Location from '../models/Location.js'
import Report from '../models/Report.js'
import findReports from '../search/findReports.js'

// Gillani's route: GET /api/search?q=ramp
const router = express.Router()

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

  // '-_id -__v' leaves out the fields MongoDB adds, so the front end gets
  // the same data as before
  const buildings = await Building.find(
    { availability: 'available' },
    '-_id -__v',
  )

  // Supported buildings whose name contains what the user typed, with how
  // many entrances, floors and active reports each one has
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
      result.activeReportCount = await Report.countDocuments({
        buildingId: building.id,
        status: 'Active',
      })

      matchingBuildings.push(result)
    }
  }

  // Reports whose words contain what the user typed, newest updated first
  const matchingReports = await findReports(searchText)

  response.json({ buildings: matchingBuildings, reports: matchingReports })
}

// When someone asks for /api/search, run sendSearchResults
router.get('/', sendSearchResults)

export default router
