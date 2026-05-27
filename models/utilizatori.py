from enum import Enum
from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship
from datetime import datetime, timezone

# Optiuni fixe pentru Sex
class SexEnum(str, Enum):
    FEMEIE = "Femeie"
    BARBAT = "Barbat"

# Optiuni fixe pentru Bolile Cronice
class BoalaCronicaEnum(str, Enum):
    NICIUNA = "Niciuna"
    CARDIOVASCULARA = "Cardiovasculara"
    DIABET = "Diabet"
    OBEZITATE = "Obezitate"
    RESPIRATORIE = "Boli respiratorii cronice"
    FICAT = "Boli cronice ficat"
    MINTALE = "Tulburari mintale cronice"

# Tabela Centrala: Gestionare Autentificare si Roluri
class Utilizator(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    parola_hash: str
    numar_telefon: Optional[str] = None
    rol: str # "MEDIC" sau "PACIENT"
    
    # Forteaza pacientul sa schimbe parola la prima logare
    parola_temporara: bool = Field(default=True)
    data_inregistrare: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Relatie 1:1 - Un utilizator (pacient) are un singur profil medical
    profil_pacient: Optional["ProfilPacient"] = Relationship(
        back_populates="utilizator",
        sa_relationship_kwargs={"foreign_keys": "[ProfilPacient.id_utilizator]"}
    )
    
    # Relatie 1:N - Un medic are o lista de pacienti asociati
    pacienti_asociati: List["ProfilPacient"] = Relationship(
        back_populates="medic_asociat",
        sa_relationship_kwargs={"foreign_keys": "[ProfilPacient.id_medic_asociat]"}
    )

# Tabela Profil: Date specifice doar pentru Pacienti
class ProfilPacient(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    # unique=True garanteaza relatia 1:1 cu contul de login
    id_utilizator: int = Field(foreign_key="utilizator.id", unique=True)
    
    # FK catre medicul care l-a inregistrat (Relatie 1:N)
    id_medic_asociat: int = Field(foreign_key="utilizator.id")
    
    nume: str
    prenume: str
    varsta: int
    sex: SexEnum
    boala_cronica: BoalaCronicaEnum

    
    # Legaturile inverse in Python
    utilizator: Utilizator = Relationship(
        back_populates="profil_pacient",
        sa_relationship_kwargs={"foreign_keys": "[ProfilPacient.id_utilizator]"}
    )
    medic_asociat: Utilizator = Relationship(
        back_populates="pacienti_asociati",
        sa_relationship_kwargs={"foreign_keys": "[ProfilPacient.id_medic_asociat]"}
    )