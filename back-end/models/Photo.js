import mongoose from 'mongoose'

const photoSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  contents: { type: Buffer, required: true },
  contentType: {
    type: String,
    required: true,
    enum: ['image/jpeg', 'image/png'],
  },
  createdAt: { type: Date, required: true, default: Date.now },
})

export default mongoose.model('Photo', photoSchema)
