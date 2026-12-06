from fastapi import APIRouter, Depends
from models.utilizatori import Utilizator
from schemas.utilizatori import UtilizatorResponse
from core.security import get_utilizator_curent

router = APIRouter(prefix="/utilizatori", tags=["Utilizatori"])

@router.get("/me", response_model=UtilizatorResponse)
def citeste_profil_curent(utilizator_logat: Utilizator = Depends(get_utilizator_curent)):
    return utilizator_logat



