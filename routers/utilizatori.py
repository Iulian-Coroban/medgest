from fastapi import APIRouter, Depends
from models.utilizatori import Utilizator
from schemas.utilizatori import UtilizatorResponse
from core.security import get_utilizator_curent

# Creăm router-ul pentru utilizatori
router = APIRouter(prefix="/utilizatori", tags=["Utilizatori"])

@router.get("/me", response_model=UtilizatorResponse)
def citeste_profil_curent(utilizator_logat: Utilizator = Depends(get_utilizator_curent)):
    """
    Rută privată: Returnează datele utilizatorului care este logat în prezent.
    Datorită `Depends(get_utilizator_curent)`, FastAPI va respinge automat 
    pe oricine nu trimite un token valid în header.
    """
    # Deoarece paznicul a verificat deja token-ul și a extras utilizatorul din DB,
    # îl avem direct disponibil în variabila `utilizator_logat`.
    return utilizator_logat