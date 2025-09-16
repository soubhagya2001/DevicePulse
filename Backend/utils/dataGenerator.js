const { getRedisClient } = require("../db/redisClient");
//Generates random numbers between start and end
function generateVariables(start, end) {
    const result = {};
    for (let i = start; i <= end; i++) {
      result[`Variable${i}`] = Math.floor(Math.random() * 10) + 1;
    }
    return result;
  }

  async function generateValueAndStoreInReddis(){
    const values = generateVariables(1, 30);
    const redisClient = await getRedisClient();

    //save latest values
    await redisClient.hSet("tags", values);

    //publish latest values
    for (const tag of Object.keys(values)) {
      await redisClient.publish(`${tag}`, values[tag].toString());
    }
    // console.log("🔄 Updated tags:", values);
  }
module.exports = { generateVariables,generateValueAndStoreInReddis };