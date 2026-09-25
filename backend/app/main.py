from fastapi import FastAPI

app = FastAPI(
    title="University Digital Library API",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "status": "online",
        "message": "Welcome to University Digital Library API!"
    }

@app.get("/health")
def health_check():
    return {"status": "ok"}