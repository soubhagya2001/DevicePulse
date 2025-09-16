import face_recognition
import numpy as np

class FaceService:
    def extractEncoding(self, imageBytes: bytes) -> list:
        """
        Extract a 128-d face encoding from an image.
        """
        print("[FaceService] Loading image for encoding")
        faceImage = face_recognition.load_image_file(imageBytes)
        faceLocations = face_recognition.face_locations(faceImage)
        print(f"[FaceService] Detected {len(faceLocations)} faces in image")

        if not faceLocations:
            raise ValueError("No face detected in the image")
        if len(faceLocations) > 1:
            raise ValueError("Multiple faces detected in the image. Please upload a single face image.")

        encodings = face_recognition.face_encodings(faceImage, faceLocations)
        print("[FaceService] Successfully generated face encoding")
        return encodings[0].tolist()

    def compareFaces(self, knownEncodings: list, unknownEncoding: list) -> tuple:
        """
        Compare an unknown encoding with known encodings.
        Returns best match index and distance.
        """
        print(f"[FaceService] Comparing unknown encoding to {len(knownEncodings)} known encodings")
        knownEncodingsNp = np.array(knownEncodings)
        unknownEncodingNp = np.array(unknownEncoding)
        distances = np.linalg.norm(knownEncodingsNp - unknownEncodingNp, axis=1)
        bestMatchIndex = np.argmin(distances)
        bestMatchDistance = distances[bestMatchIndex]
        print(f"[FaceService] Best match index: {bestMatchIndex}, distance: {bestMatchDistance:.4f}")
        return bestMatchIndex, bestMatchDistance
