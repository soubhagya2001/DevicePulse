const { loadTagsFromExcel } = require("./utils/excelReader");
const { publishTagValues } = require("./services/tagPublisher");

async function start() {
  // Load all tags from Excel
  const tags = loadTagsFromExcel("./TagsInformation.xlsx");

  console.log(`✅ Loaded Tags: ${tags.length}`);

  // Immediately publish all tags once at startup
  await publishTagValues(tags);

  // Schedule each tag individually based on its interval (in seconds)
  for (const tag of tags) {
    setInterval(() => {
      publishTagValues([tag]);
    }, tag.interval * 1000); // seconds → ms
  }
}

start();
