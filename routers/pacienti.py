from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from typing import List
from datetime import date

from core.database import engine
from core.security import require_role
from core.authorization import verifica_pacient_medic
from models.utilizatori import Utilizator, ProfilPacient
from schemas.utilizatori import PacientProfilResponse

from models.analize import Analiza
from models.controale import Control
from models.prescriptii import Prescriptie, MedicamentPrescriptie

router = APIRouter(prefix="/pacienti", tags=["Pacienți"])

def get_session():
    with Session(engine) as session:
        yield session

@router.get("/mei", response_model=List[PacientProfilResponse])
def lista_pacientii_mei(
    db: Session = Depends(get_session),
    medic_logat: Utilizator = Depends(require_role("MEDIC"))
):
    pacienti = db.exec(
        select(ProfilPacient).where(ProfilPacient.id_medic_asociat == medic_logat.id)
    ).all()
    
    return pacienti


@router.get("/me/istoric")
def get_istoric_pacient_mobil(db: Session = Depends(get_session), utilizator_logat: Utilizator = Depends(require_role("PACIENT"))):

    controale = db.exec(select(Control).where(Control.id_pacient == utilizator_logat.id)).all()
    analize = db.exec(select(Analiza).where(Analiza.id_pacient == utilizator_logat.id)).all()
    prescriptii = db.exec(select(Prescriptie).where(Prescriptie.id_pacient == utilizator_logat.id)).all()
    
    proceduri = []
    for c in controale:
        proceduri.append(({"id": f"c_{c.id}", "tip_procedura": "Control Medical", "detalii": c.specialitate}, c.data_control))
    for a in analize:
        proceduri.append(({"id": f"a_{a.id}", "tip_procedura": "Analize Medicale", "detalii": a.analize_necesare}, a.data_analiza))

    azi = date.today()
    istoric_trecut = []
    programari_viitoare = []

    for p, data_proc in proceduri:
        p["data_programata"] = str(data_proc) if data_proc else None
        if data_proc is None or data_proc >= azi:
            programari_viitoare.append(p)
        else:
            istoric_trecut.append(p)

    tratament_curent = []
    for presc in prescriptii:
        medicamente = db.exec(select(MedicamentPrescriptie).where(MedicamentPrescriptie.id_prescriptie == presc.id)).all()
        for med in medicamente:
            tratament_curent.append({"id": med.id, "nume_medicament": med.nume_medicament, "doza": med.doza, "frecventa": med.frecventa, "diagnostic": presc.diagnostic})
            
    return {
        "trecut": istoric_trecut,
        "viitor": programari_viitoare,
        "medicamente": tratament_curent
    }


@router.get("/{id_pacient}")
def get_detalii_pacient(id_pacient: int, db: Session = Depends(get_session), medic: Utilizator = Depends(require_role("MEDIC"))):
    pacient = verifica_pacient_medic(id_pacient, medic.id, db)
    
    date_cont = db.exec(select(Utilizator).where(Utilizator.id == pacient.id_utilizator)).first()
    
    return {
        "id": pacient.id,
        "nume": pacient.nume,           
        "prenume": pacient.prenume,     
        "email": date_cont.email,
        "numar_telefon": date_cont.numar_telefon,
        "varsta": pacient.varsta,
        "sex": pacient.sex,
        "boala_cronica": pacient.boala_cronica
    }

@router.get("/{id_pacient}/istoric")
def get_istoric_pacient(id_pacient: int, db: Session = Depends(get_session), medic: Utilizator = Depends(require_role("MEDIC"))):
    pacient = verifica_pacient_medic(id_pacient, medic.id, db)
    
    controale = db.exec(select(Control).where(Control.id_pacient == pacient.id_utilizator)).all()
    analize = db.exec(select(Analiza).where(Analiza.id_pacient == pacient.id_utilizator)).all()
    
    proceduri = []
    for c in controale:
        proceduri.append(({
            "id": f"c_{c.id}",
            "tip_procedura": "Control Medical",
            "specialitate": c.specialitate,
        }, c.data_control))

    for a in analize:
        proceduri.append(({
            "id": f"a_{a.id}",
            "tip_procedura": "Analize Medicale",
            "analize_necesare": a.analize_necesare,
        }, a.data_analiza))

    azi = date.today()
    istoric_trecut = []
    programari_viitoare = []

    for p, data_proc in proceduri:
        p["data_programata"] = str(data_proc) if data_proc else None
        if data_proc is None or data_proc >= azi:
            programari_viitoare.append(p)
        else:
            istoric_trecut.append(p)
            
    tratament_curent = []
    prescriptii = db.exec(select(Prescriptie).where(Prescriptie.id_pacient == pacient.id_utilizator)).all()
    
    for presc in prescriptii:
        medicamente = db.exec(select(MedicamentPrescriptie).where(MedicamentPrescriptie.id_prescriptie == presc.id)).all()
        for med in medicamente:
            tratament_curent.append({
                "id": med.id,
                "nume_medicament": med.nume_medicament,
                "doza": med.doza,
                "frecventa": med.frecventa,
                "diagnostic": presc.diagnostic
            })
            
    return {
        "trecut": istoric_trecut,
        "viitor": programari_viitoare,
        "medicamente": tratament_curent
    }