import mongoose from "mongoose";

const photoSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, required: true },
  },
  { _id: false },
);

const updateSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    reportId: { type: String, required: true },
    choice: { type: String, required: true },
    note: { type: String, required: true },
    createdAt: { type: Date, required: true },
    photo: { type: photoSchema, default: null },
  },
  { _id: false },
);

const reportSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  buildingId: { type: String, required: true },
  entranceId: { type: String, trim: true, minlength: 1, default: null },
  floorId: { type: String, trim: true, minlength: 1, default: null },
  category: { type: String, required: true },
  description: { type: String, required: true, trim: true },
  observedAt: { type: Date, required: true },
  status: { type: String, required: true },
  createdAt: { type: Date, required: true },
  updatedAt: { type: Date, required: true },
  photo: { type: photoSchema, default: null },
  updates: { type: [updateSchema], default: [] },
  updateCount: { type: Number, default: 0 },
});

reportSchema.pre("validate", function () {
  const hasEntrance = this.entranceId != null;
  const hasFloor = this.floorId != null;

  if (hasEntrance === hasFloor) {
    this.invalidate("entranceId", "Choose exactly one entrance or floor.");
  }
});

const Report = mongoose.model("Report", reportSchema);

export default Report;
