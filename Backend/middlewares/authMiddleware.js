
function determineLoginMethod(req, res, next) {
    if (req.file) {
      req.loginMethod = "face";
    } else if (req.body) {
      req.loginMethod = "credentials";
    } else {
      console.log("Neither username nor image found")
      return res.status(400).json({ error: "Provide image or email/password to login." });
    }
  
    next();
  }
  
  module.exports = {
    determineLoginMethod,
  };
  