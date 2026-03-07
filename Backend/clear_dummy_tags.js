const { getRedisClient } = require("./db/redisClient");

async function clearDummyTags() {
    try {
        const redisClient = await getRedisClient();
        const dummyTags = [];
        // for (let i = 1; i <= 30; i++) {
        //     dummyTags.push(`Variable${i}`);
        // }

        dummyTags.push("humidity");
        dummyTags.push("Motor Status");
        dummyTags.push("pressure");
        dummyTags.push("Pressure");
        dummyTags.push("temperature");
        dummyTags.push("Temperature");
        const deletedCount = await redisClient.hDel("tags", dummyTags);
        console.log(`✅ Successfully deleted ${deletedCount} dummy tags from Redis hash "tags"`);
        process.exit(0);
    } catch (err) {
        console.error("❌ Error clearing dummy tags:", err.message);
        process.exit(1);
    }
}

clearDummyTags();
