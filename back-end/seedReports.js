import "dotenv/config";
import mongoose from "mongoose";
import readData from "./data/readData.js";
import Report from "./models/Report.js";

try {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing. Add it to back-end/.env.");
  }

  const reports = readData("reports.json");
  await mongoose.connect(process.env.MONGODB_URI);
  await Report.init();

  for (const report of reports) {
    await new Report(report).validate();
    await Report.updateOne(
      { id: report.id },
      { $setOnInsert: report },
      { upsert: true, runValidators: true },
    );
  }

  console.log("Report seed complete.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
