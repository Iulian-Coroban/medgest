from fastapi import FastAPI
from contextlib import asynccontextmanager
from core.database import creeaza_tabelele
import models
from routers import auth
from routers import utilizatori
from routers import pacienti
from core.reminders import ruleaza_motor_remindere
from routers import medical
import asyncio
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Se inițializează baza de date...")
    creeaza_tabelele()
    print("Tabelele au fost verificate/create cu succes!")
    
    print("Se pornește motorul de remindere...")
    task_remindere = asyncio.create_task(ruleaza_motor_remindere())
    
    yield
    
    print("Se oprește serverul...")
    
    task_remindere.cancel()

app = FastAPI(
    title="Sistem Management Medical",
    version="1.0.0",
    lifespan=lifespan
)


origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "https://medgest-medic.vercel.app",
    "*"
]



app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)

app.include_router(utilizatori.router)

app.include_router(pacienti.router)

app.include_router(medical.router)

@app.get("/")
def home():
    return {"status": "Aplicația funcționează", "proiect": "MedGest"}