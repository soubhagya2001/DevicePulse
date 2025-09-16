import asyncpg

class Database:
    def __init__(self, host, port, user, password, dbname):
        self.host = host
        self.port = port
        self.user = user
        self.password = password
        self.dbname = dbname
        self.pool = None

    async def connect(self):
        print(f"[DB] Connecting to asyncpg {self.dbname}@{self.host}:{self.port}")
        self.pool = await asyncpg.create_pool(
            host=self.host,
            port=self.port,
            user=self.user,
            password=self.password,
            database=self.dbname
        )
        print("[DB] Connected to PostgreSQL")

    async def getConnection(self):
        if not self.pool:
            raise Exception("Database pool not initialized")
        return self.pool

    async def close(self):
        if self.pool:
            await self.pool.close()
            print("[DB] Connection pool closed")
