const express = require("express");
const router = express.Router();

// REST endpoint that returns chart configuration
router.get("/", (req, res) => {
  // Example config: Bar chart for 5 tags
  const config = {
    graphType: "bar",
    tags: ["Variable1", "Variable2", "Variable3", "Variable4", "Variable5"],
    title: "Live Bar Chart (5 Tags)"
  };

  res.json(config);
});

module.exports = router;
