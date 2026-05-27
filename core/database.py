from sqlmodel import create_engine, Session, SQLModel
from core.config import settings

# 1. Creăm motorul folosind URL-ul din .env
# echo=True ne va printa în terminal toate query-urile SQL din spate (foarte util acum la început)
engine = create_engine(settings.DATABASE_URL, echo=True)

# 2. Funcție pe care o vom rula la pornirea serverului
def creeaza_tabelele():
    SQLModel.metadata.create_all(engine)

# 3. Funcție ("Dependency") care deschide un canal temporar pentru fiecare request HTTP
def get_session():
    with Session(engine) as session:
        yield session # Yield returnează sesiunea, iar apoi FastAPI o va închide automat