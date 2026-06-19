const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const TestResult = require("./models/TestResult");

async function cleanup() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected successfully.");

    const allResults = await TestResult.find({}).sort({ date: -1 });
    console.log(`Found ${allResults.length} total test results in database.`);

    const userGroups = {};
    allResults.forEach((res) => {
      if (!userGroups[res.userId]) {
        userGroups[res.userId] = [];
      }
      userGroups[res.userId].push(res);
    });

    let duplicatesDeleted = 0;
    let scoresUpdated = 0;

    for (const userId of Object.keys(userGroups)) {
      const results = userGroups[userId];
      // Sort chronologically ascending to process duplicates
      results.sort((a, b) => new Date(a.date) - new Date(b.date));

      const toKeep = [];
      const toDelete = [];

      for (let i = 0; i < results.length; i++) {
        const current = results[i];
        let isDuplicate = false;

        // Check if there is an existing kept result within 2 minutes
        for (const kept of toKeep) {
          const timeDiff = Math.abs(new Date(current.date) - new Date(kept.date));
          if (timeDiff < 2 * 60 * 1000) { // 2 minutes
            isDuplicate = true;
            toDelete.push({ current, kept });
            break;
          }
        }

        if (!isDuplicate) {
          toKeep.push(current);
        }
      }

      // Process duplicates
      for (const pair of toDelete) {
        const { current, kept } = pair;
        console.log(`\nDetected duplicate pair for user ${userId}:`);
        console.log(`  Kept record: ID ${kept._id}, date: ${kept.date}, score: ${kept.score}, questions: ${kept.questions.length}`);
        console.log(`  Duplicate to delete: ID ${current._id}, date: ${current.date}, score: ${current.score}, questions: ${current.questions.length}`);

        // Merge scores if one has percentage and one has raw score
        let bestPercentage = 0;
        let totalQs = kept.questions.length || 12;

        if (kept.score > totalQs) {
          bestPercentage = kept.score;
        } else if (current.score > totalQs) {
          bestPercentage = current.score;
        } else {
          // If both are raw, maybe one is MCQ only and one has scaled score
          // Keep the higher raw score
          const rawScore = Math.max(kept.score || 0, current.score || 0);
          bestPercentage = Math.round((rawScore / totalQs) * 100);
        }

        const newScore = Math.round((bestPercentage / 100) * totalQs);
        kept.score = newScore;

        // Delete the duplicate record
        await TestResult.findByIdAndDelete(current._id);
        duplicatesDeleted++;

        // Update the kept record's score
        await TestResult.findByIdAndUpdate(kept._id, { score: newScore });
        scoresUpdated++;
        console.log(`  => Kept record updated with new score ${newScore} (representing ${bestPercentage}%)`);
      }

      // Also clean up any standalone records that have percentage scores (> questions.length)
      for (const kept of toKeep) {
        const totalQs = kept.questions.length || 12;
        if (kept.score > totalQs) {
          const rawPercentage = kept.score;
          const newScore = Math.min(Math.round((rawPercentage / 100) * totalQs), totalQs);
          await TestResult.findByIdAndUpdate(kept._id, { score: newScore });
          scoresUpdated++;
          console.log(`Updated standalone record ${kept._id}: changed score from percentage ${rawPercentage} to scaled score ${newScore}/${totalQs}`);
        }
      }
    }

    console.log(`\nCleanup complete! Deleted ${duplicatesDeleted} duplicates and updated/normalized ${scoresUpdated} test scores.`);
  } catch (error) {
    console.error("Error during cleanup:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
  }
}

cleanup();
