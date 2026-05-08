// import mongoose from "mongoose";

// const activitySchema = new mongoose.Schema({
//   userId: { type: String, required: true, unique: true },
//   xp: { type: Number, default: 1200 },
//   streak: { type: Number, default: 5 },
//   studyTime: { type: String, default: "12h" },
//   dailyGoal: { type: String, default: "70%" },
//   lastClaimed: { type: Date }, // Yeh check karega ki aaj ka XP liya ya nahi
//   missions: [
//     {
//       title: String,
//       progress: Number,
//       status: String,
//       color: String,
//       date: String,
//     },
//   ],
// });

// export default mongoose.model("Activity", activitySchema);








const activitySchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  xp: { type: Number, default: 1200 },
  streak: { type: Number, default: 12 },
  // Naya Section: Page-wise Time Tracking (in seconds)
  pageAnalytics: [
    {
      pageName: String,
      timeSpent: { type: Number, default: 0 }, // Seconds mein
      lastVisited: { type: Date, default: Date.now }
    }
  ],
  missions: [
    { title: String, progress: Number, status: String, color: String }
  ]
}, { timestamps: true });