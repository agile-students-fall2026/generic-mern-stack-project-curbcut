import { expect } from 'chai'
import request from 'supertest'
import app from '../app.js'
import { randomUUID } from 'node:crypto'
import User from '../models/User.js'
import Photo from '../models/Photo.js'
import Report from '../models/Report.js'
import Location from '../models/Location.js'
import readData from '../data/readData.js'
import validateUpdate from '../validation/validateUpdate.js'

describe('Report details and updates', function () {
  const originalReport = readData('reports.json')[0]

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXZkAAAAASUVORK5CYII=',
    'base64',
  )

  let token
  const previousSecret = process.env.JWT_SECRET
  const account = {
    email: 'report-updates@example.com',
    password: randomUUID(),
  }

  before(async function () {
    process.env.JWT_SECRET = randomUUID()
    await request(app).post('/api/auth/register').send(account).expect(201)
    const login = await request(app)
      .post('/api/auth/login')
      .send(account)
      .expect(200)
    token = login.body.token
  })

  after(async function () {
    await User.deleteOne({ email: account.email })
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  })

  function postUpdate(id) {
    return request(app)
      .post('/api/reports/' + id + '/updates')
      .set('Authorization', 'Bearer ' + token)
  }

  // New reports are checked against the entrances and floors in the database
  before(async function () {
    await Location.insertMany(readData('locations.json'))
  })

  after(async function () {
    await Location.deleteMany({})
  })

  beforeEach(async function () {
    await Report.create(originalReport)
  })

  afterEach(async function () {
    await Photo.deleteMany({})
    await Report.deleteMany({
      id: { $in: [originalReport.id, 'other-report'] },
    })
  })

  it('rejects a signed-out update without changing the report', async function () {
    const before = await Report.findOne({ id: originalReport.id }).lean()
    const response = await request(app)
      .post('/api/reports/' + originalReport.id + '/updates')
      .field('choice', "It's cleared")
      .field('note', 'Checked today.')
      .attach('photo', png, 'ramp.png')
    expect(response.status).to.equal(401)
    expect(await Photo.countDocuments()).to.equal(0)
    expect(
      await Report.findOne({ id: originalReport.id }).lean(),
    ).to.deep.equal(before)
  })

  it('saves an update on a newly submitted report and returns it after reload', async function () {
    const created = await request(app)
      .post('/api/reports')
      .set('Authorization', 'Bearer ' + token)
      .send({
        buildingId: 'kimmel-center',
        entranceId: 'kimmel-main',
        floorId: null,
        category: 'Blocked ramp',
        description: 'Boxes on the ramp.',
        observedAt: originalReport.observedAt,
      })
      .expect(201)
    const id = created.body.id
    try {
      const update = { choice: 'Still there', note: 'Checked again.' }
      await request(app)
        .post('/api/reports/' + id + '/updates')
        .set('Authorization', 'Bearer invalid')
        .send(update)
        .expect(401)
      const posted = await postUpdate(id).send(update).expect(201)
      const detail = await request(app)
        .get('/api/reports/' + id)
        .expect(200)
      expect(detail.body).to.deep.equal(posted.body)
      expect(detail.body.updateCount).to.equal(1)
    } finally {
      await Report.deleteOne({ id })
    }
  })

  it('returns original report fields with empty history and count zero', async function () {
    const response = await request(app).get('/api/reports/' + originalReport.id)

    expect(response.status).to.equal(200)
    expect(response.body).to.deep.equal({
      ...originalReport,
      updates: [],
      updateCount: 0,
    })
  })

  it('returns stored updates in order and counts the actual entries', async function () {
    const first = {
      id: 'update-1',
      reportId: originalReport.id,
      choice: 'Still there',
      note: 'Boxes are still here.',
      createdAt: '2026-11-02T10:00:00.000Z',
      photo: null,
    }
    const second = {
      ...first,
      id: 'update-2',
      choice: 'It has changed',
      note: 'One box remains.',
      createdAt: '2026-11-03T10:00:00.000Z',
    }
    const updates = [first, second]
    await Report.updateOne(
      { id: originalReport.id },
      {
        $set: { updates, updateCount: 99, updatedAt: second.createdAt },
      },
    )

    const response = await request(app).get('/api/reports/' + originalReport.id)

    expect(response.status).to.equal(200)
    expect(response.body).to.deep.equal({
      ...originalReport,
      updatedAt: second.createdAt,
      updates,
      updateCount: 2,
    })
  })

  it('returns JSON 404 errors for unknown reports without changing data', async function () {
    const before = await Report.findOne({ id: originalReport.id }).lean()
    const detail = await request(app).get('/api/reports/missing')
    const update = await postUpdate('missing').send({})

    expect(detail.status).to.equal(404)
    expect(detail.body).to.deep.equal({ error: 'Report not found.' })
    expect(update.status).to.equal(404)
    expect(update.body).to.deep.equal(detail.body)
    expect(
      await Report.findOne({ id: originalReport.id }).lean(),
    ).to.deep.equal(before)
  })

  for (const choice of ['Still there', 'It has changed']) {
    it(
      'reopens a report for ' +
        choice +
        ' and preserves original fields and history',
      async function () {
        const previousUpdate = {
          id: 'previous-update',
          reportId: originalReport.id,
          choice: 'Still there',
          note: 'An earlier observation.',
          createdAt: originalReport.createdAt,
          photo: null,
        }
        const saved = {
          ...originalReport,
          status: 'Resolved',
          updates: [previousUpdate],
        }
        await Report.updateOne(
          { id: saved.id },
          { $set: { ...saved, updateCount: 1 } },
        )

        const response = await postUpdate(originalReport.id).send({
          choice,
          note: '  Checked the entrance today.  ',
        })

        expect(response.status).to.equal(201)
        const report = response.body
        const update = report.updates[1]
        expect(report.status).to.equal('Active')
        expect(report.updateCount).to.equal(2)
        expect(report.updates).to.have.length(2)
        expect(report.updates[0]).to.deep.equal(previousUpdate)
        expect(update.note).to.equal('Checked the entrance today.')
        expect(update.choice).to.equal(choice)
        expect(update.reportId).to.equal(originalReport.id)
        expect(update.photo).to.equal(null)
        expect(update.id).to.be.a('string').and.not.be.empty
        expect(update.id).not.to.equal(previousUpdate.id)
        expect(Number.isNaN(Date.parse(update.createdAt))).to.equal(false)
        expect(report.updatedAt).to.equal(update.createdAt)
        for (const field of [
          'description',
          'photo',
          'createdAt',
          'observedAt',
          'buildingId',
          'entranceId',
          'floorId',
          'category',
        ]) {
          expect(report[field]).to.deep.equal(originalReport[field])
        }
        const detail = await request(app).get(
          '/api/reports/' + originalReport.id,
        )
        expect(detail.status).to.equal(200)
        expect(detail.body).to.deep.equal(report)
      },
    )
  }

  it('accepts an update without a photo and leaves another report untouched', async function () {
    const other = { ...originalReport, id: 'other-report' }
    await Report.create(other)
    const before = await Report.findOne({ id: other.id }).lean()
    const response = await postUpdate(originalReport.id).send({
      choice: 'Still there',
      note: 'The ramp is still blocked.',
    })

    expect(response.status).to.equal(201)
    expect(response.body.updates[0].photo).to.equal(null)
    expect(await Report.findOne({ id: other.id }).lean()).to.deep.equal(before)
  })

  function clearReport(id) {
    return postUpdate(id)
      .field('choice', "It's cleared")
      .field('note', 'The ramp is clear.')
      .attach('photo', png, 'ramp.png')
  }

  it('resolves a report and keeps the evidence after reopening', async function () {
    const id = originalReport.id
    const cleared = await clearReport(id).expect(201)
    const update = cleared.body.updates[0]
    expect(cleared.body.status).to.equal('Resolved')
    expect(cleared.body.updateCount).to.equal(1)
    expect(cleared.body.updatedAt).to.equal(update.createdAt)
    expect(cleared.body.photo).to.deep.equal(originalReport.photo)
    expect(update.choice).to.equal("It's cleared")

    const detail = await request(app)
      .get('/api/reports/' + id)
      .expect(200)
    expect(detail.body).to.deep.equal(cleared.body)

    const reopened = await postUpdate(id)
      .field('choice', 'It has changed')
      .field('note', 'A box is back.')
      .attach('photo', png, 'box.png')
      .expect(201)
    expect(reopened.body.status).to.equal('Active')
    expect(reopened.body.updateCount).to.equal(2)
    expect(reopened.body.updates[0]).to.deep.equal(update)
    expect(reopened.body.updates[1].photo.url).not.to.equal(update.photo.url)

    const photo = await request(app).get(update.photo.url).expect(200)
    expect(photo.type).to.equal('image/png')
    expect(photo.body).to.deep.equal(png)
  })

  it('rejects an invalid photo without changing the report', async function () {
    const id = originalReport.id
    const before = await Report.findOne({ id }).lean()
    const response = await postUpdate(id)
      .field('choice', "It's cleared")
      .field('note', 'The ramp is clear.')
      .attach('photo', Buffer.from('not an image'), 'ramp.png')
      .expect(400)
    expect(response.body.errors.photo).to.equal(
      'Choose a valid JPEG or PNG photo.',
    )
    expect(await Photo.countDocuments()).to.equal(0)
    expect(await Report.findOne({ id }).lean()).to.deep.equal(before)
  })

  it('removes the uploaded photo if the report is missing', async function () {
    await clearReport('missing').expect(404)
    expect(await Photo.countDocuments()).to.equal(0)
  })

  it('removes the new photo if saving the update fails', async function () {
    const id = originalReport.id
    const before = await Report.findOne({ id }).lean()
    const findOneAndUpdate = Report.findOneAndUpdate
    try {
      Report.findOneAndUpdate = function () {
        throw new Error('Simulated update database failure')
      }
      await clearReport(id).expect(500)
    } finally {
      Report.findOneAndUpdate = findOneAndUpdate
    }
    expect(await Photo.countDocuments()).to.equal(0)
    expect(await Report.findOne({ id }).lean()).to.deep.equal(before)
  })

  it('rejects invalid updates without changing the saved report', async function () {
    const invalidUpdates = [
      {},
      { choice: 'wrong', note: 'Checked today.' },
      { choice: 123, note: 'Checked today.' },
      { choice: 'Still there', note: '  ' },
      { choice: 'Still there', note: 123 },
      { choice: "It's cleared", note: 'The ramp is clear.' },
      { choice: 'Still there', note: 'Checked.', photo: 'bad' },
      {
        choice: 'Still there',
        note: 'Checked.',
        photo: { url: 'blob:temporary' },
      },
      {
        choice: "It's cleared",
        note: 'Checked.',
        photo: { url: '/some-photo.png' },
      },
    ]
    const before = await Report.findOne({ id: originalReport.id }).lean()
    for (const values of invalidUpdates) {
      const response = await postUpdate(originalReport.id).send(values)

      expect(response.status).to.equal(400)
      expect(response.body.errors).to.be.an('object').and.not.be.empty
      expect(
        await Report.findOne({ id: originalReport.id }).lean(),
      ).to.deep.equal(before)
    }
  })

  it('validates missing input and accepts a valid observation directly', function () {
    expect(validateUpdate(undefined)).to.have.keys('choice', 'note')
    expect(validateUpdate(null)).to.have.keys('choice', 'note')
    expect(
      validateUpdate({ choice: 'Still there', note: 'Checked.', photo: null }),
    ).to.deep.equal({})
  })
})
