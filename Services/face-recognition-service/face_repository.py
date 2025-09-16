class FaceRepository:
    def __init__(self, db):
        self.db = db

    async def getAllEncodings(self):
        print("[Repository] Fetching all face encodings from DB")
        pool = await self.db.getConnection()
        async with pool.acquire() as conn:
            rows = await conn.fetch("SELECT id,name,email,face_encoding FROM users;")
            print(f"[Repository] Found {len(rows)} rows")
            return rows

    async def saveUser(self, name, email, passwordHash, faceEncoding):
        print(f"[Repository] Saving user {email}")
        pool = await self.db.getConnection()
        async with pool.acquire() as conn:
            row = await conn.fetchrow(
                """
                INSERT INTO users (name, email, password_hash, face_encoding)
                VALUES ($1, $2, $3, $4)
                RETURNING id
                """,
                name, email, passwordHash, faceEncoding
            )
            print(f"[Repository] User saved with ID {row['id']}")
            return row['id']
