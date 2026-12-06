# MedGest

A full-stack platform for managing patients with chronic conditions. Doctors use a web dashboard and patients use a mobile app, with one shared REST API between them.

**Live demo (doctor dashboard):** https://medgest-medic.vercel.app
**API docs (Swagger):** https://medgest-backend.onrender.com/docs

> The backend runs on Render's free tier, so the first request after a period of inactivity can take up to a minute while the server wakes up.

---

## What it does

Patients with chronic conditions (e.g. diabetes, hypertension) need regular check-ups, lab tests and long-term medication, and both sides tend to lose track of them. MedGest gives the doctor a single place to manage everything, gives the patient a simple app to see what comes next, and sends automatic email reminders.

### For doctors (web)
- Register patients. Each patient automatically gets an account with a temporary password, sent by email.
- Schedule check-ups and lab tests for a patient.
- Write prescriptions with a diagnosis and multiple medications (dosage, frequency, duration).
- Schedule **routine check-ups or lab tests in bulk** for every patient with a given chronic condition.
- View each patient's file: past and upcoming procedures and current treatment.

### For patients (mobile)
- Log in with the credentials received by email.
- See upcoming appointments, medical history and current treatment.
- Log out from the Profile tab.

### Automatic reminders
A background task runs daily and emails:
- patients with a check-up or lab test scheduled for the next day;
- patients with active prescriptions, as a daily medication reminder.

---

## Architecture

```
┌──────────────────────┐        ┌──────────────────────┐
│  Doctor dashboard    │        │  Patient mobile app  │
│  React + Vite        │        │  React Native + Expo │
│  (Vercel)            │        │                      │
└──────────┬───────────┘        └───────────┬──────────┘
           │          HTTPS / JSON + JWT    │
           └───────────────┬────────────────┘
                           ▼
                ┌──────────────────────┐        ┌──────────────┐
                │  REST API            │──────▶ │  SMTP server │
                │  FastAPI (Render)    │ emails └──────────────┘
                └──────────┬───────────┘
                           ▼
                ┌──────────────────────┐
                │  PostgreSQL          │
                └──────────────────────┘
```

## Tech stack

| Part | Technologies |
|------|--------------|
| Backend | Python, FastAPI, SQLModel, PostgreSQL, PyJWT, passlib (bcrypt), pydantic-settings, SMTP |
| Web (doctors) | React 19, Vite, Tailwind CSS 4, shadcn/ui, React Router 7, Axios |
| Mobile (patients) | React Native, Expo 54, NativeWind, React Navigation, Expo SecureStore, Axios |
| Deployment | Render (API + database), Vercel (web) |

## Security

- Passwords are hashed with **bcrypt** and are never stored in plain text.
- Authentication uses **JWT** access tokens with a configurable expiry.
- **Role-based access**: only users with the `MEDIC` role can register patients or add medical records.
- **Data isolation**: a doctor can only access patients assigned to them, and every patient endpoint verifies that relationship.
- On mobile, the token is stored with **Expo SecureStore** (encrypted on-device storage) instead of plain storage.
- Secrets are loaded from environment variables, and CORS is restricted to known origins.

---

## Project structure

```
medgest/
├── main.py              # FastAPI app, CORS, router registration, reminder task
├── core/                # config, database, security (JWT, hashing), authorization, email, reminders
├── models/              # SQLModel tables: users, patient profiles, check-ups, lab tests, prescriptions
├── schemas/             # request / response models
├── routers/             # auth, users, patients, medical records
├── medgest-client/      # React web dashboard for doctors
└── app-pacient-54/      # Expo mobile app for patients
```

## API overview

| Method | Endpoint | Description | Access |
|--------|----------|-------------|--------|
| POST | `/auth/inregistrare/medic` | Register a doctor | Public |
| POST | `/auth/inregistrare/pacient` | Register a patient (emails a temporary password) | Doctor |
| POST | `/auth/login` | Log in, returns a JWT | Public |
| PUT | `/auth/schimba-parola` | Change password | Authenticated |
| GET | `/utilizatori/me` | Current user | Authenticated |
| GET | `/pacienti/mei` | The doctor's patients | Doctor |
| GET | `/pacienti/{id}` | Patient details | Doctor (own patients) |
| GET | `/pacienti/{id}/istoric` | Patient history | Doctor (own patients) |
| GET | `/pacienti/me/istoric` | Own history | Patient |
| POST | `/medical/pacienti/{id}/controale` | Schedule a check-up | Doctor |
| POST | `/medical/pacienti/{id}/analize` | Schedule a lab test | Doctor |
| POST | `/medical/pacienti/{id}/prescriptii` | Add a prescription | Doctor |
| POST | `/medical/controale/rutina-categorie` | Bulk check-ups by chronic condition | Doctor |
| POST | `/medical/analize/rutina-categorie` | Bulk lab tests by chronic condition | Doctor |

The full interactive documentation is at `/docs`.

---

## Running locally

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL
- Expo Go on a phone (for the mobile app)

### 1. Backend

```bash
git clone https://github.com/Iulian-Coroban/medgest.git
cd medgest

python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env            # then fill in the values below
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `SECRET_KEY` | Secret used to sign JWTs |
| `ALGORITHM` | JWT algorithm (e.g. `HS256`) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token lifetime |
| `SMTP_SERVER`, `SMTP_PORT` | SMTP server for emails |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | SMTP credentials |
| `EMAILS_FROM` | Sender address |

Tables are created automatically on startup. The API runs at `http://localhost:8000`.

### 2. Web dashboard

```bash
cd medgest-client
npm install
echo "VITE_API_URL=http://localhost:8000" > .env
npm run dev
```

### 3. Mobile app

```bash
cd app-pacient-54
npm install
npx expo start
```

Set `IP_LAPTOP` in `App.js` to your computer's local IP address. The phone and the computer must be on the same Wi-Fi network. Then scan the QR code with Expo Go.

---

## Possible improvements

- Database migrations with Alembic instead of `create_all`
- Automated tests (pytest for the API)
- Move reminders from an in-process loop to a scheduled job
- Push notifications in the mobile app alongside email
- Configure the mobile API URL through an environment variable

## Author

**Silviu-Iulian Coroban**, Computer Science student at the Faculty of Mathematics and Computer Science, University of Bucharest
