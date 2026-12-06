from fastapi import HTTPException, status
from sqlmodel import Session, select

from models.utilizatori import ProfilPacient


def verifica_pacient_medic(id_pacient: int, id_medic: int, db: Session) -> ProfilPacient:
    pacient = db.exec(
        select(ProfilPacient).where(
            ProfilPacient.id == id_pacient,
            ProfilPacient.id_medic_asociat == id_medic,
        )
    ).first()
    if not pacient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pacientul nu a fost găsit în lista dumneavoastră.",
        )
    return pacient
