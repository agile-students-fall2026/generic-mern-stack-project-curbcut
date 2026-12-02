import 'dotenv/config'
import mongoose from 'mongoose'
import readData from './data/readData.js'
import Building from './models/Building.js'
import Location from './models/Location.js'

try {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Add it to back-end/.env.')
  }

  const { buildings } = readData('buildings.json')
  const locations = readData('locations.json')

  await mongoose.connect(process.env.MONGODB_URI)
  await Building.init()
  await Location.init()

  for (const building of buildings) {
    await Building.updateOne(
      { id: building.id },
      { $setOnInsert: building },
      { upsert: true, runValidators: true },
    )
  }

  for (const location of locations) {
    await Location.updateOne(
      { locationId: location.locationId },
      { $setOnInsert: location },
      { upsert: true, runValidators: true },
    )
  }

  console.log('Building and location seed complete.')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
