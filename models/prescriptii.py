from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship
from datetime import datetime, date, timezone

class Prescriptie(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    id_medic: int = Field(foreign_key="utilizator.id")
    id_pacient: int = Field(foreign_key="utilizator.id")

    diagnostic: str

    data_emitere: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    medicamente: List["MedicamentPrescriptie"] = Relationship(
        back_populates="prescriptie",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"}
    )

class MedicamentPrescriptie(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    id_prescriptie: int = Field(foreign_key="prescriptie.id")
    
    nume_medicament: str
    doza: str
    frecventa: str
    
    data_inceput: date
    data_sfarsit: date
    
    prescriptie: Prescriptie = Relationship(back_populates="medicamente")