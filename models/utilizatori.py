from enum import Enum
from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship
from datetime import datetime, timezone

class SexEnum(str, Enum):
    FEMEIE = "Femeie"
    BARBAT = "Barbat"

class BoalaCronicaEnum(str, Enum):
    NICIUNA = "Niciuna"
    CARDIOVASCULARA = "Cardiovasculara"
    DIABET = "Diabet"
    OBEZITATE = "Obezitate"
    RESPIRATORIE = "Boli respiratorii cronice"
    FICAT = "Boli cronice ficat"
    MINTALE = "Tulburari mintale cronice"

class Utilizator(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    parola_hash: str
    numar_telefon: Optional[str] = None
    rol: str
    
    parola_temporara: bool = Field(default=True)
    data_inregistrare: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    profil_pacient: Optional["ProfilPacient"] = Relationship(
        back_populates="utilizator",
        sa_relationship_kwargs={"foreign_keys": "[ProfilPacient.id_utilizator]"}
    )
    
    pacienti_asociati: List["ProfilPacient"] = Relationship(
        back_populates="medic_asociat",
        sa_relationship_kwargs={"foreign_keys": "[ProfilPacient.id_medic_asociat]"}
    )

class ProfilPacient(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    id_utilizator: int = Field(foreign_key="utilizator.id", unique=True)
    
    id_medic_asociat: int = Field(foreign_key="utilizator.id")
    
    nume: str
    prenume: str
    varsta: int
    sex: SexEnum
    boala_cronica: BoalaCronicaEnum

    
    utilizator: Utilizator = Relationship(
        back_populates="profil_pacient",
        sa_relationship_kwargs={"foreign_keys": "[ProfilPacient.id_utilizator]"}
    )
    medic_asociat: Utilizator = Relationship(
        back_populates="pacienti_asociati",
        sa_relationship_kwargs={"foreign_keys": "[ProfilPacient.id_medic_asociat]"}
    )