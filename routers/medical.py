from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from core.database import engine
from core.security import get_utilizator_curent
from models.utilizatori import Utilizator, ProfilPacient
from models.analize import Analiza
from models.controale import Control
from models.prescriptii import Prescriptie, MedicamentPrescriptie
from schemas.medical import AnalizaCreate, ControlCreate, PrescriptieCreate
from models.utilizatori import BoalaCronicaEnum
from models.controale import TipControlEnum
from models.analize import TipAnalizaEnum

router = APIRouter(prefix="/medical", tags=["Proceduri Medicale"])

def get_session():
    with Session(engine) as session:
        yield session

def verifica_pacient_medic(id_pacient: int, id_medic: int, db: Session):
    """Funcție helper inteligentă care acceptă atât ID-ul de profil, cât și ID-ul de utilizator."""
    pacient = db.exec(select(ProfilPacient).where(
        (ProfilPacient.id == id_pacient) | (ProfilPacient.id_utilizator == id_pacient), 
        ProfilPacient.id_medic_asociat == id_medic
    )).first()
    if not pacient:
        raise HTTPException(status_code=404, detail="Pacientul nu a fost găsit în lista dumneavoastră.")
    return pacient

@router.post("/pacienti/{id_pacient}/analize")
def adauga_analiza(id_pacient: int, date_intrare: AnalizaCreate, db: Session = Depends(get_session), medic: Utilizator = Depends(get_utilizator_curent)):
    # 1. Verificăm și obținem obiectul complet al pacientului
    pacient = verifica_pacient_medic(id_pacient, medic.id, db)
    # 2. Salvăm folosind FK-ul corect către cont (id_utilizator)
    analiza_noua = Analiza(id_medic=medic.id, id_pacient=pacient.id_utilizator, **date_intrare.model_dump())
    db.add(analiza_noua)
    db.commit()
    return {"mesaj": "Analiza a fost programată cu succes!"}

@router.post("/pacienti/{id_pacient}/controale")
def adauga_control(id_pacient: int, date_intrare: ControlCreate, db: Session = Depends(get_session), medic: Utilizator = Depends(get_utilizator_curent)):
    pacient = verifica_pacient_medic(id_pacient, medic.id, db)
    control_nou = Control(id_medic=medic.id, id_pacient=pacient.id_utilizator, **date_intrare.model_dump())
    db.add(control_nou)
    db.commit()
    return {"mesaj": "Controlul a fost programat cu succes!"}

@router.post("/pacienti/{id_pacient}/prescriptii")
def adauga_prescriptie(id_pacient: int, date_intrare: PrescriptieCreate, db: Session = Depends(get_session), medic: Utilizator = Depends(get_utilizator_curent)):
    pacient = verifica_pacient_medic(id_pacient, medic.id, db)
    
    # 1. Creăm antetul rețetei asociat contului de utilizator al pacientului
    prescriptie_noua = Prescriptie(id_medic=medic.id, id_pacient=pacient.id_utilizator)
    db.add(prescriptie_noua)
    db.commit()
    db.refresh(prescriptie_noua)
    
    # 2. Adăugăm toate pastilele (liniile) asociate acestei rețete
    for med in date_intrare.medicamente:
        medicament_nou = MedicamentPrescriptie(id_prescriptie=prescriptie_noua.id, **med.model_dump())
        db.add(medicament_nou)
    
    db.commit()
    return {"mesaj": f"Prescripția cu {len(date_intrare.medicamente)} medicamente a fost salvată!"}

@router.post("/controale/rutina-categorie")
def adauga_controale_rutina_bulk(
    boala_vizata: BoalaCronicaEnum,
    date_intrare: ControlCreate,
    db: Session = Depends(get_session),
    medic: Utilizator = Depends(get_utilizator_curent)
):
    if date_intrare.tip_control != TipControlEnum.DE_RUTINA:
        raise HTTPException(
            status_code=400, 
            detail="Acest endpoint este rezervat exclusiv controalelor de rutină."
        )

    pacienti_vizati = db.exec(
        select(ProfilPacient).where(
            ProfilPacient.id_medic_asociat == medic.id,
            ProfilPacient.boala_cronica == boala_vizata
        )
    ).all()

    if not pacienti_vizati:
        return {"mesaj": f"Nu a fost găsit niciun pacient diagnosticat cu: {boala_vizata.value}."}

    for pacient in pacienti_vizati:
        control_nou = Control(
            id_medic=medic.id,
            id_pacient=pacient.id_utilizator, 
            **date_intrare.model_dump()
        )
        db.add(control_nou)

    db.commit()
    return {
        "mesaj": f"S-au programat {len(pacienti_vizati)} controale de rutină pentru pacienții cu {boala_vizata.value}."
    }

@router.post("/analize/rutina-categorie")
def adauga_analize_rutina_bulk(
    boala_vizata: BoalaCronicaEnum,
    date_intrare: AnalizaCreate,
    db: Session = Depends(get_session),
    medic: Utilizator = Depends(get_utilizator_curent)
):
    if date_intrare.tip_analiza != TipAnalizaEnum.DE_RUTINA:
        raise HTTPException(
            status_code=400, 
            detail="Acest endpoint este rezervat exclusiv analizelor de rutină."
        )

    pacienti_vizati = db.exec(
        select(ProfilPacient).where(
            ProfilPacient.id_medic_asociat == medic.id,
            ProfilPacient.boala_cronica == boala_vizata
        )
    ).all()

    if not pacienti_vizati:
        return {"mesaj": f"Nu a fost găsit niciun pacient diagnosticat cu: {boala_vizata.value}."}

    for pacient in pacienti_vizati:
        analiza_noua = Analiza(
            id_medic=medic.id,
            id_pacient=pacient.id_utilizator, 
            **date_intrare.model_dump()
        )
        db.add(analiza_noua)

    db.commit()
    return {
        "mesaj": f"S-au programat analize de rutină pentru {len(pacienti_vizati)} pacienți cu {boala_vizata.value}."
    }