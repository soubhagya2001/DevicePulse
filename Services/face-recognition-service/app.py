from quart import Quart, request, jsonify
from db import Database
from face_service import FaceService
from face_repository import FaceRepository
from dotenv import load_dotenv
import os

load_dotenv()
# config
DB_HOST = os.getenv("DB_HOST")
DB_PORT = int(os.getenv("DB_PORT"))
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")
DB_NAME = os.getenv("DB_NAME")

# initialize
app = Quart(__name__)
db = Database(DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME)
faceService = FaceService()
faceRepo = FaceRepository(db)

@app.before_serving
async def startup():
    await db.connect()

@app.after_serving
async def shutdown():
    await db.close()

@app.route("/extract-encoding", methods=["POST"])
async def extractEncodingRoute():
    try:
        print("[Route] /extract-encoding called")
        imageFile = (await request.files)['image']
        encoding = faceService.extractEncoding(imageFile)
        return jsonify({"encoding": encoding})
    except Exception as e:
        print(f"[Route] /extract-encoding error: {str(e)}")
        return jsonify({"error": str(e)}), 400


@app.route("/compare-faces", methods=["POST"])
async def compareFacesRoute():
    try:
        print("[Route] /compare-faces called")
        data = await request.get_json()
        knownEncodings = data["knownEncodings"]
        unknownEncoding = data["unknownEncoding"]

        if not knownEncodings:
            return jsonify({"error": "No faces enrolled"}), 400

        # get all user details from DB
        rows = await faceRepo.getAllEncodings()  # should have id, name, email, face_encoding
        userIds = [row['id'] for row in rows]
        userNames = [row['name'] for row in rows]
        userEmails = [row['email'] for row in rows]

        print(f"[Route] userIds: {userIds}")

        bestMatchIndex, distance = faceService.compareFaces(knownEncodings, unknownEncoding)

        if distance < 0.35:
            matchedUserId = userIds[bestMatchIndex]
            matchedUserName = userNames[bestMatchIndex]
            matchedUserEmail = userEmails[bestMatchIndex]

            return jsonify({
                "matchedUser": {
                    "id": matchedUserId,
                    "name": matchedUserName,
                    "email": matchedUserEmail
                },
                "distance": distance,
                "message": "User detected"
            })
        else:
            return jsonify({
                "matchedUser": None,
                "message": "Unknown face detected",
                "distance": distance
            })

    except Exception as e:
        print(f"[Route] /compare-faces error: {str(e)}")
        return jsonify({"error": str(e)}), 400


if __name__ == "__main__":
    app.run(port=5000)
