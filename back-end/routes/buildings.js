import express from 'express'
import Building from '../models/Building.js'

const router = express.Router()

async function sendBuildings(request, response) {
  const buildings = await Building.find({}, '-_id -__v').sort({ _id: 1 }).lean()
  response.json({ dataKind: 'mock', buildings })
}

async function sendBuilding(request, response) {
  const building = await Building.findOne({ id: request.params.buildingId }, '-_id -__v').lean()

  if (!building) {
    response.status(404).json({ error: 'Building not found.' })
    return
  }

  response.json(building)
}

router.get('/', sendBuildings)
router.get('/:buildingId', sendBuilding)

export default router
