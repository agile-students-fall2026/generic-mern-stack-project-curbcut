import { randomUUID } from 'node:crypto'
import Photo from '../models/Photo.js'
import validatePhoto from '../validation/validatePhoto.js'

export async function savePhoto(photo, alt = 'Submitted barrier photo') {
  if (!photo) return null

  const error = validatePhoto(photo)

  if (error) {
    throw new Error(error)
  }

  const extension = photo.mimetype === 'image/png' ? 'png' : 'jpg'
  const id = `${randomUUID()}.${extension}`

  await Photo.create({
    id,
    contents: photo.buffer,
    contentType: photo.mimetype,
  })

  return {
    url: `/api/reports/photos/${id}`,
    alt,
  }
}

export async function deletePhoto(photo) {
  if (!photo) return

  const id = photo.url.split('/').pop()

  await Photo.deleteOne({ id })
}
