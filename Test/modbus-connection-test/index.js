const ModbusRTU = require("modbus-serial");
const fs = require("fs");

const config = JSON.parse(fs.readFileSync("./config.json"));
const client = new ModbusRTU();

async function start() {
    await client.connectTCP("127.0.0.1", { port: config.port });
    client.setID(config.slaveId);

    console.log("✅ Connected to Modbus Simulator");

    setInterval(async () => {
        try {
            // Determine max address needed
            const maxAddress = Math.max(...config.tags.map(t => t.address));

            const hr = await client.readHoldingRegisters(0, maxAddress + 1);
            const coilData = await client.readCoils(0, maxAddress + 1);

            const result = {};

            config.tags.forEach(tag => {
                if (tag.type === "bool") {
                    result[tag.name] = coilData.data[tag.address];
                } else {
                    result[tag.name] = hr.data[tag.address];
                }
            });

            console.log("📡 Tag Values:", result);
            console.log("---------------------------");

        } catch (err) {
            console.error("Read error:", err.message);
        }
    }, 2000);
}

start();
