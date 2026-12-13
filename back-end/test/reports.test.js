// Abdullah's tests for GET /api/reports and POST /api/reports go here.
// Look at app.test.js for an example of how to write one.

import { expect } from 'chai'
import request from 'supertest'
import app from '../app.js'
import authenticatedPost from './helpers/authenticatedPost.js'
import Report from '../models/Report.js'
import Photo from '../models/Photo.js'
import Location from '../models/Location.js'
import readData from '../data/readData.js'
import { reporters } from 'mocha'

describe('report routes', function () {
  function validSubmission() {
    return {
      buildingId: 'kimmel-center',
      entranceId: 'kimmel-main',
      floorId: null,
      category: 'Blocked ramp',
      description: 'Blocked',
      observedAt: '2026-11-01T15:00:00.000Z',
    }
  }
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXZkAAAAASUVORK5CYII=',
    'base64',
  )

  const jpeg = Buffer.from(
    '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AP//Z',
    'base64',
  )

  function submitWithPhoto(contents, filename, contentType) {
    const submission = validSubmission()

    return authenticatedPost(app, '/api/reports')
      .field('buildingId', submission.buildingId)
      .field('entranceId', submission.entranceId)
      .field('category', submission.category)
      .field('description', submission.description)
      .field('observedAt', submission.observedAt)
      .attach('photo', contents, { filename, contentType })
  }
  // New reports are checked against the entrances and floors in the
  // database, so save them in the test database first
  before(async function () {
    await Location.insertMany(readData('locations.json'))
  })

  after(async function () {
    await Location.deleteMany({})
  })

  beforeEach(async function () {
    await Report.deleteMany({})
    await Photo.deleteMany({})
  })

  afterEach(async function () {
    await Report.deleteMany({})
    await Photo.deleteMany({})
  })

  describe('GET /api/reports', function () {
    it('returns the seeded report with its original fields', async function () {
      const fixtures = readData(`reports.json`)
      await Report.create(fixtures)
      const response = await request(app).get('/api/reports')
      expect(response.status).to.equal(200)
      expect(response.body).to.be.an('array')

      const report = response.body.find(function (report) {
        return report.id === 'mock-report-1'
      })

      expect(report).to.deep.equal({
        id: 'mock-report-1',
        buildingId: 'kimmel-center',
        entranceId: 'kimmel-main',
        floorId: null,
        category: 'Blocked ramp',
        description:
          'The main entrance ramp is blocked by several large boxes.',
        observedAt: '2026-11-01T15:00:00.000Z',
        createdAt: '2026-11-01T15:05:00.000Z',
        updatedAt: '2026-11-01T15:05:00.000Z',
        photo: {
          url: 'https://picsum.photos/id/1076/800/450',
          alt: 'Placeholder image for the blocked ramp report',
        },
        status: 'Active',
        updates: [],
        updateCount: 0,
      })
    })

    it('returns an empty list when no reports exist', async function () {
      const response = await request(app).get('/api/reports')

      expect(response.status).to.equal(200)
      expect(response.body).to.deep.equal([])
    })

    it('returns two reports in newest-created-first order', async function () {
      const older = {
        ...validSubmission(),
        id: 'older-report',
        status: 'Active',
        createdAt: '2026-11-02T12:00:00.000Z',
        updatedAt: '2026-11-04T12:00:00.000Z',
      }

      const newer = {
        ...validSubmission(),
        id: 'newer-report',
        status: 'Active',
        createdAt: '2026-11-03T12:00:00.000Z',
        updatedAt: '2026-11-03T12:00:00.000Z',
      }

      await Report.create(older)
      await Report.create(newer)

      const response = await request(app).get('/api/reports')

      expect(response.status).to.equal(200)
      const ids = response.body.map((report) => report.id)
      expect(ids).to.deep.equal([newer.id, older.id])
    })
  })

  describe('POST /api/reports', function () {
    it('rejects missing and invalid bearer tokens', async function () {
      const missing = await request(app).post('/api/reports').send({})
      const invalid = await request(app)
        .post('/api/reports')
        .set('Authorization', 'Bearer invalid-token')
        .send({})

      expect(missing.status).to.equal(401)
      expect(invalid.status).to.equal(401)
      expect(missing.body.error).to.equal('Authentication required.')
      expect(invalid.body.error).to.equal('Authentication required.')
    })

    const descriptionError =
      'Enter a proper description to clarify the situation to the users.'
    const categoryError = 'Choose a valid category.'
    const locationError =
      'Choose a valid entrance or floor for the selected building.'
    const timeError = 'Choose a valid observation date and time.'

    const invalidCases = [
      [
        'missing description',
        { description: undefined },
        'description',
        descriptionError,
      ],
      [
        'numeric description',
        { description: 123 },
        'description',
        descriptionError,
      ],
      [
        'empty description',
        { description: '' },
        'description',
        descriptionError,
      ],
      [
        'whitespace-only description',
        { description: '   ' },
        'description',
        descriptionError,
      ],
      ['missing category', { category: undefined }, 'category', categoryError],
      [
        'unsupported category',
        { category: 'Unknown' },
        'category',
        categoryError,
      ],
      [
        'missing building',
        { buildingId: undefined },
        'location',
        locationError,
      ],
      [
        'both entrance and floor',
        { floorId: 'kimmel-floor-1' },
        'location',
        locationError,
      ],
      [
        'neither entrance nor floor',
        { entranceId: null },
        'location',
        locationError,
      ],
      [
        'unknown building',
        { buildingId: 'another-building' },
        'location',
        locationError,
      ],
      [
        'missing observation time',
        { observedAt: undefined },
        'observedAt',
        timeError,
      ],
      [
        'malformed observation time',
        { observedAt: 'yesterday' },
        'observedAt',
        timeError,
      ],
      [
        'future observation time',
        { observedAt: new Date(Date.now() + 86_400_000).toISOString() },
        'observedAt',
        'The observation time cannot be in the future.',
      ],
    ]

    for (const [name, changes, field, message] of invalidCases) {
      it(`rejects ${name} without saving a report`, async function () {
        const submission = { ...validSubmission(), ...changes }
        const countBefore = await Report.countDocuments()

        const response = await authenticatedPost(app, '/api/reports').send(
          submission,
        )

        expect(response.status).to.equal(400)
        expect(response.body.errors[field]).to.equal(message)
        expect(await Report.countDocuments()).to.equal(countBefore)
      })
    }

    it('creates a valid report and returns it in GET /api/reports', async function () {
      const report = {
        buildingId: 'kimmel-center',
        entranceId: 'kimmel-main',
        floorId: null,
        category: 'Blocked ramp',
        observedAt: '2026-11-01T15:00:00.000Z',
        description:
          'Several heavy delivery boxes are blocking wheelchair access to the main entrance.',
      }

      const created = await authenticatedPost(app, '/api/reports').send(report)

      expect(created.status).to.equal(201)
      expect(created.body.id).to.be.a('string').and.not.be.empty

      const list = await request(app).get('/api/reports')

      expect(list.status).to.equal(200)
      expect(list.body).to.be.an('array')

      const savedReport = list.body.find(function (item) {
        return item.id === created.body.id
      })

      expect(savedReport).to.be.an('object')
      expect(savedReport.description).to.equal(report.description.trim())
    })

    it('rejects a valid floor with an invalid entrance and leaves stored reports unchanged', async function () {
      const reportCountBefore = await Report.countDocuments()

      const report = {
        buildingId: 'kimmel-center',
        entranceId: 'does-not-exist',
        floorId: 'kimmel-floor-1',
        category: 'Elevator outage',
        observedAt: '2026-11-01T15:00:00.000Z',
        description:
          'The elevator on the first floor is out of service and blocking wheelchair access.',
      }

      const response = await authenticatedPost(app, '/api/reports').send(report)

      expect(response.status).to.equal(400)
      expect(response.body.errors.location).to.equal(
        'Choose a valid entrance or floor for the selected building.',
      )
      expect(await Report.countDocuments()).to.equal(reportCountBefore)
    })
  })

  it('rejects a text file uploaded as a PNG', async function () {
    const response = await submitWithPhoto(
      Buffer.from('plain text'),
      'photo.png',
      'image/png',
    )

    expect(response.status).to.equal(400)
    expect(response.body.errors.photo).to.equal(
      'Choose a valid JPEG or PNG photo.',
    )
    expect(await Report.countDocuments()).to.equal(0)
    expect(await Photo.countDocuments()).to.equal(0)
  })

  it('rejects a photo larger than 5 MB', async function () {
    const largePhoto = Buffer.alloc(5_000_001)
    png.copy(largePhoto)

    const response = await submitWithPhoto(largePhoto, 'large.png', 'image/png')

    expect(response.status).to.equal(400)
    expect(response.body.errors.photo).to.equal(
      'Choose a photo no larger than 5 MB.',
    )
    expect(await Report.countDocuments()).to.equal(0)
    expect(await Photo.countDocuments()).to.equal(0)
  })
  it('rejects an unsupported photo type', async function () {
    const response = await submitWithPhoto(
      Buffer.from('example document'),
      'document.pdf',
      'application/pdf',
    )

    expect(response.status).to.equal(400)
    expect(response.body.errors.photo).to.equal('Choose a JPEG or PNG photo.')
    expect(await Report.countDocuments()).to.equal(0)
    expect(await Photo.countDocuments()).to.equal(0)
  })
  it('rejects an empty photo', async function () {
    const response = await submitWithPhoto(
      Buffer.alloc(0),
      'empty.png',
      'image/png',
    )

    expect(response.status).to.equal(400)
    expect(response.body.errors.photo).to.equal(
      'Choose a photo that is not empty.',
    )
    expect(await Report.countDocuments()).to.equal(0)
    expect(await Photo.countDocuments()).to.equal(0)
  })

  for (const { name, contents, filename, contentType } of [
    {
      name: 'PNG',
      contents: png,
      filename: 'ramp.png',
      contentType: 'image/png',
    },
    {
      name: 'JPEG',
      contents: jpeg,
      filename: 'ramp.jpg',
      contentType: 'image/jpeg',
    },
  ]) {
    it(`saves and retrieves a valid ${name} photo`, async function () {
      const created = await submitWithPhoto(contents, filename, contentType)

      expect(created.status).to.equal(201)
      expect(created.body.photo).to.have.all.keys('url', 'alt')
      expect(created.body.photo.alt).to.equal('Submitted barrier photo')

      expect(await Report.countDocuments()).to.equal(1)
      expect(await Photo.countDocuments()).to.equal(1)

      const storedPhoto = await Photo.findOne()

      expect(storedPhoto).to.exist
      expect(storedPhoto.contentType).to.equal(contentType)
      expect(storedPhoto.contents.equals(contents)).to.equal(true)
      expect(storedPhoto.createdAt).to.be.instanceOf(Date)

      expect(created.body.photo.url).to.equal(
        `/api/reports/photos/${storedPhoto.id}`,
      )

      const list = await request(app).get('/api/reports')

      expect(list.status).to.equal(200)

      const saved = list.body.find((report) => report.id === created.body.id)

      expect(saved).to.exist
      expect(saved.photo).to.deep.equal(created.body.photo)
      expect(saved.photo).to.have.all.keys('url', 'alt')
      expect(saved).to.not.have.property('contents')

      const downloaded = await request(app).get(created.body.photo.url)

      expect(downloaded.status).to.equal(200)
      expect(downloaded.type).to.equal(contentType)
      expect(downloaded.body.equals(contents)).to.equal(true)
    })
  }
  it('returns 404 when a requested photo does not exist', async function () {
    const response = await request(app).get(
      '/api/reports/photos/nonexistent.png',
    )

    expect(response.status).to.equal(404)
    expect(response.body.error).to.equal('Photo not found.')
  })

  it('creates and saves a report with a one-word description', async function () {
    const submission = validSubmission()

    const created = await authenticatedPost(app, '/api/reports').send(
      submission,
    )

    expect(created.status).to.equal(201)
    expect(created.body.id).to.be.a('string').and.not.be.empty
    expect(created.body.status).to.equal('Active')
    expect(created.body.photo).to.equal(null)
    expect(await Photo.countDocuments()).to.equal(0)
    expect(created.body.observedAt).to.equal(submission.observedAt)

    for (const timestamp of [created.body.createdAt, created.body.updatedAt]) {
      expect(timestamp).to.be.a('string')
      expect(Number.isFinite(Date.parse(timestamp))).to.equal(true)
    }

    const list = await request(app).get('/api/reports')
    expect(list.status).to.equal(200)

    const matches = list.body.filter((report) => report.id === created.body.id)
    expect(matches).to.have.lengthOf(1)
    expect(matches[0].description).to.equal('Blocked')
    expect(matches[0].photo).to.equal(null)
  })

  it('leaves no report or photo when the report is invalid', async function () {
    const reportCountBefore = await Report.countDocuments()
    const photoCountBefore = await Photo.countDocuments()
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXZkAAAAASUVORK5CYII=',
      'base64',
    )

    const response = await authenticatedPost(app, '/api/reports')
      .field('buildingId', 'kimmel-center')
      .field('entranceId', 'kimmel-main')
      .field('category', 'Blocked ramp')
      .field('description', ' ')
      .field('observedAt', '2026-11-01T15:00:00.000Z')
      .attach('photo', png, { filename: 'ramp.png', contentType: 'image/png' })

    expect(response.status).to.equal(400)
    expect(response.body.errors).to.have.property('description')
    expect(response.body.errors).to.not.have.property('photo')
    expect(await Report.countDocuments()).to.equal(reportCountBefore)
    expect(await Photo.countDocuments()).to.equal(photoCountBefore)
  })
  it('removes the uploaded photo when saving the report fails', async function () {
    const originalCreate = Report.create
    const reportCountBefore = await Report.countDocuments()
    const photoCountBefore = await Photo.countDocuments()
    let photoCountDuringFailure

    try {
      Report.create = async function () {
        photoCountDuringFailure = await Photo.countDocuments()
        throw new Error('Simulated report database failure')
      }

      const response = await submitWithPhoto(png, 'ramp.png', 'image/png')

      expect(response.status).to.equal(500)
      expect(photoCountDuringFailure).to.equal(photoCountBefore + 1)
      expect(await Report.countDocuments()).to.equal(reportCountBefore)
      expect(await Photo.countDocuments()).to.equal(photoCountBefore)
    } finally {
      Report.create = originalCreate
    }
  })
})
