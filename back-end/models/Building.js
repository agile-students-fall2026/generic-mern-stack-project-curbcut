import mongoose from 'mongoose'

const buildingSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  address: String,
  availability: {
    type: String,
    required: true,
    enum: ['available', 'coming-soon'],
  },
  photo: { url: String, alt: String },
  lastVerifiedAt: String,
  elevators: {
    type: [{ _id: false, id: String, name: String }],
    default: null,
  },
})

const Building = mongoose.model('Building', buildingSchema)

export default Building
