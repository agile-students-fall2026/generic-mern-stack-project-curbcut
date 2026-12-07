import { expect } from 'chai'
import request from 'supertest'
import app from '../app.js'
import readData from '../data/readData.js'
import Building from '../models/Building.js'
import Location from '../models/Location.js'

describe('GET /api/about', function () {
  // Save the buildings, entrances and floors in the test database
  before(async function () {
    await Building.insertMany(readData('buildings.json').buildings)
    await Location.insertMany(readData('locations.json'))
  })

  // Remove them again, so other tests start without them
  after(async function () {
    await Building.deleteMany({})
    await Location.deleteMany({})
  })

  it('returns available coverage information', async function () {
    const response = await request(app).get('/api/about')

    expect(response.status).to.equal(200)
    expect(response.body.buildings).to.be.an('array')
    expect(response.body.floorCount).to.be.a('number')
  })

  it('includes only available buildings', async function () {
    const response = await request(app).get('/api/about')

    // A coming-soon building must not contribute to About coverage.
    expect(
      response.body.buildings.every(
        (building) => building.availability === 'available',
      ),
    ).to.equal(true)
  })

  it('counts the floors of the available buildings', async function () {
    const response = await request(app).get('/api/about')

    // Kimmel Center is the only available building, and it has 5 floors
    expect(response.body.buildings.length).to.equal(1)
    expect(response.body.buildings[0].name).to.equal('Kimmel Center')
    expect(response.body.floorCount).to.equal(5)
  })
})
