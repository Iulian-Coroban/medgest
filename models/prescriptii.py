from typing import Optional, List
from sqlmodel import Field, SQLModel, Relationship
from datetime import datetime, date, timezone

# Tabela Antet: Prescriptia in sine
class Prescriptie(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    # Cine a dat reteta si pentru cine
    id_medic: int = Field(foreign_key="utilizator.id")
    id_pacient: int = Field(foreign_key="utilizator.id")

    # Diagnosticul pus de medic, asociat acestei retete
    diagnostic: str

    # Data la care medicul a creat aceasta prescriptie in sistem
    data_emitere: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    
    # Relatia in Python catre lista de pastile (1 la N)
    # Cand stergi o prescriptie, vrei sa se stearga automat si pastilele din ea (Cascade Delete)
    medicamente: List["MedicamentPrescriptie"] = Relationship(
        back_populates="prescriptie",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"}
    )

# Tabela de Linii: Fiecare pastila in parte
class MedicamentPrescriptie(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    
    # Legatura catre "cosul" de care apartine
    id_prescriptie: int = Field(foreign_key="prescriptie.id")
    
    # Detaliile introduse de medic pentru pastila curenta
    nume_medicament: str
    doza: str
    frecventa: str # ex: "La 12 ore"
    
    data_inceput: date
    data_sfarsit: date
    
    # Relatia inversa catre prescriptia-mama
    prescriptie: Prescriptie = Relationship(back_populates="medicamente")