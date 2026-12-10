import os
import logging
from urllib.parse import urlparse
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger(__name__)

# Initialize MongoDB client variable
client = None
db = None


def _requires_tls(mongodb_url: str) -> bool:
    lowered = mongodb_url.lower()
    return (
        lowered.startswith("mongodb+srv://")
        or "tls=true" in lowered
        or "ssl=true" in lowered
    )


def get_database():
    """
    Returns the database instance.
    """
    global client, db
    if db is not None:
        return db

    env = os.environ.get("ENVIRONMENT", "development").strip().lower()
    mongodb_url = os.environ.get("MONGODB_URL") or os.environ.get("MONGODB_URI")
    if not mongodb_url:
        if env == "production":
            raise RuntimeError("MONGODB_URL must be configured when ENVIRONMENT=production.")
        mongodb_url = "mongodb://localhost:27017/jeevan"

    try:
        logger.info("Connecting to MongoDB...")
        if mongodb_url.lower().startswith("mongodb+srv://"):
            try:
                import dns.resolver
                default_resolver = dns.resolver.get_default_resolver()
                for fallback_ns in ["8.8.8.8", "1.1.1.1"]:
                    if fallback_ns not in default_resolver.nameservers:
                        default_resolver.nameservers.append(fallback_ns)
            except Exception as dns_err:
                logger.warning(f"Could not configure fallback DNS resolvers: {dns_err}")

        client_kwargs = {"serverSelectionTimeoutMS": 5000}
        if _requires_tls(mongodb_url):
            import certifi
            client_kwargs["tlsCAFile"] = certifi.where()

        client = AsyncIOMotorClient(mongodb_url, **client_kwargs)

        # Get database from connection string or default to 'jeevan'
        parsed_path = urlparse(mongodb_url).path.lstrip("/")
        db_name = parsed_path.split("/")[0] if parsed_path else "jeevan"
        if not db_name or db_name.endswith(".net"):
            db_name = "jeevan"

        db = client[db_name]
        return db
    except Exception as e:
        logger.error(f"Failed to initialize MongoDB client: {e}")
        raise


async def ping_database() -> tuple[bool, str | None]:
    """
    Verifies active MongoDB connectivity with an awaited ping command.
    """
    try:
        database = get_database()
        await database.command("ping")
        return True, None
    except Exception as e:
        logger.error(f"MongoDB ping failed: {e}")
        return False, str(e)


def close_mongo_connection():
    """
    Closes the MongoDB connection.
    """
    global client, db
    if client:
        logger.info("Closing MongoDB connection.")
        client.close()
        client = None
        db = None
