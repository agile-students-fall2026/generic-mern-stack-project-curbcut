import multer from 'multer'
import { maxPhotoSize } from '../validation/validatePhoto.js'

const uploadPhoto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxPhotoSize },
}).single('photo')

export default function handlePhotoUpload(request, response, next) {
  uploadPhoto(request, response, function (error) {
    if (!error) return next()
    if (!(error instanceof multer.MulterError)) return next(error)

    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'Choose a photo no larger than 5 MB.'
        : 'Upload one file using the photo field.'

    return response.status(400).json({ errors: { photo: message } })
  })
}
