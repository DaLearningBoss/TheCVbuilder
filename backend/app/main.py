from fastapi import FastAPI

from app.core.config import settings

app = FastAPI(
    title=settings.PROJECT_NAME,
    docs_url=f"{settings.API_PREFIX}/docs",
    openapi_url=f"{settings.API_PREFIX}/openapi.json",
)


@app.get(f"{settings.API_PREFIX}/health")
async def health_check():
    return {"status": "healthy", "service": "thecvbuilder-api"}
