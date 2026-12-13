import express from 'express'
import requireAuth from '../middleware/requireAuth.js'
import handlePhotoUpload from '../middleware/handlePhotoUpload.js'
import { savePhoto, deletePhoto } from '../services/photoStorage.js'
import Report from '../models/Report.js'
import { randomUUID } from 'node:crypto'
import validateUpdate from '../validation/validateUpdate.js'

const router = express.Router()

async function sendReport(request, response) {
  const report = await Report.findOne(
    { id: request.params.reportId },
    '-_id -__v',
  ).lean()

  if (!report) {
    response.status(404).json({ error: 'Report not found.' })
    return
  }

  const updates = report.updates || []
  response.json({ ...report, updates, updateCount: updates.length })
}

async function addUpdate(request, response) {
  const reportId = request.params.reportId
  const errors = validateUpdate(request.body, request.file)
  if (Object.keys(errors).length > 0) {
    if (!(await Report.exists({ id: reportId }))) {
      response.status(404).json({ error: 'Report not found.' })
      return
    }
    response.status(400).json({ errors })
    return
  }

  const { choice, note } = request.body

  const update = {
    id: randomUUID(),
    reportId,
    choice,
    note: note.trim(),
    createdAt: new Date().toISOString(),
    photo: null,
  }

  let status = 'Active'
  if (choice === "It's cleared") {
    status = 'Resolved'
  }

  let report
  try {
    update.photo = await savePhoto(
      request.file,
      'Photo attached to this update',
    )
    report = await Report.findOneAndUpdate(
      { id: reportId },
      {
        $push: { updates: update },
        $inc: { updateCount: 1 },
        $max: { updatedAt: new Date(update.createdAt) },
        $set: { status },
      },
      { returnDocument: 'after', projection: '-_id -__v', runValidators: true },
    ).lean()
  } catch (error) {
    await deletePhoto(update.photo)
    throw error
  }

  if (!report) {
    await deletePhoto(update.photo)
    response.status(404).json({ error: 'Report not found.' })
    return
  }

  report.updateCount = report.updates.length
  response.status(201).json(report)
}

router.get('/:reportId', sendReport)
router.post('/:reportId/updates', requireAuth, handlePhotoUpload, addUpdate)

export default router
