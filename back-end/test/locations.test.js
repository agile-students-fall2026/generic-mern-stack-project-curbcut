import { expect } from 'chai'
import request from 'supertest'
import app from '../app.js'
import readData from '../data/readData.js'
import Location from '../models/Location.js'

// Gillani's tests for GET /api/locations
describe('GET /api/locations', function () {
  // Save the entrances and floors from the JSON file in the test database
  before(async function () {
    await Location.insertMany(readData('locations.json'))
  })

  // Remove them again, so other tests start without them
  after(async function () {
    await Location.deleteMany({})
  })

  it('sends the list of entrances and floors', async function () {
    const response = await request(app).get('/api/locations')

    expect(response.status).to.equal(200)
    expect(response.body.length).to.be.above(0)
  })

  it('includes the Kimmel Center main entrance', async function () {
    const response = await request(app).get('/api/locations')

    // Look through the list for the main entrance
    let mainEntrance = null

    for (const item of response.body) {
      if (item.locationId === 'kimmel-main') {
        mainEntrance = item
      }
    }

    expect(mainEntrance.buildingName).to.equal('Kimmel Center')
    expect(mainEntrance.locationName).to.equal('Main entrance')
  })

  it('sends the same entrances and floors that were saved', async function () {
    const response = await request(app).get('/api/locations')

    expect(response.body).to.deep.equal(readData('locations.json'))
  })

  it('sends an empty list when the database has no locations', async function () {
    await Location.deleteMany({})

    const response = await request(app).get('/api/locations')

    expect(response.status).to.equal(200)
    expect(response.body).to.deep.equal([])

    // Put them back for any tests after this one
    await Location.insertMany(readData('locations.json'))
  })
})
