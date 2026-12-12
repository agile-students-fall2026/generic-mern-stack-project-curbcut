export const maxPhotoSize = 5_000_000

export default function validatePhoto(photo) {
  if (!photo) return null

  if (!['image/jpeg', 'image/png'].includes(photo.mimetype)) {
    return 'Choose a JPEG or PNG photo.'
  }

  if (!Buffer.isBuffer(photo.buffer) || photo.buffer.length === 0) {
    return 'Choose a photo that is not empty.'
  }

  if (photo.buffer.length > maxPhotoSize) {
    return 'Choose a photo no larger than 5 MB.'
  }

  const signature =
    photo.mimetype === 'image/png'
      ? Buffer.from('89504e470d0a1a0a', 'hex')
      : Buffer.from('ffd8ff', 'hex')

  if (!photo.buffer.subarray(0, signature.length).equals(signature)) {
    return 'Choose a valid JPEG or PNG photo.'
  }

  return null
}
