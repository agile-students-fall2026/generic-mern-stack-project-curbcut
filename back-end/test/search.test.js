import { expect } from 'chai'
import request from 'supertest'
import app from '../app.js'
import readData from '../data/readData.js'
import Building from '../models/Building.js'
import Location from '../models/Location.js'
import Report from '../models/Report.js'

// Gillani's tests for GET /api/search
describe('GET /api/search', function () {
  // Save the buildings, locations and reports from the JSON files in the
  // test database
  before(async function () {
    await Building.insertMany(readData('buildings.json').buildings)
    await Location.insertMany(readData('locations.json'))
    await Report.insertMany(readData('reports.json'))
  })

  // Remove them again, so other tests start without them
  after(async function () {
    await Building.deleteMany({})
    await Location.deleteMany({})
    await Report.deleteMany({})
  })

  it('finds a report by its category', async function () {
    const response = await request(app).get('/api/search?q=ramp')

    expect(response.status).to.equal(200)
    expect(response.body.buildings.length).to.equal(0)
    expect(response.body.reports.length).to.equal(1)
  })

  it('finds a building and its reports by the building name', async function () {
    const response = await request(app).get('/api/search?q=Kimmel Center')

    expect(response.body.buildings.length).to.equal(1)
    expect(response.body.buildings[0].name).to.equal('Kimmel Center')
    expect(response.body.reports.length).to.equal(1)
  })

  it('sends how many entrances and floors a building has', async function () {
    const response = await request(app).get('/api/search?q=kimmel')

    // Kimmel Center has 3 entrances and floors 1 to 5 in locations.json
    expect(response.body.buildings[0].entranceCount).to.equal(3)
    expect(response.body.buildings[0].floorCount).to.equal(5)
  })

  it('sends how many active reports a building has', async function () {
    const response = await request(app).get('/api/search?q=kimmel')

    // The one report in reports.json is active and at Kimmel Center
    expect(response.body.buildings[0].activeReportCount).to.equal(1)
  })

  it('sends the newest updated report first', async function () {
    // A second report, updated after the one from reports.json
    const newer = readData('reports.json')[0]
    newer.id = 'newer-report'
    newer.updatedAt = '2026-11-20T12:00:00.000Z'
    await Report.create(newer)

    const response = await request(app).get('/api/search?q=kimmel')

    expect(response.body.reports[0].id).to.equal('newer-report')
    expect(response.body.reports[1].id).to.equal('mock-report-1')

    await Report.deleteOne({ id: 'newer-report' })
  })

  it('finds a report by its entrance address', async function () {
    // A report at the LaGuardia entrance, whose address is 566 LaGuardia Place
    const report = readData('reports.json')[0]
    report.id = 'laguardia-report'
    report.entranceId = 'kimmel-laguardia'
    await Report.create(report)

    const response = await request(app).get('/api/search?q=566 laguardia')

    expect(response.body.reports.length).to.equal(1)
    expect(response.body.reports[0].id).to.equal('laguardia-report')

    await Report.deleteOne({ id: 'laguardia-report' })
  })

  it('finds a report by its description', async function () {
    const response = await request(app).get('/api/search?q=large boxes')

    expect(response.body.reports.length).to.equal(1)
    expect(response.body.reports[0].id).to.equal('mock-report-1')
  })

  it('finds a floor report by its floor name', async function () {
    // A report on floor 3 instead of at an entrance
    const report = readData('reports.json')[0]
    report.id = 'floor-report'
    report.entranceId = null
    report.floorId = 'kimmel-floor-3'
    await Report.create(report)

    const response = await request(app).get('/api/search?q=floor 3')

    expect(response.body.reports.length).to.equal(1)
    expect(response.body.reports[0].id).to.equal('floor-report')

    await Report.deleteOne({ id: 'floor-report' })
  })

  it('does not count resolved reports as active', async function () {
    // A second report at Kimmel Center that was cleared
    const report = readData('reports.json')[0]
    report.id = 'resolved-report'
    report.status = 'Resolved'
    await Report.create(report)

    const response = await request(app).get('/api/search?q=kimmel')

    // Still only the one active report from reports.json
    expect(response.body.buildings[0].activeReportCount).to.equal(1)

    await Report.deleteOne({ id: 'resolved-report' })
  })

  it('sends no reports when none are saved', async function () {
    await Report.deleteMany({})

    const response = await request(app).get('/api/search')

    expect(response.status).to.equal(200)
    expect(response.body.reports).to.deep.equal([])
    expect(response.body.buildings[0].activeReportCount).to.equal(0)

    // Put the report back for the tests after this one
    await Report.insertMany(readData('reports.json'))
  })

  it('sends buildings without the fields MongoDB adds', async function () {
    const response = await request(app).get('/api/search?q=kimmel')

    expect(response.body.buildings[0].id).to.equal('kimmel-center')
    expect(response.body.buildings[0]).to.not.have.property('_id')
    expect(response.body.buildings[0]).to.not.have.property('__v')
  })

  it('finds a report by its entrance name', async function () {
    const response = await request(app).get('/api/search?q=main entrance')

    expect(response.body.reports.length).to.equal(1)
  })

  it('ignores capital letters and extra spaces', async function () {
    const response = await request(app).get('/api/search?q=  KIMMEL  ')

    expect(response.body.buildings.length).to.equal(1)
  })

  it('sends nothing when nothing matches', async function () {
    const response = await request(app).get('/api/search?q=zzz')

    expect(response.body.buildings.length).to.equal(0)
    expect(response.body.reports.length).to.equal(0)
  })

  it('does not break when the search is sent twice', async function () {
    // ?q=a&q=b sends a list instead of text, so it is treated as empty
    const response = await request(app).get('/api/search?q=a&q=b')

    expect(response.status).to.equal(200)
  })

  it('sends every supported building when nothing was typed', async function () {
    const response = await request(app).get('/api/search')

    const counts = response.body.buildings.map((building) => [
      building.id,
      building.entranceCount,
      building.floorCount,
    ])
    expect(counts).to.have.deep.members([
      ['kimmel-center', 3, 5],
      ['bobst-library', 1, 4],
      ['silver-center', 2, 4],
      ['warren-weaver-hall', 1, 2],
      ['tisch-hall', 1, 5],
    ])
  })
})
