from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session
import jwt

from core.config import settings
from core.database import engine
from models.utilizatori import Utilizator

# 1. Definim unde este ușa prin care utilizatorii obțin cheia (pentru ca Swagger să știe să afișeze butonul Authorize)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

# Funcția noastră clasică de conectare la baza de date
def get_session():
    with Session(engine) as session:
        yield session

# 2. Funcția principală care va păzi rutele
def get_utilizator_curent(
    token: str = Depends(oauth2_scheme), 
    db: Session = Depends(get_session)
):
    # Pregătim eroarea standard în caz că cineva vine cu un token fals sau expirat
    eroare_autentificare = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Nu am putut valida credențiale (Token invalid sau expirat).",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Încercăm să decriptăm token-ul primit folosind parola noastră secretă din .env
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        
        # Extragem ID-ul utilizatorului din token (pe care noi l-am băgat acolo la ruta de login)
        id_utilizator: int = payload.get("id_utilizator")
        if id_utilizator is None:
            raise eroare_autentificare
            
    except jwt.PyJWTError:
        # Dacă jwt.decode dă eroare (token modificat de hackeri, expirat etc.), oprim tot
        raise eroare_autentificare
        
    # Dacă token-ul este corect decriptat, căutăm utilizatorul în baza de date pentru a ne asigura că nu a fost șters între timp
    utilizator = db.get(Utilizator, id_utilizator)
    if utilizator is None:
        raise eroare_autentificare
        
    # Returnăm obiectul utilizatorului. Orice rută care folosește acest "paznic" va avea acces instant la datele lui!
    return utilizator


# 3. Fabrică de dependențe pentru controlul accesului pe roluri (RBAC)
def require_role(*roluri_permise: str):
    """Întoarce o dependență FastAPI care respinge cu 403 orice utilizator
    autentificat al cărui rol nu se regăsește în `roluri_permise`."""
    def verifica_rolul(
        utilizator: Utilizator = Depends(get_utilizator_curent),
    ) -> Utilizator:
        if utilizator.rol not in roluri_permise:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Nu aveți permisiunea necesară pentru această acțiune.",
            )
        return utilizator
    return verifica_rolul
