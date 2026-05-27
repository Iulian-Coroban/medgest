from typing import Optional
from datetime import date, time
from enum import Enum
from sqlmodel import Field, SQLModel

# Tipurile de control disponibile
class TipControlEnum(str, Enum):
    CU_TRIMITERE = "Cu trimitere"
    DE_RUTINA = "De rutina"

class Control(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    # Legaturile catre medicul care a emis chemarea si pacientul care o primeste
    id_medic: int = Field(foreign_key="utilizator.id")
    id_pacient: int = Field(foreign_key="utilizator.id")
    
    tip_control: TipControlEnum
    specialitate: str
    
    # Campuri optionale - de obicei completate la 'Cu trimitere'
    spital_doctor: Optional[str] = None
    documente_necesare: Optional[str] = None
    mentiuni: Optional[str] = None
    
    # Data si ora - lasate optionale pentru a permite chemari flexibile/bulk la controale de rutina
    data_control: Optional[date] = None
    ora_control: Optional[time] = None