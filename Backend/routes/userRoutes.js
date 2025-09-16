const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const { determineLoginMethod } = require("../middlewares/authMiddleware");

const uploadDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const username = req.body.name || "unknown";
    const timestamp = new Date().toISOString().replace(/[-:.]/g, "");
    const ext = path.extname(file.originalname);
    const safeUsername = username.replace(/\s+/g, "_");
    cb(null, `${safeUsername}_${timestamp}${ext}`);
  },
});
const upload = multer({ storage });
const router = express.Router();

module.exports = (userController) => {
  router.post("/register", upload.single("image"), (req, res) =>
    userController.register(req, res)
  );

  router.post("/login", upload.single("image"), determineLoginMethod, (req, res) =>
    userController.login(req, res)
  );

  return router;
};
