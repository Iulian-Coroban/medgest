from pydantic import BaseModel
from typing import List, Optional
from datetime import date, time
from models.analize import TipAnalizaEnum
from models.controale import TipControlEnum

# --- SCHEME PENTRU ANALIZE ---
class AnalizaCreate(BaseModel):
    tip_analiza: TipAnalizaEnum
    denumire_gen: str
    analize_necesare: str
    mentiuni: Optional[str] = None
    data_analiza: Optional[date] = None
    ora_analiza: Optional[time] = None

# --- SCHEME PENTRU CONTROALE ---
class ControlCreate(BaseModel):
    tip_control: TipControlEnum
    specialitate: str
    spital_doctor: Optional[str] = None
    documente_necesare: Optional[str] = None
    mentiuni: Optional[str] = None
    data_control: Optional[date] = None
    ora_control: Optional[time] = None

# --- SCHEME PENTRU PRESCRIPȚII ---
class MedicamentCreate(BaseModel):
    nume_medicament: str
    doza: str
    frecventa: str
    data_inceput: date
    data_sfarsit: date

class PrescriptieCreate(BaseModel):
    diagnostic: str  # <-- Adaugă această linie
    medicamente: List[MedicamentCreate]