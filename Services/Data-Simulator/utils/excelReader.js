const xlsx = require("xlsx");

function loadTagsFromExcel(filePath) {
  const workbook = xlsx.readFile(filePath);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const data = xlsx.utils.sheet_to_json(sheet);

  // Normalize tags
  return data.map((row) => ({
    plant: row.Plant,
    line: row.Line,
    sensor: row.Sensor,
    dataType: row.DataType,
    min: row["Min"],
    max: row["Max"],
    options: row.Options ? row.Options.split(",").map((v) => v.trim()) : null,
    interval: row["Interval (sec)"] || 5,
    tagName: `${row.Plant}/${row.Line}/${row.Sensor}`, // unique tag key
  }));
}

module.exports = { loadTagsFromExcel };
