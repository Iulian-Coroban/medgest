from pydantic import EmailStr, Field
from sqlmodel import SQLModel
from datetime import datetime
from models.utilizatori import SexEnum, BoalaCronicaEnum
from pydantic import BaseModel


class MedicRegister(SQLModel):
    email: EmailStr
    parola: str = Field(min_length=6, description="Parola în clar trimisă din frontend")
    numar_telefon: str = Field(min_length=10, max_length=15)


class PacientRegister(SQLModel):
    email: EmailStr
    numar_telefon: str | None = Field(default=None, min_length=10, max_length=15)
    
    nume: str = Field(min_length=2)
    prenume: str = Field(min_length=2)
    varsta: int = Field(ge=0, le=120, description="Vârsta trebuie să fie între 0 și 120 de ani")
    sex: SexEnum
    boala_cronica: BoalaCronicaEnum



class UtilizatorResponse(SQLModel):
    id: int
    email: EmailStr
    numar_telefon: str | None = None
    rol: str
    data_inregistrare: datetime



class Token(SQLModel):
    access_token: str
    token_type: str

class PacientProfilResponse(SQLModel):
    id: int
    nume: str
    prenume: str
    varsta: int
    sex: SexEnum
    boala_cronica: BoalaCronicaEnum


class SchimbareParolaRequest(BaseModel):
    parola_veche: str
    parola_noua: str