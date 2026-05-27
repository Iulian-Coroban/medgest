from pydantic import EmailStr, Field
from sqlmodel import SQLModel
from datetime import datetime
# Importăm enum-urile din modele pentru a le folosi la validarea datelor de intrare
from models.utilizatori import SexEnum, BoalaCronicaEnum
from pydantic import BaseModel

# ==========================================
# 1. SCHEME PENTRU INTRARE (Request Inputs)
# ==========================================

class MedicRegister(SQLModel):
    """Schema pentru datele pe care le trimite medicul când își creează contul."""
    email: EmailStr
    parola: str = Field(min_length=6, description="Parola în clar trimisă din frontend")
    numar_telefon: str = Field(min_length=10, max_length=15)


class PacientRegister(SQLModel):
    """Schema pentru datele primite de la medic atunci când înregistrează un pacient nou.
    Include atât datele de cont (email, telefon), cât și datele de profil medical.
    """
    email: EmailStr
    numar_telefon: str | None = Field(default=None, min_length=10, max_length=15)
    
    nume: str = Field(min_length=2)
    prenume: str = Field(min_length=2)
    varsta: int = Field(ge=0, le=120, description="Vârsta trebuie să fie între 0 și 120 de ani")
    sex: SexEnum
    boala_cronica: BoalaCronicaEnum


# ==========================================
# 2. SCHEME PENTRU IEȘIRE (Response Outputs)
# ==========================================

class UtilizatorResponse(SQLModel):
    """Schema de bază pentru răspunsul de confirmare a creării unui cont."""
    id: int
    email: EmailStr
    numar_telefon: str | None = None
    rol: str
    data_inregistrare: datetime



class Token(SQLModel):
    """Schema pentru răspunsul endpoint-ului de login."""
    access_token: str
    token_type: str

class PacientProfilResponse(SQLModel):
    """Schema pentru afișarea detaliilor medicale ale unui pacient."""
    id: int
    nume: str
    prenume: str
    varsta: int
    sex: SexEnum
    boala_cronica: BoalaCronicaEnum


class SchimbareParolaRequest(BaseModel):
    parola_veche: str
    parola_noua: str