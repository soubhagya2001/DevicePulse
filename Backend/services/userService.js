const axios = require("axios");
const fs = require("fs");
const FormData = require("form-data");

class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository;
    this.pythonServiceUrl = process.env.PYTHON_SERVICE_URL;
  }

  async registerUser(name, email, passwordHash, imageFile) {
    console.log("[UserService] Registering user and extracting face encoding");
    const encoding = await this.extractFaceEncoding(imageFile);

    const userId = await this.userRepository.saveUser(
      name,
      email,
      passwordHash,
      JSON.stringify(encoding)
    );
    console.log(`[UserService] User registered with ID ${userId}`);
    return userId;
  }

  async authenticateUser(imageFile) {
    console.log("[UserService] Authenticating via face");
    const unknownEncoding = await this.extractFaceEncoding(imageFile);
    const knownUsers = await this.userRepository.getAllFaceEncodings();
    console.log(`known users : ${knownUsers}`)

    const knownEncodings = knownUsers.map((row) => row.face_encoding);
    const userIds = knownUsers.map((row) => row.id);

    if (knownEncodings.length === 0) {
      throw new Error("No enrolled faces found.");
    }

    const compareResponse = await axios.post(
      `${this.pythonServiceUrl}/compare-faces`,
      {
        knownEncodings: knownEncodings,
        unknownEncoding: unknownEncoding,
      }
    );

    console.log(`compare respomse : ${compareResponse}`)

    const matchedUser = compareResponse.data.matchedUser;
    const distance = compareResponse.data.distance;
    const message = compareResponse.data.message;

    console.log(`[UserService] Match found: ${matchedUser}, distance: ${distance}`);
    return {  matchedUser, distance ,message};
  }

  async authenticateWithCredentials(email, password) {
    console.log("[UserService] Authenticating via credentials");
    const user = await this.userRepository.getUserByEmail(email);
    if (!user) {
      throw new Error("Invalid credentials");
    }

    if (user.password_hash !== password) {
      throw new Error("Incorrect password");
    }

    return user;
  }

  async extractFaceEncoding(imageFile) {
    console.log("[UserService] Sending image to Python for encoding");
    const formData = new FormData();
    formData.append("image", fs.createReadStream(imageFile.path));

    // console.log(`formdata : ${formData}`)
    console.log(`${this.pythonServiceUrl}/extract-encoding`)
    const response = await axios.post(
      `${this.pythonServiceUrl}/extract-encoding`,
      formData,
      { headers: formData.getHeaders() }
    );

    console.log(`Response : ${response}`)
    return response.data.encoding;
  }
}

module.exports = UserService;
