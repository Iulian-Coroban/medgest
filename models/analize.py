from typing import Optional
from datetime import date, time
from enum import Enum
from sqlmodel import Field, SQLModel

# Tipurile de analize disponibile
class TipAnalizaEnum(str, Enum):
    CU_TRIMITERE = "Cu trimitere"
    DE_RUTINA = "De rutina"

class Analiza(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    # Legaturile catre medicul care a recomandat si pacientul vizat
    id_medic: int = Field(foreign_key="utilizator.id")
    id_pacient: int = Field(foreign_key="utilizator.id")
    
    tip_analiza: TipAnalizaEnum
    denumire_gen: str
    
    # Lista de analize scrise ca text (ex: "glicemie, colesterol, hemoleucograma")
    analize_necesare: str
    
    # Campuri optionale
    mentiuni: Optional[str] = None
    data_analiza: Optional[date] = None
    ora_analiza: Optional[time] = None