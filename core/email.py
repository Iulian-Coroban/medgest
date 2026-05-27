import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from core.config import settings

def trimite_email_background(email_destinatari: str, subiect: str, continut_html: str):
    """Funcție care rulează pe fundal pentru a expedia un email în format HTML."""
    # Creăm structura mesajului conform standardelor de email
    mesaj = MIMEMultipart()
    mesaj["From"] = settings.EMAILS_FROM
    mesaj["To"] = email_destinatari
    mesaj["Subject"] = subiect

    # Atașăm corpul HTML
    mesaj.attach(MIMEText(continut_html, "html"))

    try:
        # Ne conectăm la serverul SMTP securizat
        with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
            server.starttls() # Activează criptarea TLS
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.sendmail(settings.EMAILS_FROM, email_destinatari, mesaj.as_string())
        print(f"[EMAIL] Mesaj trimis cu succes către: {email_destinatari}")
    except Exception as e:
        # Dacă pică netul sau serverul SMTP, logăm eroarea în terminal fără să crăpăm aplicația pacientului
        print(f"[EROARE EMAIL] Nu s-a putut trimite mail-ul către {email_destinatari}. Eroare: {e}")