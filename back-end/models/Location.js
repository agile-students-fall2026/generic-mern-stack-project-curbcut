import mongoose from 'mongoose'

const locationSchema = new mongoose.Schema({
  locationId: { type: String, required: true, unique: true },
  buildingId: { type: String, required: true },
  buildingName: { type: String, required: true },
  locationName: { type: String, required: true },
  locationType: { type: String, required: true, enum: ['entrance', 'floor'] },
  location: String,
  photo: { url: String, alt: String },
  lastVerifiedAt: String,
  stepFree: Boolean,
  stepFreeDetails: String,
  doorType: String,
  doorWidthInches: Number,
  rampDetails: String,
  nearestElevatorId: String,
  elevatorDirections: String,
  openingHours: String,
  number: Number,
  description: String,
  elevatorService: String,
  elevatorIds: { type: [String], default: undefined },
  dataKind: String,
})

const Location = mongoose.model('Location', locationSchema)

export default Location
