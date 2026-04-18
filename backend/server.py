"""Minimal FastAPI backend for PCNS. Frontend is pure vanilla JS using browser APIs + localStorage.
Backend exposes health check only; app is client-side.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="PCNS Backend")

app.add_middleware( okay, so I made a website full-stack app, which is basically called "Emergent," but it is a website only, and I got the code of it. The thing is that I am not able to deploy it on Emergent. That's why I am thinking I would copy-paste the code and use it on my own. Here's how it is showing, and I really don't know how to compile different coding languages together. So can you just let me know how to proceed with that? 
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "pcns-backend"}


@app.get("/api/")
async def root():
    return {"message": "PCNS backend — frontend is vanilla JS + localStorage"}
