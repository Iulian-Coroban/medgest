from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlmodel import Session
import jwt

from core.config import settings
from core.database import engine
from models.utilizatori import Utilizator

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_session():
    with Session(engine) as session:
        yield session

def get_utilizator_curent(
    token: str = Depends(oauth2_scheme), 
    db: Session = Depends(get_session)
):
    eroare_autentificare = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Nu am putut valida credențiale (Token invalid sau expirat).",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        
        id_utilizator: int = payload.get("id_utilizator")
        if id_utilizator is None:
            raise eroare_autentificare
            
    except jwt.PyJWTError:
        raise eroare_autentificare
        
    utilizator = db.get(Utilizator, id_utilizator)
    if utilizator is None:
        raise eroare_autentificare
        
    return utilizator


def require_role(*roluri_permise: str):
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
