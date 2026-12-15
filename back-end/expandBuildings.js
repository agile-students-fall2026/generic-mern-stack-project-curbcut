import 'dotenv/config'
import mongoose from 'mongoose'
import readData from './data/readData.js'
import Building from './models/Building.js'
import Location from './models/Location.js'

const ids = [
  'bobst-library',
  'silver-center',
  'warren-weaver-hall',
  'tisch-hall',
]
const locations = readData('locations.json').filter((item) =>
  ids.includes(item.buildingId),
)
const apply = process.argv[2] === '--apply'

async function expandBuildings(session) {
  const missing = []
  const planned = []
  for (const id of ids) {
    const building = await Building.findOne({ id }).session(session)
    const rows = locations.filter((item) => item.buildingId === id)
    if (
      !building ||
      !rows.length ||
      rows.some((item) => item.buildingName !== building.name)
    ) {
      throw new Error('Check building ' + id)
    }
    if (building.availability === 'coming-soon') {
      planned.push(id)
    } else if (building.availability !== 'available') {
      throw new Error('Unexpected availability for ' + id)
    }
  }

  for (const item of locations) {
    const existing = await Location.findOne({ locationId: item.locationId })
      .session(session)
      .lean()
    if (!existing) {
      missing.push(item)
    } else {
      for (const field of Object.keys(item)) {
        if (existing[field] !== item[field]) {
          throw new Error(
            'Conflicting location ' + item.locationId + ' (' + field + ')',
          )
        }
      }
    }
  }

  console.log('Locations to insert:', missing.length)
  console.log('Buildings to enable:', planned.join(', ') || 'none')
  if (!apply) {
    return
  }
  if (missing.length > 0) {
    await Location.insertMany(missing, { session })
  }
  if (planned.length > 0) {
    const result = await Building.updateMany(
      { id: { $in: planned }, availability: 'coming-soon' },
      { $set: { availability: 'available' } },
      { session },
    )
    if (result.modifiedCount !== planned.length) {
      throw new Error('Building count changed during update')
    }
  }
}

try {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing')
  }
  if (
    locations.length !== 20 ||
    new Set(locations.map((item) => item.locationId)).size !== 20
  ) {
    throw new Error('Expected 20 distinct expansion locations')
  }
  await mongoose.connect(process.env.MONGODB_URI, {
    autoCreate: false,
    autoIndex: false,
  })
  const db = mongoose.connection
  console.log('Database:', db.name)
  if (apply && process.argv[3] !== db.name) {
    throw new Error('Pass the expected database name after --apply')
  }
  await db.transaction(expandBuildings)
  console.log(apply ? 'Update complete.' : 'Preview only. No changes made.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
