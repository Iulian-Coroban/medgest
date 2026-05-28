from fastapi import FastAPI
from contextlib import asynccontextmanager
from core.database import creeaza_tabelele
import models  # CRITIC: Importăm folderul de modele pentru a înregistra tabelele în metadata
from routers import auth
from routers import utilizatori
from routers import pacienti
from core.reminders import ruleaza_motor_remindere
from routers import medical
import asyncio
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Tot ce scriem ÎNAINTE de 'yield' rulează FIX când pornește serverul
    print("Se inițializează baza de date...")
    creeaza_tabelele()
    print("Tabelele au fost verificate/create cu succes!")
    
    # 1. PORNIM MOTORUL DE REMINDERE AICI
    print("Se pornește motorul de remindere...")
    task_remindere = asyncio.create_task(ruleaza_motor_remindere())
    
    yield
    
    # Tot ce scriem DUPĂ 'yield' rulează când se oprește serverul
    print("Se oprește serverul...")
    
    # 2. OPRIM MOTORUL CURAT LA ÎNCHIDERE
    task_remindere.cancel()

# Pasăm lifespan-ul către aplicația FastAPI
app = FastAPI(
    title="Sistem Management Medical",
    version="1.0.0",
    lifespan=lifespan
)


origins = [
    "http://localhost:5173", # Pentru când testezi pe laptop
    "http://localhost:3000",
    "https://medgest-medic.vercel.app", # Noul tău site de pe Vercel
    "*" # (Opțional) Permite orice conexiune - util pentru aplicația de mobil
]



app.add_middleware(
    CORSMiddleware,
    allow_origins=origins, # Permitem doar site-ului nostru de React
    allow_credentials=True,
    allow_methods=["*"], # Permitem toate metodele (GET, POST, PUT etc.)
    allow_headers=["*"],
)

app.include_router(auth.router)

app.include_router(utilizatori.router)

app.include_router(pacienti.router)

app.include_router(medical.router)

@app.get("/")
def home():
    return {"status": "Aplicația funcționează", "proiect": "MedGest"}