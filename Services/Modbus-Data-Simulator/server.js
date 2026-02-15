const ModbusRTU = require("modbus-serial");
const fs = require("fs");

const config = JSON.parse(fs.readFileSync("./config.json"));

const holdingRegisters = new Array(100).fill(0);
const coils = new Array(100).fill(false);

const vector = {
    getHoldingRegister: (addr) => holdingRegisters[addr],
    setHoldingRegister: (addr, value) => {
        holdingRegisters[addr] = value;
    },
    getCoil: (addr) => coils[addr],
    setCoil: (addr, value) => {
        coils[addr] = value;
    }
};

new ModbusRTU.ServerTCP(vector, {
    host: "0.0.0.0",
    port: config.port,
    debug: false
});

console.log(`✅ Modbus Simulator running on port ${config.port}`);

// Create simulation per tag
config.tags.forEach(tag => {

    if (tag.simulation === "random" && tag.type === "int") {
        setInterval(() => {
            const value = Math.floor(
                Math.random() * (tag.max - tag.min + 1) + tag.min
            );
            holdingRegisters[tag.address] = value;
            console.log(`${tag.name} → ${value}`);
        }, tag.interval * 1000);
    }

    if (tag.simulation === "increment" && tag.type === "int") {
        let current = tag.start;
        setInterval(() => {
            current += tag.step;
            holdingRegisters[tag.address] = current;
            console.log(`${tag.name} → ${current}`);
        }, tag.interval * 1000);
    }

    if (tag.simulation === "toggle" && tag.type === "bool") {
        let state = false;
        setInterval(() => {
            state = !state;
            coils[tag.address] = state;
            console.log(`${tag.name} → ${state}`);
        }, tag.interval * 1000);
    }
});
