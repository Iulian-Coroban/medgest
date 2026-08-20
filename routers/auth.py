import secrets # Librărie nativă Python pentru generat parole temporare sigure
from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from passlib.context import CryptContext

from core.database import engine 
from models.utilizatori import Utilizator, ProfilPacient # Am importat și ProfilPacient
from schemas.utilizatori import MedicRegister, PacientRegister, UtilizatorResponse

import jwt
from datetime import datetime, timedelta, timezone
from fastapi.security import OAuth2PasswordRequestForm
from core.config import settings
from schemas.utilizatori import Token

# Adaugă BackgroundTasks la importul din fastapi:
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks 

# Importă funcția de email pe care proaspăt am scris-o:
from core.email import trimite_email_background

from schemas.utilizatori import SchimbareParolaRequest
from core.security import get_utilizator_curent


pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

router = APIRouter(prefix="/auth", tags=["Autentificare"])

def get_session():
    with Session(engine) as session:
        yield session

# =================================================================
# 1. ENDPOINT ÎNREGISTRARE MEDIC (Existent)
# =================================================================
@router.post("/inregistrare/medic", response_model=UtilizatorResponse, status_code=status.HTTP_201_CREATED)
def inregistrare_medic(date_intrare: MedicRegister, db: Session = Depends(get_session)):
    utilizator_existent = db.exec(select(Utilizator).where(Utilizator.email == date_intrare.email)).first()
    if utilizator_existent:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Acest email este deja înregistrat în sistem."
        )
    
    parola_criptata = pwd_context.hash(date_intrare.parola)
    
    medic_nou = Utilizator(
        email=date_intrare.email,
        parola_hash=parola_criptata,
        numar_telefon=date_intrare.numar_telefon,
        rol="MEDIC",
        parola_temporara=False
    )
    
    db.add(medic_nou)
    db.commit()
    db.refresh(medic_nou)
    return medic_nou


# =================================================================
# 2. ENDPOINT ÎNREGISTRARE PACIENT (Nou)
# =================================================================
# =================================================================
# 2. ENDPOINT ÎNREGISTRARE PACIENT (Cu Email de Fundal)
# =================================================================
@router.post("/inregistrare/pacient", response_model=UtilizatorResponse, status_code=status.HTTP_201_CREATED)
def inregistrare_pacient(
    date_intrare: PacientRegister,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_session),
    medic_curent: Utilizator = Depends(get_utilizator_curent)
):
    # Pasul 1: Ne asigurăm că doar un cont de tip MEDIC poate înregistra pacienți
    if medic_curent.rol != "MEDIC":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Doar conturile de tip MEDIC pot înregistra pacienți."
        )

    # Pasul 2: Verificăm dacă email-ul pacientului este deja folosit
    utilizator_existent = db.exec(select(Utilizator).where(Utilizator.email == date_intrare.email)).first()
    if utilizator_existent:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Acest email este deja alocat unui cont existent."
        )

    # Pasul 3: Generăm parola temporară alfanumerică
    import secrets # Ne asigurăm că e importat
    parola_clara_temporara = secrets.token_urlsafe(6)
    parola_criptata = pwd_context.hash(parola_clara_temporara)

    # Pasul 4: Creăm contul de login
    cont_pacient = Utilizator(
        email=date_intrare.email,
        parola_hash=parola_criptata,
        numar_telefon=date_intrare.numar_telefon,
        rol="PACIENT",
        parola_temporara=True
    )
    db.add(cont_pacient)
    db.commit()
    db.refresh(cont_pacient)

    # Pasul 5: Creăm profilul medical
    profil_pacient = ProfilPacient(
        id_utilizator=cont_pacient.id,
        id_medic_asociat=medic_curent.id,
        nume=date_intrare.nume,
        prenume=date_intrare.prenume,
        varsta=date_intrare.varsta,
        sex=date_intrare.sex,
        boala_cronica=date_intrare.boala_cronica
    )
    db.add(profil_pacient)
    db.commit()
    
    # Pasul 6: Șablonul de email HTML
    continut_html = f"""
    <html>
        <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
                <h2 style="color: #2c3e50;">Sistem Management Medical - Cont Nou</h2>
                <p>Bună ziua, <strong>{date_intrare.prenume} {date_intrare.nume}</strong>,</p>
                <p>Medicul dumneavoastră v-a înregistrat cu succes în platforma noastră medicală.</p>
                
                <div style="background-color: #f8f9fa; padding: 15px; border-left: 4px solid #3498db; margin: 20px 0;">
                    <p style="margin: 0 0 10px 0;"><strong>Datele dumneavoastră de conectare temporare:</strong></p>
                    <p style="margin: 5px 0;"><strong>Email:</strong> {date_intrare.email}</p>
                    <p style="margin: 5px 0;"><strong>Parolă Temporară:</strong> <span style="font-family: monospace; background: #eef2f7; padding: 2px 6px; border-radius: 4px;">{parola_clara_temporara}</span></p>
                </div>
                
                <p style="color: #e74c3c;"><strong>Notă importantă:</strong> Din motive de securitate, veți fi obligat să schimbați această parolă generată automat la prima dumneavoastră autentificare în sistem.</p>
                <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
                <p style="font-size: 0.8em; color: #7f8c8d;">Acest email a fost generat automat. Vă rugăm să nu răspundeți la acest mesaj.</p>
            </div>
        </body>
    </html>
    """

    # Pasul 7: Adăugăm task-ul în fundal
    background_tasks.add_task(
        trimite_email_background,
        email_destinatari=date_intrare.email,
        subiect="Contul dumneavoastră medical a fost configurat",
        continut_html=continut_html
    )

    return cont_pacient

