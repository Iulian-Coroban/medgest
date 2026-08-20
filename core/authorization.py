from fastapi import HTTPException, status
from sqlmodel import Session, select

from models.utilizatori import ProfilPacient


def verifica_pacient_medic(id_pacient: int, id_medic: int, db: Session) -> ProfilPacient:
    """Verifică dacă profilul de pacient aparține medicului logat.

    `id_pacient` este întotdeauna ID-ul profilului medical (ProfilPacient.id) —
    singurul identificator de pacient folosit în rutele /pacienti și /medical.
    Nu se acceptă aici ID-ul contului de utilizator (Utilizator.id), deoarece
    cele două sunt secvențe independente și pot coincide accidental, ceea ce
    ar putea întoarce fișa unui alt pacient.
    """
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
