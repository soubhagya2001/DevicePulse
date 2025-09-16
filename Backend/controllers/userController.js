class UserController {
  constructor(userService) {
    this.userService = userService;
  }

  async register(req, res) {
    try {
      console.log("[UserController] register called");
      const { name, email, password } = req.body;
      const imageFile = req.file;

      if (!imageFile) {
        return res.status(400).json({ error: "Image is required." });
      }

      const passwordHash = password; // ⚠️ hash in production
      const userId = await this.userService.registerUser(name, email, passwordHash, imageFile);
      res.json({ message: "User registered successfully", userId });
    } catch (error) {
      console.error("[UserController] register error:", error.message);
      res.status(500).json({ error: error.message });
    }
  }

  async login(req, res) {
    try {
      console.log("[UserController] login called");
      const method = req.loginMethod;
      console.log(method)
      if (method === "face") {
        const imageFile = req.file;
        const { matchedUser, distance , message} = await this.userService.authenticateUser(imageFile);
        console.log(matchedUser,distance,message);
        res.json({ message, matchedUser, distance });
      } else if (method === "credentials") {
        // console.log(req.body)
        const { username, password } = req.body;
        console.log(username,password)
        const matchedUser = await this.userService.authenticateWithCredentials(username, password);
        res.json({ message: "Login successful via credentials", matchedUser });
      } else {
        return res.status(400).json({ error: "Invalid login method." });
      }
    } catch (error) {
      console.error("[UserController] login error:", error.message);
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = UserController;
