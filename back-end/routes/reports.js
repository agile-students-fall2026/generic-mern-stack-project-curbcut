import express from 'express'
import { randomUUID } from 'node:crypto'
import validateReport from '../validation/validateReport.js'
import handlePhotoUpload from '../middleware/handlePhotoUpload.js'
import requireAuth from '../middleware/requireAuth.js'
import Report from '../models/Report.js'
import Location from '../models/Location.js'
import Photo from '../models/Photo.js'
import validatePhoto from '../validation/validatePhoto.js'
import { savePhoto, deletePhoto } from '../services/photoStorage.js'

const router = express.Router()
router.get('/photos/:id', async function (request, response) {
  const photo = await Photo.findOne({ id: request.params.id })

  if (!photo) {
    return response.status(404).json({ error: 'Photo not found.' })
  }

  return response.type(photo.contentType).send(photo.contents)
})

router.get('/', async function (request, response) {
  const reports = await Report.find({}, '-_id -__v')
    .sort({ createdAt: -1, id: 1 })
    .lean()

  return response.json(reports)
})

router.post(
  '/',
  requireAuth,
  handlePhotoUpload,
  async function (request, response) {
    // The entrances and floors the report can be about
    const locations = await Location.find()
    const errors = validateReport(request.body, locations)
    const photo = request.file

    const photoError = validatePhoto(photo)

    if (photoError) {
      errors.photo = photoError
    }

    if (Object.keys(errors).length > 0) {
      return response.status(400).json({ errors })
    }
    const {
      buildingId,
      entranceId,
      floorId,
      category,
      description,
      observedAt,
    } = request.body
    const now = new Date().toISOString()
    const id = randomUUID()
    const report = {
      id,
      buildingId,
      entranceId: entranceId ?? null,
      floorId: floorId ?? null,
      category,
      description: description.trim(),
      observedAt,
      createdAt: now,
      updatedAt: now,
      photo: null,
      status: 'Active',
    }

    let savedReport

    try {
      report.photo = await savePhoto(photo)
      savedReport = await Report.create(report)
    } catch (error) {
      await deletePhoto(report.photo)
      throw error
    }

    const result = savedReport.toObject({ versionKey: false })
    delete result._id
    return response.status(201).json(result)
  },
)
export default router
