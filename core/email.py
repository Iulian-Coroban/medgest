import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from core.config import settings

def trimite_email_background(email_destinatari: str, subiect: str, continut_html: str):
    mesaj = MIMEMultipart()
    mesaj["From"] = settings.EMAILS_FROM
    mesaj["To"] = email_destinatari
    mesaj["Subject"] = subiect

    mesaj.attach(MIMEText(continut_html, "html"))

    try:
        with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
            server.sendmail(settings.EMAILS_FROM, email_destinatari, mesaj.as_string())
        print(f"[EMAIL] Mesaj trimis cu succes către: {email_destinatari}")
    except Exception as e:
        print(f"[EROARE EMAIL] Nu s-a putut trimite mail-ul către {email_destinatari}. Eroare: {e}")