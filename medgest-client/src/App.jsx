import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// Instanță Axios configurată cu URL-ul de bază al serverului FastAPI
// VITE_API_URL permite suprascrierea locală (vezi .env.example); implicit rămâne backend-ul live.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://medgest-backend.onrender.com'
});

// Funcție utilitară pentru a obține automat header-ul de autentificare
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
};

// Interceptor global: la orice 401 (token lipsă/expirat/invalid), curățăm
// token-ul și trimitem utilizatorul înapoi la login, în loc să lăsăm
// componentele să reîncerce silențios cererea la fiecare re-render.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/') {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

// ==========================================
// 1. COMPONENTA PENTRU PAGINA DE LOGIN
// ==========================================
function PaginaLogin() {
  const [email, setEmail] = useState('');
  const [parola, setParola] = useState('');
  const [eroare, setEroare] = useState('');
  const navigare = useNavigate();

  const gestioneazaAutentificarea = async (e) => {
    e.preventDefault();
    setEroare('');

    try {
      const dateFormular = new URLSearchParams();
      dateFormular.append('username', email);
      dateFormular.append('password', parola);

      const raspuns = await api.post('/auth/login', dateFormular, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

      localStorage.setItem('token', raspuns.data.access_token);
      navigare('/dashboard');
      
    } catch (err) {
      setEroare('Email sau parolă incorectă!');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 space-y-6">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-slate-800">MedGest</h2>
          <p className="text-slate-500 mt-2">Conectați-vă la contul dumneavoastră</p>
        </div>

        {eroare && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm text-center">{eroare}</div>}

        <form className="space-y-4" onSubmit={gestioneazaAutentificarea}>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Adresă de Email</label>
            <input type="email" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Parolă</label>
            <input type="password" required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" value={parola} onChange={(e) => setParola(e.target.value)} />
          </div>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition-colors mt-4">Autentificare</button>
        </form>

        <div className="text-center pt-4 border-t border-slate-100">
          <p className="text-sm text-slate-500 mb-2">Nu aveți un cont de medic creat?</p>
          <Link to="/inregistrare" className="text-blue-600 font-semibold hover:text-blue-800">Creează un cont nou</Link>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. COMPONENTA PENTRU PAGINA DE ÎNREGISTRARE
// ==========================================
function PaginaInregistrare() {
  const [email, setEmail] = useState('');
  const [telefon, setTelefon] = useState('');
  const [parola, setParola] = useState('');
  const [confirmaParola, setConfirmaParola] = useState('');
  const [eroare, setEroare] = useState('');
  const [mesajSucces, setMesajSucces] = useState('');
  const navigare = useNavigate();

const gestioneazaInregistrarea = async (e) => {
    e.preventDefault();
    setEroare('');
    setMesajSucces('');

    if (parola !== confirmaParola) {
      setEroare('Parolele nu coincid!');
      return;
    }

    try {
      await api.post('/auth/inregistrare/medic', {
        email,
        parola,
        numar_telefon: telefon,
        rol: "MEDIC"
      });
      
      setMesajSucces('Contul a fost creat! Te redirecționăm...');
      setTimeout(() => navigare('/'), 2000);
    } catch (err) {
      const detaliuEroare = err.response?.data?.detail;
      if (Array.isArray(detaliuEroare)) {
        const eroriPydantic = detaliuEroare.map(e => `${e.loc[e.loc.length - 1]}: ${e.msg}`).join(' | ');
        setEroare(eroriPydantic);
      } else {
        setEroare(detaliuEroare || 'Eroare la înregistrare.');
      }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-16">
      <Card className="w-full max-w-md border-slate-200 shadow-xl" style={{ '--card-spacing': '2rem' }}>
        <CardHeader className="space-y-1.5 text-center">
          <CardTitle className="text-2xl font-semibold text-slate-900">Creare Cont</CardTitle>
          <p className="text-sm text-slate-500">Înregistrați-vă ca medic în sistem</p>
        </CardHeader>

        <CardContent className="space-y-6">
          {eroare && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-center text-sm text-destructive">
              {eroare}
            </div>
          )}
          {mesajSucces && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center text-sm text-green-700">
              {mesajSucces}
            </div>
          )}

          <form className="space-y-5" onSubmit={gestioneazaInregistrarea}>
            <div className="space-y-1.5">
              <Label htmlFor="email">Adresă de Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="telefon">Telefon</Label>
              <Input id="telefon" type="tel" required minLength={10} maxLength={15} value={telefon} onChange={(e) => setTelefon(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="parola">Parolă</Label>
              <Input id="parola" type="password" required value={parola} onChange={(e) => setParola(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmaParola">Confirmare Parolă</Label>
              <Input id="confirmaParola" type="password" required value={confirmaParola} onChange={(e) => setConfirmaParola(e.target.value)} />
            </div>
            <Button type="submit" className="mt-2 w-full">Înregistrare</Button>
          </form>

          <div className="border-t border-slate-100 pt-5 text-center text-sm">
            <Link to="/" className="font-medium text-primary hover:underline">Întoarceți-vă la Autentificare</Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ==========================================
// 3. COMPONENTA PENTRU DASHBOARD (MEDIC)
// ==========================================
function PaginaDashboard() {
  const navigare = useNavigate();
  const [sectiuneActiva, setSectiuneActiva] = useState('pacienti'); 
  const [pacienti, setPacienti] = useState([]);
  const [filtruCautare, setFiltruCautare] = useState('');

  // Stări pentru Formularul de Adăugare Pacient
  const [nume, setNume] = useState('');
  const [prenume, setPrenume] = useState('');
  const [emailPacient, setEmailPacient] = useState('');
  const [telefonPacient, setTelefonPacient] = useState('');
  const [varsta, setVarsta] = useState('');
  const [sex, setSex] = useState('');
  const [boalaCronica, setBoalaCronica] = useState('Niciuna');

  // Stări pentru Modulul de Remindere
  const [modReminder, setModReminder] = useState('meniu');
  const [tipProcedura, setTipProcedura] = useState('control');
  
  const [idPacientSelectat, setIdPacientSelectat] = useState('');
  const [dataProgramare, setDataProgramare] = useState('');
  const [detaliiProcedura, setDetaliiProcedura] = useState(''); 

  // Stări pentru filtrele de Bulk (Grup)
  const [boalaSelectataBulk, setBoalaSelectataBulk] = useState('');
  const [sexBulk, setSexBulk] = useState('');
  const [varstaMinimaBulk, setVarstaMinimaBulk] = useState('');
  const [varstaMaximaBulk, setVarstaMaximaBulk] = useState('');

  // Stări specifice pentru Prescripție/Medicament
  const [numeMedicament, setNumeMedicament] = useState('');
  const [doza, setDoza] = useState('');
  const [frecventa, setFrecventa] = useState('');
  const [dataSfarsit, setDataSfarsit] = useState('');

  const incarcaPacienti = useCallback(async () => {
    try {
      const raspuns = await api.get('/pacienti/mei', getAuthHeader());
      setPacienti(raspuns.data);
    } catch (err) {
      // 401 este deja tratat global de interceptorul Axios (curăță token-ul
      // și redirecționează la login); aici doar semnalăm eroarea în consolă.
      console.error("Eroare la încărcarea pacienților:", err);
    }
  }, []);

  // Încărcăm automat pacienții doar când secțiunea activă chiar are nevoie de listă
  useEffect(() => {
    if (sectiuneActiva !== 'pacienti' && sectiuneActiva !== 'remindere') return;
    (async () => {
      await incarcaPacienti();
    })();
  }, [sectiuneActiva, incarcaPacienti]);

  const gestioneazaAdaugarePacient = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/inregistrare/pacient', {
        email: emailPacient,
        nume,
        prenume,
        numar_telefon: telefonPacient || null, 
        varsta: parseInt(varsta),
        sex, 
        boala_cronica: boalaCronica 
      }, getAuthHeader());

      alert('Pacientul a fost adăugat cu succes în sistem!');
      
      setNume(''); setPrenume(''); setEmailPacient(''); setTelefonPacient(''); setVarsta(''); setSex(''); setBoalaCronica('Niciuna');
      setSectiuneActiva('pacienti'); 
      incarcaPacienti(); 
      
    } catch (err) {
      if (err.response?.data?.detail && Array.isArray(err.response.data.detail)) {
        const eroriPydantic = err.response.data.detail.map(e => `${e.loc[e.loc.length - 1]}: ${e.msg}`).join('\n');
        alert("Eroare de validare date:\n" + eroriPydantic);
      } else {
        alert(err.response?.data?.detail || 'Eroare la salvarea pacientului.');
      }
    }
  };

const gestioneazaSalvareReminder = async (e) => {
    e.preventDefault();
    try {
      // SCENARIUL 1: INDIVIDUAL
      if (modReminder === 'individual') {
        if (!idPacientSelectat) return alert("Selectați un pacient!");

        if (tipProcedura === 'control') {
          await api.post(`/medical/pacienti/${idPacientSelectat}/controale`, {
            specialitate: detaliiProcedura, 
            data_control: dataProgramare, 
            tip_control: "De rutina" 
          }, getAuthHeader());
        } 
        else if (tipProcedura === 'analiza') {
          await api.post(`/medical/pacienti/${idPacientSelectat}/analize`, {
            analize_necesare: detaliiProcedura, 
            denumire_gen: detaliiProcedura,
            data_analiza: dataProgramare, 
            tip_analiza: "De rutina" 
          }, getAuthHeader());
        }
        else if (tipProcedura === 'prescriptie') {
          // Trimitem TOT pachetul dintr-un singur foc, fără variabila "raspunsPrescriptie"
          await api.post(`/medical/pacienti/${idPacientSelectat}/prescriptii`, {
            diagnostic: detaliiProcedura,
            medicamente: [
              {
                nume_medicament: numeMedicament,
                doza: doza,
                frecventa: frecventa,
                data_inceput: dataProgramare,
                data_sfarsit: dataSfarsit
              }
            ]
          }, getAuthHeader());
        }
        
        alert("Procedura individuală a fost înregistrată!");
      } 
      
      // SCENARIUL 2: BULK MULTI-FILTRU
      else if (modReminder === 'bulk') {
        if (!boalaSelectataBulk && !sexBulk && !varstaMinimaBulk && !varstaMaximaBulk) {
          return alert("Selectați cel puțin un criteriu de filtrare (Boală, Sex sau Vârstă)!");
        }

        const parametriCautare = {};
        if (boalaSelectataBulk) parametriCautare.boala_vizata = boalaSelectataBulk;
        if (sexBulk) parametriCautare.sex = sexBulk;
        if (varstaMinimaBulk) parametriCautare.varsta_min = parseInt(varstaMinimaBulk);
        if (varstaMaximaBulk) parametriCautare.varsta_max = parseInt(varstaMaximaBulk);

        const configCerere = getAuthHeader();
        configCerere.params = parametriCautare;

        if (tipProcedura === 'control') {
          await api.post(`/medical/controale/rutina-categorie`, {
            specialitate: detaliiProcedura, 
            data_control: dataProgramare, 
            tip_control: "De rutina" 
          }, configCerere);
        } 
        else if (tipProcedura === 'analiza') {
          await api.post(`/medical/analize/rutina-categorie`, {
            analize_necesare: detaliiProcedura, 
            denumire_gen: detaliiProcedura,
            data_analiza: dataProgramare, 
            tip_analiza: "De rutina"
          }, configCerere);
        }
        alert(`Procedurile de rutină au fost alocate cu succes pacienților care îndeplinesc criteriile!`);
      }

      // Resetare universală formulare
      setModReminder('meniu');
      setIdPacientSelectat(''); setDataProgramare(''); setDetaliiProcedura('');
      setBoalaSelectataBulk(''); setSexBulk(''); setVarstaMinimaBulk(''); setVarstaMaximaBulk('');
      setNumeMedicament(''); setDoza(''); setFrecventa(''); setDataSfarsit('');

    } catch (err) {
      if (err.response?.data?.detail && Array.isArray(err.response.data.detail)) {
        const eroriPydantic = err.response.data.detail.map(e => `${e.loc[e.loc.length - 1]}: ${e.msg}`).join('\n');
        alert("Eroare de validare date:\n" + eroriPydantic);
      } else {
        alert("A apărut o eroare: " + (err.response?.data?.detail || err.message));
      }
    }
  };

  const handleDeconectare = () => {
    localStorage.removeItem('token');
    navigare('/');
  };

  const pacientiFiltrati = pacienti.filter(p => 
    `${p.nume} ${p.prenume}`.toLowerCase().includes(filtruCautare.toLowerCase())
  );

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-slate-200"><h1 className="text-2xl font-bold text-blue-600">MedGest</h1></div>
        <nav className="flex-1 p-4 space-y-2">
          <button onClick={() => setSectiuneActiva('pacienti')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-colors ${sectiuneActiva === 'pacienti' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}><span>👥</span><span>Pacienții Mei</span></button>
          <button onClick={() => setSectiuneActiva('adauga_pacient')} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-colors ${sectiuneActiva === 'adauga_pacient' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}><span>➕</span><span>Adaugă Pacient</span></button>
          <button onClick={() => {setSectiuneActiva('remindere'); setModReminder('meniu');}} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg font-medium transition-colors ${sectiuneActiva === 'remindere' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}><span>🔔</span><span>Remindere</span></button>
        </nav>
        <div className="p-4 border-t border-slate-200">
          <button onClick={handleDeconectare} className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg font-medium"><span>Deconectare</span></button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8">
          <h2 className="text-xl font-semibold text-slate-800">
            {sectiuneActiva === 'pacienti' ? 'Gestiune Pacienți' : sectiuneActiva === 'remindere' ? 'Centru de Comandă: Remindere' : 'Adăugare Pacient Nou'}
          </h2>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          
          {/* --- ZONA 1: LISTĂ PACIENȚI --- */}
          {sectiuneActiva === 'pacienti' && (
            <>
              <div className="flex mb-6">
                <input type="text" placeholder="Caută pacient..." className="w-96 px-4 py-2.5 border border-slate-300 rounded-lg outline-none shadow-sm" value={filtruCautare} onChange={(e) => setFiltruCautare(e.target.value)} />
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-sm uppercase tracking-wider">
                      <th className="px-6 py-4 font-medium">Nume și Prenume</th>
                      <th className="px-6 py-4 font-medium">Vârstă / Sex</th>
                      <th className="px-6 py-4 font-medium">Boală Cronică</th>
                      <th className="px-6 py-4 font-medium text-right">Acțiuni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {pacientiFiltrati.map((pacient) => (
                      <tr key={pacient.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 font-medium text-slate-800">{pacient.nume} {pacient.prenume}</td>
                        <td className="px-6 py-4 text-slate-600">{pacient.varsta} ani / {pacient.sex}</td>
                        <td className="px-6 py-4"><span className={`px-3 py-1 rounded-full text-xs font-semibold ${pacient.boala_cronica === 'Niciuna' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>{pacient.boala_cronica}</span></td>
                        <td className="px-6 py-4 text-right">
                          <button onClick={() => navigare(`/pacient/${pacient.id}`)} className="text-blue-600 hover:text-blue-800 font-medium text-sm">Vezi Fișa &rarr;</button>
                        </td>
                      </tr>
                    ))}
                    {pacientiFiltrati.length === 0 && (<tr><td colSpan="4" className="text-center py-8 text-slate-400">Nu s-au găsit pacienți.</td></tr>)}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* --- ZONA 2: FORMULAR ADĂUGARE PACIENT --- */}
          {sectiuneActiva === 'adauga_pacient' && (
            <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold text-slate-800 mb-6">Informații Personale Pacient</h3>
              <form className="space-y-6" onSubmit={gestioneazaAdaugarePacient}>
                <div className="grid grid-cols-2 gap-6">
                  <div><label className="block text-sm font-medium text-slate-700 mb-1">Nume</label><input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={nume} onChange={(e) => setNume(e.target.value)} /></div>
                  <div><label className="block text-sm font-medium text-slate-700 mb-1">Prenume</label><input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={prenume} onChange={(e) => setPrenume(e.target.value)} /></div>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div><label className="block text-sm font-medium text-slate-700 mb-1">Adresă de Email</label><input type="email" required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={emailPacient} onChange={(e) => setEmailPacient(e.target.value)} /></div>
                  <div><label className="block text-sm font-medium text-slate-700 mb-1">Telefon</label><input type="tel" required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={telefonPacient} onChange={(e) => setTelefonPacient(e.target.value)} /></div>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div><label className="block text-sm font-medium text-slate-700 mb-1">Vârstă (ani)</label><input type="number" required min="0" max="120" className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={varsta} onChange={(e) => setVarsta(e.target.value)} /></div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Sex</label>
                      <select required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none bg-white focus:ring-2 focus:ring-blue-500" value={sex} onChange={(e) => setSex(e.target.value)}>
                      <option value="">Selectează...</option>
                      <option value="Barbat">Masculin</option>
                      <option value="Femeie">Feminin</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Boală Cronică Principală</label>
                <select required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none bg-white focus:ring-2 focus:ring-blue-500" value={boalaCronica} onChange={(e) => setBoalaCronica(e.target.value)}>
                      <option value="Niciuna">Niciuna / Fără</option>
                      <option value="Cardiovasculara">Cardiovasculară</option>
                      <option value="Diabet">Diabet</option>
                      <option value="Obezitate">Obezitate</option>
                      <option value="Boli respiratorii cronice">Boli respiratorii cronice</option>
                      <option value="Boli cronice ficat">Boli cronice ficat</option>
                      <option value="Tulburari mintale cronice">Tulburări mintale cronice</option>
                    </select>
                </div>
                <div className="pt-6 flex justify-end space-x-3 border-t">
                  <button type="button" onClick={() => setSectiuneActiva('pacienti')} className="px-5 py-2.5 text-slate-600 hover:bg-slate-100 rounded-lg font-medium">Anulează</button>
                  <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-semibold shadow-sm">Salvează Pacientul</button>
                </div>
              </form>
            </div>
          )}

          {/* --- ZONA 3: MODULUL DE REMINDERE --- */}
          {sectiuneActiva === 'remindere' && (
            <div className="max-w-4xl mx-auto">
              {modReminder === 'meniu' && (
                <>
                  <div className="mb-8 text-center">
                    <h3 className="text-2xl font-bold text-slate-800 mb-2">Remindere</h3>
                    <p className="text-slate-500">Alegeți metoda de alocare a procedurilor</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button onClick={() => setModReminder('individual')} className="bg-white p-8 rounded-xl border border-slate-200 text-left hover:border-blue-400 hover:shadow-md transition-all">
                      <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center text-3xl mb-6">👤</div>
                      <h4 className="text-xl font-bold text-slate-800 mb-2">Pacient Individual</h4>
                      <p className="text-slate-500 text-sm">Programați un control, analize sau un tratament medicamentos zilnic pentru un pacient specific.</p>
                    </button>
                    <button onClick={() => setModReminder('bulk')} className="bg-white p-8 rounded-xl border border-slate-200 text-left hover:border-purple-400 hover:shadow-md transition-all">
                      <div className="w-14 h-14 bg-purple-50 text-purple-600 rounded-lg flex items-center justify-center text-3xl mb-6">👥</div>
                      <h4 className="text-xl font-bold text-slate-800 mb-2">Pacienți multipli dintr-o categorie</h4>
                      <p className="text-slate-500 text-sm">Alocați proceduri simultan pacienților filtrând după vârstă, sex și afecțiune cronică.</p>
                    </button>
                  </div>
                </>
              )}

              {modReminder !== 'meniu' && (
                <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-center mb-6 border-b pb-4">
                    <h3 className="text-xl font-bold text-slate-800">
                      {modReminder === 'individual' ? 'Programare Procedură Individuală' : 'Alocare Proceduri în Masă (Filtre)'}
                    </h3>
                    <button onClick={() => setModReminder('meniu')} className="text-slate-500 hover:text-slate-800 font-medium">&larr; Înapoi</button>
                  </div>

                  <form className="space-y-6" onSubmit={gestioneazaSalvareReminder}>
                    
                    {/* SCENARIUL INDIVIDUAL */}
                    {modReminder === 'individual' && (
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Selectați Pacientul</label>
                        <select required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none bg-white" value={idPacientSelectat} onChange={e => setIdPacientSelectat(e.target.value)}>
                          <option value="">Alegeți un pacient...</option>
                          {pacienti.map(p => (
                            <option key={p.id} value={p.id}>{p.nume} {p.prenume} (Boală: {p.boala_cronica})</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* SCENARIUL BULK (FILTRE) */}
                    {modReminder === 'bulk' && (
                      <div className="bg-slate-50 p-6 rounded-lg border border-slate-200 space-y-4">
                        <h4 className="font-bold text-slate-700 mb-2 border-b pb-2">Criterii de Filtrare a Pacienților</h4>
                        
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">Boală Cronică</label>
                          <select className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none bg-white" value={boalaSelectataBulk} onChange={e => setBoalaSelectataBulk(e.target.value)}>
                            <option value="">Orice boală / Indiferent</option>
                            <option value="Diabet">Diabet</option><option value="Cardiovasculara">Afecțiuni Cardiovasculare</option><option value="Respiratorie">Afecțiuni Respiratorii</option><option value="Autoimuna">Afecțiuni Autoimune</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Sex</label>
                            <select className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none bg-white" value={sexBulk} onChange={e => setSexBulk(e.target.value)}>
                              <option value="">Orice sex</option><option value="Masculin">Masculin</option><option value="Feminin">Feminin</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Vârstă Minimă</label>
                            <input type="number" min="0" placeholder="Ex: 40" className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={varstaMinimaBulk} onChange={e => setVarstaMinimaBulk(e.target.value)} />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Vârstă Maximă</label>
                            <input type="number" min="0" placeholder="Ex: 65" className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={varstaMaximaBulk} onChange={e => setVarstaMaximaBulk(e.target.value)} />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* COMUN: DATELE PROCEDURII */}
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Tipul Procedurii</label>
                        <select className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none bg-white" value={tipProcedura} onChange={e => setTipProcedura(e.target.value)}>
                          <option value="control">Control Medical</option>
                          <option value="analiza">Set Analize Medicale</option>
                          {modReminder === 'individual' && <option value="prescriptie">Tratament / Prescripție</option>}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          {tipProcedura === 'prescriptie' ? 'Data începerii tratamentului' : 'Data programată'}
                        </label>
                        <input type="date" required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={dataProgramare} onChange={e => setDataProgramare(e.target.value)} />
                      </div>
                    </div>

                    {tipProcedura !== 'prescriptie' && (
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          {tipProcedura === 'control' ? 'Specialitatea Controlului' : 'Analize Necesare (ex: Glicemie)'}
                        </label>
                        <input type="text" required className="w-full px-4 py-2 border border-slate-300 rounded-lg outline-none" value={detaliiProcedura} onChange={e => setDetaliiProcedura(e.target.value)} />
                      </div>
                    )}

                    {tipProcedura === 'prescriptie' && (
                      <div className="bg-blue-50 p-6 rounded-lg border border-blue-100 space-y-4">
                        <h4 className="font-bold text-blue-800 border-b border-blue-200 pb-2">Detalii Tratament</h4>
                        <div>
                          <label className="block text-sm font-medium text-blue-800 mb-1">Diagnostic asociat</label>
                          <input type="text" required className="w-full px-4 py-2 border border-blue-200 rounded-lg outline-none bg-white" value={detaliiProcedura} onChange={e => setDetaliiProcedura(e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div><label className="block text-sm font-medium text-blue-800 mb-1">Nume Medicament</label><input type="text" required className="w-full px-4 py-2 border border-blue-200 rounded-lg outline-none bg-white" value={numeMedicament} onChange={e => setNumeMedicament(e.target.value)} /></div>
                          <div><label className="block text-sm font-medium text-blue-800 mb-1">Doza</label><input type="text" required className="w-full px-4 py-2 border border-blue-200 rounded-lg outline-none bg-white" value={doza} onChange={e => setDoza(e.target.value)} /></div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div><label className="block text-sm font-medium text-blue-800 mb-1">Frecvența</label><input type="text" required className="w-full px-4 py-2 border border-blue-200 rounded-lg outline-none bg-white" value={frecventa} onChange={e => setFrecventa(e.target.value)} /></div>
                          <div><label className="block text-sm font-medium text-blue-800 mb-1">Data finalizării</label><input type="date" required className="w-full px-4 py-2 border border-blue-200 rounded-lg outline-none bg-white" value={dataSfarsit} onChange={e => setDataSfarsit(e.target.value)} /></div>
                        </div>
                      </div>
                    )}

                    <div className="pt-4 flex justify-end">
                      <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-bold shadow-sm transition-colors">
                        Salvează și Activează Remindere
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// ==========================================
// 4. COMPONENTA PENTRU FIȘA PACIENTULUI
// ==========================================
function PaginaFisaPacient() {
  const { id } = useParams();
  const navigare = useNavigate();
  const [pacient, setPacient] = useState(null);
  const [istoricMedical, setIstoricMedical] = useState([]);
  const [programariViitoare, setProgramariViitoare] = useState([]);
  const [tratamentCurent, setTratamentCurent] = useState([]);

  useEffect(() => {
    const incarcaDateFisa = async () => {
      try {
        const raspunsProfil = await api.get(`/pacienti/${id}`, getAuthHeader());
        setPacient(raspunsProfil.data);

        const raspunsIstoric = await api.get(`/pacienti/${id}/istoric`, getAuthHeader());
        setIstoricMedical(raspunsIstoric.data.trecut || []);
        setProgramariViitoare(raspunsIstoric.data.viitor || []);
        setTratamentCurent(raspunsIstoric.data.medicamente || []);

      } catch (err) {
        console.error("Eroare la încărcarea fișei pacientului:", err);
      }
    };
    incarcaDateFisa();
  }, [id]);

  if (!pacient) return <div className="h-screen flex items-center justify-center text-slate-500">Se încarcă fișa medicală...</div>;

  return (
    <div className="flex h-screen bg-slate-50 font-sans">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-slate-200"><h1 className="text-2xl font-bold text-blue-600">MedGest</h1></div>
        <nav className="flex-1 p-4">
          <button onClick={() => navigare('/dashboard')} className="w-full flex items-center space-x-3 px-4 py-3 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-lg font-medium"><span>&larr;</span><span>Înapoi la Listă</span></button>
        </nav>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center px-8">
          <h2 className="text-xl font-semibold text-slate-800">Fișă Medicală: {pacient.nume} {pacient.prenume}</h2>
        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-8 flex justify-between items-center">
            <div>
              <h3 className="text-2xl font-bold text-slate-800">{pacient.nume} {pacient.prenume}</h3>
              <p className="text-slate-500 mt-1">Vârstă: {pacient.varsta} ani • Sex: {pacient.sex}</p>
            </div>
            <div className="text-right">
              <span className="px-4 py-1.5 rounded-full text-sm font-semibold bg-amber-100 text-amber-700">Afecțiune: {pacient.boala_cronica}</span>
              <p className="text-slate-500 mt-2 text-sm">📞 {pacient.numar_telefon} • ✉️ {pacient.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h4 className="text-lg font-bold text-blue-700 mb-4 flex items-center border-b pb-2"><span>💊</span> Tratament Curent</h4>
              <div className="space-y-4">
                {tratamentCurent.map(item => (
                  <div key={item.id} className="p-4 bg-blue-50 border border-blue-100 rounded-lg">
                    <p className="font-semibold text-slate-800">{item.nume_medicament} ({item.doza})</p>
                    <p className="text-sm text-slate-500 mt-1">Frecvență: {item.frecventa}</p>
                  </div>
                ))}
                {tratamentCurent.length === 0 && <p className="text-slate-400 text-sm">Niciun tratament prescris în prezent.</p>}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h4 className="text-lg font-bold text-amber-600 mb-4 flex items-center border-b pb-2"><span>📅</span> Programări Viitoare</h4>
              <div className="space-y-4">
                {programariViitoare.map(item => (
                  <div key={item.id} className="p-4 border border-slate-100 rounded-lg">
                    <p className="font-semibold text-slate-800">{item.tip_procedura} ({item.specialitate || item.analize_necesare})</p>
                    <p className="text-sm text-amber-600 font-medium mt-1">{item.data_programata}</p>
                  </div>
                ))}
                {programariViitoare.length === 0 && <p className="text-slate-400 text-sm">Nicio programare viitoare.</p>}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h4 className="text-lg font-bold text-slate-600 mb-4 flex items-center border-b pb-2"><span>⏳</span> Istoric Medical</h4>
              <div className="space-y-4">
                {istoricMedical.map(item => (
                  <div key={item.id} className="p-4 bg-slate-50 border border-slate-100 rounded-lg opacity-80">
                    <p className="font-semibold text-slate-700">{item.tip_procedura}</p>
                    <p className="text-sm text-slate-500 mt-1">Data: {item.data_programata}</p>
                  </div>
                ))}
                {istoricMedical.length === 0 && <p className="text-slate-400 text-sm">Nicio înregistrare în istoric.</p>}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// ==========================================
// 5. RUTAREA PRINCIPALĂ
// ==========================================
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PaginaLogin />} />
      <Route path="/inregistrare" element={<PaginaInregistrare />} />
      <Route path="/dashboard" element={<PaginaDashboard />} />
      <Route path="/pacient/:id" element={<PaginaFisaPacient />} />
    </Routes>
  );
}