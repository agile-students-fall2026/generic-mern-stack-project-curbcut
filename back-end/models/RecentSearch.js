import mongoose from 'mongoose'

// One browser tab's recent searches, newest first, like
// { visitorId: 'a1b2c3', searches: ['ramp', 'elevator'] }
const recentSearchSchema = new mongoose.Schema({
  visitorId: { type: String, required: true },
  searches: [String],
})

const RecentSearch = mongoose.model('RecentSearch', recentSearchSchema)

export default RecentSearch
