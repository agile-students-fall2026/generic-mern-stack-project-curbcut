function validateReport({ location, category, observedAt, description }) {
  const errors = {}

  if (!location?.buildingId || !location?.locationId) {
    errors.location = 'Choose a building and entrance or floor.'
  }

  const categories = [
    'Blocked ramp',
    'Elevator outage',
    'Construction',
    'Door issue',
    'Other',
  ]

  if (!categories.includes(category)) {
    errors.category = 'Choose one barrier category.'
  }

  if (!(observedAt instanceof Date) || Number.isNaN(observedAt.getTime())) {
    errors.observedAt = 'Choose a valid observation date and time.'
  } else if (observedAt.getTime() > Date.now()) {
    errors.observedAt = 'The observation time cannot be in the future.'
  }

  if (typeof description !== 'string' || description.trim() === '') {
    errors.description =
      'Enter a proper description to clarify the situation to the users.'
  }
  return errors
}
export default validateReport
