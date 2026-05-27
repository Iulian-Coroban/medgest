from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from typing import List
from datetime import date

from core.database import engine
from core.security import get_utilizator_curent
from models.utilizatori import Utilizator, ProfilPacient
from schemas.utilizatori import PacientProfilResponse

# Importăm modelele medicale pentru a putea extrage istoricul
from models.analize import Analiza
from models.controale import Control
from models.prescriptii import Prescriptie, MedicamentPrescriptie

router = APIRouter(prefix="/pacienti", tags=["Pacienți"])

def get_session():
    with Session(engine) as session:
        yield session

def verifica_pacient_medic(id_pacient: int, id_medic: int, db: Session):
    """Funcție helper pentru a verifica dacă pacientul aparține medicului logat."""
    pacient = db.exec(select(ProfilPacient).where(
        (ProfilPacient.id == id_pacient) | (ProfilPacient.id_utilizator == id_pacient), 
        ProfilPacient.id_medic_asociat == id_medic
    )).first()
    if not pacient:
        raise HTTPException(status_code=404, detail="Pacientul nu a fost găsit în lista dumneavoastră.")
    return pacient

@router.get("/mei", response_model=List[PacientProfilResponse])
def lista_pacientii_mei(
    db: Session = Depends(get_session),
    medic_logat: Utilizator = Depends(get_utilizator_curent)
):
    """Returnează doar pacienții asociați medicului care face cererea."""
    pacienti = db.exec(
        select(ProfilPacient).where(ProfilPacient.id_medic_asociat == medic_logat.id)
    ).all()
    
    return pacienti

# --- RUTELE FIXE TREBUIE SĂ STEA SUS ---

@router.get("/me/istoric")
def get_istoric_pacient_mobil(db: Session = Depends(get_session), utilizator_logat: Utilizator = Depends(get_utilizator_curent)):
    """Ruta specială pentru aplicația de mobil a pacientului - cu FIX pentru ID-uri duble."""
    
    # 1. Găsim și ID-ul de profil medical asociat acestui cont de login
    profil = db.exec(select(ProfilPacient).where(ProfilPacient.id_utilizator == utilizator_logat.id)).first()
    id_profil = profil.id if profil else -1

    # 2. Căutăm procedurile FIE pe id-ul contului, FIE pe id-ul profilului
    controale = db.exec(select(Control).where((Control.id_pacient == utilizator_logat.id) | (Control.id_pacient == id_profil))).all()
    analize = db.exec(select(Analiza).where((Analiza.id_pacient == utilizator_logat.id) | (Analiza.id_pacient == id_profil))).all()
    prescriptii = db.exec(select(Prescriptie).where((Prescriptie.id_pacient == utilizator_logat.id) | (Prescriptie.id_pacient == id_profil))).all()
    
    proceduri = []
    for c in controale:
        proceduri.append({"id": f"c_{c.id}", "tip_procedura": "Control Medical", "detalii": c.specialitate, "data_programata": str(c.data_control)})
    for a in analize:
        proceduri.append({"id": f"a_{a.id}", "tip_procedura": "Analize Medicale", "detalii": a.analize_necesare, "data_programata": str(a.data_analiza)})

    azi = date.today()
    istoric_trecut = []
    programari_viitoare = []
    
    for p in proceduri:
        data_proc = date.fromisoformat(p["data_programata"])
        if data_proc >= azi:
            programari_viitoare.append(p)
        else:
            istoric_trecut.append(p)
            
    tratament_curent = []
    for presc in prescriptii:
        medicamente = db.exec(select(MedicamentPrescriptie).where(MedicamentPrescriptie.id_prescriptie == presc.id)).all()
        for med in medicamente:
            tratament_curent.append({"id": med.id, "nume_medicament": med.nume_medicament, "doza": med.doza, "frecventa": med.frecventa})
            
    return {
        "trecut": istoric_trecut,
        "viitor": programari_viitoare,
        "medicamente": tratament_curent
    }

# --- RUTELE DINAMICE (CU PARAMETRI) TREBUIE SĂ STEA JOS ---

@router.get("/{id_pacient}")
def get_detalii_pacient(id_pacient: int, db: Session = Depends(get_session), medic: Utilizator = Depends(get_utilizator_curent)):
    """Returnează detaliile principale (antetul) pentru fișa pacientului."""
    pacient = verifica_pacient_medic(id_pacient, medic.id, db)
    
    # Căutăm datele de bază ale contului din tabelul Utilizator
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
def get_istoric_pacient(id_pacient: int, db: Session = Depends(get_session), medic: Utilizator = Depends(get_utilizator_curent)):
    """Returnează procedurile împărțite în trecut, viitor și medicamente curente pentru panoul web."""
    pacient = verifica_pacient_medic(id_pacient, medic.id, db)
    
    controale = db.exec(select(Control).where(Control.id_pacient == pacient.id_utilizator)).all()
    analize = db.exec(select(Analiza).where(Analiza.id_pacient == pacient.id_utilizator)).all()
    
    proceduri = []
    for c in controale:
        proceduri.append({
            "id": f"c_{c.id}",
            "tip_procedura": "Control Medical",
            "specialitate": c.specialitate,
            "data_programata": str(c.data_control)
        })
        
    for a in analize:
        proceduri.append({
            "id": f"a_{a.id}",
            "tip_procedura": "Analize Medicale",
            "analize_necesare": a.analize_necesare,
            "data_programata": str(a.data_analiza)
        })

    azi = date.today()
    istoric_trecut = []
    programari_viitoare = []
    
    for p in proceduri:
        data_proc = date.fromisoformat(p["data_programata"])
        if data_proc >= azi:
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
                "frecventa": med.frecventa
            })
            
    return {
        "trecut": istoric_trecut,
        "viitor": programari_viitoare,
        "medicamente": tratament_curent
    }