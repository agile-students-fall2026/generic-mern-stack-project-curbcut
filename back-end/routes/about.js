import express from 'express'
import Building from '../models/Building.js'
import Location from '../models/Location.js'

// Huzaifa's route: GET /api/about
// app.js mounts this router at /api/about.
const router = express.Router()

async function sendCoverage(request, response) {
  // The About page should list only buildings currently marked available.
  const buildings = await Building.find(
    { availability: 'available' },
    '-_id -__v',
  )

  // Count documented floors only for those available buildings.
  let floorCount = 0

  for (const building of buildings) {
    const floors = await Location.countDocuments({
      buildingId: building.id,
      locationType: 'floor',
    })
    floorCount = floorCount + floors
  }

  response.json({ buildings, floorCount })
}

router.get('/', sendCoverage)

export default router
