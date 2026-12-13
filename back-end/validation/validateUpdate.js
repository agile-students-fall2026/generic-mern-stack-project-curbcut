import validatePhoto from './validatePhoto.js'

function validateUpdate(values, photo) {
  const errors = {}
  const choice = values?.choice
  const note = values?.note
  const choices = ['Still there', "It's cleared", 'It has changed']

  if (!choices.includes(choice)) {
    errors.choice = 'Choose what you observed.'
  }

  if (typeof note !== 'string' || !note.trim()) {
    errors.note = 'Describe what you observed.'
  }

  const photoError = validatePhoto(photo)
  if (values?.photo != null) {
    errors.photo = 'Upload a photo file.'
  } else if (photoError) {
    errors.photo = photoError
  } else if (choice === "It's cleared" && !photo) {
    errors.photo = 'Add a photo showing the cleared location.'
  }

  return errors
}

export default validateUpdate
