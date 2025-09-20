const express = require("express");
const router = express.Router();
const graphController = require("../controllers/graphController");
// REST endpoint that returns chart configuration
router.get("/", (req, res) => {
  // Example config: Bar chart for 5 tags
  // const config = {
  //   graphType: "bar",
  //   tags: ["Variable1", "Variable2", "Variable3", "Variable4", "Variable5"],
  //   title: "Live Bar Chart (5 Tags)"
  // };

  // res.json(config);

  const configs = [
    {
      graphType: "bar",
      tags: ["Variable1", "Variable2", "Variable3", "Variable4", "Variable5"],
      title: "Live Bar Chart (5 Tags)",
      colors: ["#8884d8", "#82ca9d", "#ffc658", "#ff7f50", "#0088FE"],
      barSize: 40,
      gridDash: "3 3",
      height: 350,
      maxWidth: 600,
    },
    {
      graphType: "line",
      tags: ["Variable1", "Variable3"],
      title: "Monthly Sales vs Profit",
      colors: { Sales: "#ff0000", Profit: "#00ff00" },
      strokeWidth: 3,
      lineType: "monotone",
      showDots: true,
      gridDash: "5 5",
      height: 350,
    },
    {
      graphType: "pie",
      tags: ["Variable5", "Variable7", "Variable3", "Variable9"],
      title: "Fruit Distribution",
      colors: ["#ff7f50", "#87cefa", "#32cd32", "#da70d6"],
      outerRadius: 120,
      innerRadius: 50,
      showLabels: true,
      height: 400,
    },
    {
      graphType: "bar",
      tags: ["Variable11", "Variable5", "Variable3", "Variable10"],
      title: "Quarterly Revenue",
      colors: ["#4caf50", "#2196f3", "#ff9800", "#e91e63"],
      barSize: 25,
      stackId: "stack-1", // stacked bar
      height: 300,
    },
    {
      graphType: "line",
      tags: ["Variable3", "Variable15"],
      title: "Weather Trends",
      colors: { Temperature: "#f44336", Humidity: "#3f51b5" },
      strokeWidth: 2,
      lineType: "linear",
      showDots: false,
      gridDash: "2 2",
      height: 300,
    },
  ];

  // ✅ Pick a random config
  const randomConfig = configs[Math.floor(Math.random() * configs.length)];

  res.json(randomConfig);
});

router.post("/graphs",graphController.createGraph);

router.get("/fetchLiveGraphs/:userId",graphController.fetchGraphConfig);

router.delete("/delete/:id",graphController.deleteGraph);

router.get("/graphs/:userId", graphController.fetchGraphGenerationChats);

module.exports = router;