# =================================================================
# 3. ENDPOINT LOGIN (Generare Token JWT)
# =================================================================
@router.post("/login", response_model=Token)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(), 
    db: Session = Depends(get_session)
):
    # Pasul A: Căutăm utilizatorul în baza de date după email (username)
    # FastAPI folosește standardul OAuth2, care numește câmpul "username", dar noi știm că acolo e email-ul
    utilizator = db.exec(select(Utilizator).where(Utilizator.email == form_data.username)).first()
    
    # Pasul B: Verificăm dacă există și dacă parola corespunde
    # Verificăm parola în clar trimisă de utilizator cu hash-ul salvat în baza de date
    if not utilizator or not pwd_context.verify(form_data.password, utilizator.parola_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email sau parolă incorecte",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    # Pasul C: Construim conținutul Token-ului (payload)
    expira_la = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    date_token = {
        "sub": utilizator.email, # sub = subject (standard JWT)
        "id_utilizator": utilizator.id, # Salvăm ID-ul pentru a nu mai face interogări inutile mai târziu
        "rol": utilizator.rol, # Salvăm rolul pentru a bloca accesul pacienților la funcțiile de medic
        "exp": expira_la # exp = expiration time
    }
    
    # Pasul D: Semnăm și generăm Token-ul efectiv folosind secretul din .env
    token_semnat = jwt.encode(date_token, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    
    # Returnăm token-ul către frontend/Swagger
    return {"access_token": token_semnat, "token_type": "bearer"}



@router.put("/schimba-parola")
def schimba_parola(
    date_parola: SchimbareParolaRequest,
    db: Session = Depends(get_session),
    utilizator_curent: Utilizator = Depends(get_utilizator_curent)
):
    # 1. Verificăm dacă parola veche introdusă este corectă
    if not pwd_context.verify(date_parola.parola_veche, utilizator_curent.parola_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Parola veche este incorectă."
        )
        
    # 2. Verificăm ca parola nouă să nu fie identică cu cea veche
    if date_parola.parola_veche == date_parola.parola_noua:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Parola nouă trebuie să fie diferită de cea veche."
        )
        
    # 3. Hash-uim noua parolă și actualizăm baza de date
    utilizator_curent.parola_hash = pwd_context.hash(date_parola.parola_noua)
    
    # 4. Cel mai important: Debifăm flag-ul de parolă temporară!
    utilizator_curent.parola_temporara = False
    
    db.add(utilizator_curent)
    db.commit()
    
    return {"mesaj": "Parola a fost schimbată cu succes!"}