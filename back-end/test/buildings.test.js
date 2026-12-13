import { expect } from 'chai'
import request from 'supertest'
import app from '../app.js'
import readData from '../data/readData.js'
import Building from '../models/Building.js'

describe('Building routes', function () {
  const fixture = readData('buildings.json')

  before(async function () {
    await Building.insertMany(fixture.buildings)
  })

  after(async function () {
    await Building.deleteMany({})
  })

  it('lists available and coming-soon buildings with their existing IDs', async function () {
    const response = await request(app).get('/api/buildings')

    expect(response.status).to.equal(200)
    expect(response.headers['content-type']).to.include('application/json')
    expect(response.body).to.deep.equal({ buildings: fixture.buildings })
  })

  it('returns the selected building and its elevator definitions', async function () {
    const response = await request(app).get('/api/buildings/kimmel-center')

    expect(response.status).to.equal(200)
    expect(response.body).to.include({
      id: 'kimmel-center',
      name: 'Kimmel Center',
      address: '60 Washington Square South, New York, NY',
      availability: 'available',
      photo: null,
      lastVerifiedAt: null,
    })
    expect(response.body.elevators).to.deep.equal([
      { id: 'kimmel-elevator-a', name: 'Elevator A' },
      { id: 'kimmel-elevator-b', name: 'Elevator B' },
    ])
  })

  it('preserves coming-soon availability and unknown information', async function () {
    const response = await request(app).get('/api/buildings/bobst-library')

    expect(response.status).to.equal(200)
    expect(response.body).to.include({
      id: 'bobst-library',
      availability: 'coming-soon',
      photo: null,
      lastVerifiedAt: null,
      elevators: null,
    })
  })

  it('returns a building added directly to the database', async function () {
    const building = {
      ...fixture.buildings[0],
      id: 'test-building',
      name: 'Test Building',
    }
    await Building.create(building)

    try {
      const detail = await request(app).get('/api/buildings/test-building')
      const list = await request(app).get('/api/buildings')

      expect(detail.status).to.equal(200)
      expect(detail.body).to.deep.equal(building)
      expect(list.body.buildings).to.deep.include(building)
    } finally {
      await Building.deleteOne({ id: building.id })
    }
  })

  it('returns a JSON 404 for an unknown building', async function () {
    const response = await request(app).get('/api/buildings/unknown-building')

    expect(response.status).to.equal(404)
    expect(response.headers['content-type']).to.include('application/json')
    expect(response.body).to.deep.equal({ error: 'Building not found.' })
  })
})
