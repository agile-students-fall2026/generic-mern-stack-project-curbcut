// Reads the settings in the .env file, like PORT and MONGODB_URI
import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'

// The port comes from the .env file, or 3000 if there is no .env file
const port = process.env.PORT || 3000

// Stop if the .env file has no database address
if (!process.env.MONGODB_URI) {
  console.log('MONGODB_URI is missing. Add it to the .env file.')
  process.exit(1)
}

if (!process.env.JWT_SECRET) {
  console.log('JWT_SECRET is missing. Add it to the .env file.')
  process.exit(1)
}

// Connect to the MongoDB Atlas database, and stop if it does not work
try {
  await mongoose.connect(process.env.MONGODB_URI)
  console.log('Connected to MongoDB')
} catch (error) {
  console.log('Could not connect to MongoDB: ' + error.message)
  process.exit(1)
}

// Starts the back end and prints where it is running
app.listen(port, function () {
  console.log('CurbCut back end is running at http://localhost:' + port)
})
