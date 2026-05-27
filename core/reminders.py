import asyncio
from datetime import date, timedelta
from sqlmodel import Session, select
from core.database import engine
from core.email import trimite_email_background
from models.utilizatori import Utilizator
from models.controale import Control
from models.analize import Analiza
from models.prescriptii import Prescriptie, MedicamentPrescriptie

async def ruleaza_motor_remindere():
    """Rulează în buclă pe fundal și verifică zilnic baza de date."""
    while True:
        try:
            with Session(engine) as db:
                azi = date.today()
                data_maine = azi + timedelta(days=1)
                
                # --- 1. REMINDERE PENTRU CONTROALE (Mâine) ---
                controale_maine = db.exec(select(Control, Utilizator).join(Utilizator, Control.id_pacient == Utilizator.id).where(Control.data_control == data_maine)).all()
                for control, pacient in controale_maine:
                    html_control = f"<h3>Reminder Control Medical</h3><p>Mâine la ora {control.ora_control or 'nestabilită'} aveți programat un control ({control.tip_control}) pentru specialitatea: <b>{control.specialitate}</b>.</p>"
                    trimite_email_background(pacient.email, "Reminder Control Medical Mâine", html_control)

                # --- 2. REMINDERE PENTRU ANALIZE (Mâine) ---
                analize_maine = db.exec(select(Analiza, Utilizator).join(Utilizator, Analiza.id_pacient == Utilizator.id).where(Analiza.data_analiza == data_maine)).all()
                for analiza, pacient in analize_maine:
                    html_analiza = f"<h3>Reminder Analize Medicale</h3><p>Mâine trebuie să efectuați următoarele analize: <b>{analiza.analize_necesare}</b>.</p>"
                    trimite_email_background(pacient.email, "Reminder Analize Mâine", html_analiza)
                
                # --- 3. REMINDERE PENTRU PRESCRIPȚII (Azi) ---
                # Căutăm medicamentele care trebuie luate fix în data de azi
                medicamente_azi = db.exec(
                    select(MedicamentPrescriptie, Utilizator)
                    .join(Prescriptie, MedicamentPrescriptie.id_prescriptie == Prescriptie.id) # Legăm pastila de rețetă
                    .join(Utilizator, Prescriptie.id_pacient == Utilizator.id)                 # Legăm rețeta de pacient
                    .where(MedicamentPrescriptie.data_inceput <= azi)                          # Tratamentul a început deja
                    .where(MedicamentPrescriptie.data_sfarsit >= azi)                          # Tratamentul nu s-a terminat
                ).all()
                
                for medicament, pacient in medicamente_azi:
                    html_pastila = f"""
                    <h3>Reminder Tratament Zilnic</h3>
                    <p>Vă reamintim să luați medicamentul astăzi conform schemei de tratament:</p>
                    <ul>
                        <li><b>Medicament:</b> {medicament.nume_medicament}</li>
                        <li><b>Doza:</b> {medicament.doza}</li>
                        <li><b>Frecvența:</b> {medicament.frecventa}</li>
                    </ul>
                    """
                    trimite_email_background(pacient.email, f"Reminder Tratament: {medicament.nume_medicament}", html_pastila)

                print(f"[{azi}] Motorul de remindere a verificat baza de date.")

        except Exception as e:
            print(f"Eroare în motorul de remindere: {e}")
        
        # Așteaptă 24 de ore (86400 secunde). 
        # Modifică la asyncio.sleep(10) temporar dacă vrei să testezi chiar acum!
        await asyncio.sleep(86400)