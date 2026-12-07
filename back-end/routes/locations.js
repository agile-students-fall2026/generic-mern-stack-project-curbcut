import express from 'express'
import Location from '../models/Location.js'

// Gillani's route: GET /api/locations
const router = express.Router()

// Sends every entrance and floor from MongoDB, so the app can show their names
async function sendLocations(request, response) {
  const locations = await Location.find({}, '-_id -__v')

  response.json(locations)
}

// When someone asks for /api/locations, run sendLocations
router.get('/', sendLocations)

export default router
