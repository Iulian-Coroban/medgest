import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Users, UserPlus, Bell, ArrowLeft, Pill, Calendar, History, Phone, Mail, User, Clock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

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
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-16">
      <Card className="w-full max-w-md border-slate-200 shadow-xl" style={{ '--card-spacing': '2rem' }}>
        <CardHeader className="space-y-1.5 text-center">
          <CardTitle className="text-2xl font-semibold text-slate-900">MedGest</CardTitle>
          <p className="text-sm text-slate-500">Conectați-vă la contul dumneavoastră</p>
        </CardHeader>

        <CardContent className="space-y-6">
          {eroare && (
            <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-center text-sm text-destructive">
              {eroare}
            </div>
          )}

          <form className="space-y-5" onSubmit={gestioneazaAutentificarea}>
            <div className="space-y-1.5">
              <Label htmlFor="email">Adresă de Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="parola">Parolă</Label>
              <Input id="parola" type="password" required value={parola} onChange={(e) => setParola(e.target.value)} />
            </div>
            <Button type="submit" className="mt-2 w-full">Autentificare</Button>
          </form>

          <div className="border-t border-slate-100 pt-5 text-center text-sm">
            <p className="mb-2 text-slate-500">Nu aveți un cont de medic creat?</p>
            <Link to="/inregistrare" className="font-medium text-primary hover:underline">Creează un cont nou</Link>
          </div>
        </CardContent>
      </Card>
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
        <nav className="flex-1 space-y-1 p-4 pt-6">
          <button
            onClick={() => setSectiuneActiva('pacienti')}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${sectiuneActiva === 'pacienti' ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <Users className="size-4" />
            <span>Pacienții Mei</span>
          </button>
          <button
            onClick={() => setSectiuneActiva('adauga_pacient')}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${sectiuneActiva === 'adauga_pacient' ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <UserPlus className="size-4" />
            <span>Adaugă Pacient</span>
          </button>
          <button
            onClick={() => { setSectiuneActiva('remindere'); setModReminder('meniu'); }}
            className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors ${sectiuneActiva === 'remindere' ? 'bg-primary/10 text-primary' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            <Bell className="size-4" />
            <span>Remindere</span>
          </button>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <span className="text-xl font-bold text-primary">MedGest</span>
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <Avatar>
                <AvatarFallback>DR</AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onClick={handleDeconectare}>
                Deconectare
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="flex-1 overflow-y-auto bg-slate-50 p-6">

          {/* --- ZONA 1: LISTĂ PACIENȚI --- */}
          {sectiuneActiva === 'pacienti' && (
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="flex-row items-center justify-between gap-4 space-y-0">
                <div>
                  <CardTitle className="text-lg font-semibold text-slate-900">Pacienții Mei</CardTitle>
                  <p className="text-sm text-slate-500">{pacientiFiltrati.length} pacienți</p>
                </div>
                <Input
                  type="text"
                  placeholder="Caută pacient..."
                  className="w-72"
                  value={filtruCautare}
                  onChange={(e) => setFiltruCautare(e.target.value)}
                />
              </CardHeader>
              <CardContent className="px-0 pb-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-(--card-spacing)">Pacient</TableHead>
                      <TableHead>Vârstă</TableHead>
                      <TableHead>Sex</TableHead>
                      <TableHead>Boală Cronică</TableHead>
                      <TableHead className="pr-(--card-spacing) text-right">Acțiuni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pacientiFiltrati.map((pacient) => (
                      <TableRow key={pacient.id}>
                        <TableCell className="pl-(--card-spacing)">
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarFallback>
                                {`${pacient.nume?.[0] ?? ''}${pacient.prenume?.[0] ?? ''}`.toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-slate-900">{pacient.nume} {pacient.prenume}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-slate-600">{pacient.varsta} ani</TableCell>
                        <TableCell>
                          <Badge variant="outline">{pacient.sex}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              pacient.boala_cronica === 'Niciuna'
                                ? 'bg-green-100 text-green-700 hover:bg-green-100'
                                : 'bg-amber-100 text-amber-700 hover:bg-amber-100'
                            }
                          >
                            {pacient.boala_cronica}
                          </Badge>
                        </TableCell>
                        <TableCell className="pr-(--card-spacing) text-right">
                          <Button variant="link" className="h-auto p-0" onClick={() => navigare(`/pacient/${pacient.id}`)}>
                            Vezi Fișa
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {pacientiFiltrati.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="py-8 text-center text-slate-400">
                          Nu s-au găsit pacienți.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* --- ZONA 2: FORMULAR ADĂUGARE PACIENT --- */}
          {sectiuneActiva === 'adauga_pacient' && (
            <Card className="mx-auto max-w-3xl border-slate-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-slate-900">Informații Personale Pacient</CardTitle>
              </CardHeader>
              <CardContent>
                <form className="space-y-6" onSubmit={gestioneazaAdaugarePacient}>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="nume">Nume</Label>
                      <Input id="nume" type="text" required value={nume} onChange={(e) => setNume(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prenume">Prenume</Label>
                      <Input id="prenume" type="text" required value={prenume} onChange={(e) => setPrenume(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="emailPacient">Adresă de Email</Label>
                      <Input id="emailPacient" type="email" required value={emailPacient} onChange={(e) => setEmailPacient(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="telefonPacient">Telefon</Label>
                      <Input id="telefonPacient" type="tel" required value={telefonPacient} onChange={(e) => setTelefonPacient(e.target.value)} />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="varsta">Vârstă (ani)</Label>
                      <Input id="varsta" type="number" required min="0" max="120" value={varsta} onChange={(e) => setVarsta(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="sex">Sex</Label>
                      <Select required name="sex" value={sex} onValueChange={setSex}>
                        <SelectTrigger id="sex" className="w-full">
                          <SelectValue placeholder="Selectează..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Barbat">Masculin</SelectItem>
                          <SelectItem value="Femeie">Feminin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="boalaCronica">Boală Cronică Principală</Label>
                    <Select value={boalaCronica} onValueChange={setBoalaCronica}>
                      <SelectTrigger id="boalaCronica" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Niciuna">Niciuna / Fără</SelectItem>
                        <SelectItem value="Cardiovasculara">Cardiovasculară</SelectItem>
                        <SelectItem value="Diabet">Diabet</SelectItem>
                        <SelectItem value="Obezitate">Obezitate</SelectItem>
                        <SelectItem value="Boli respiratorii cronice">Boli respiratorii cronice</SelectItem>
                        <SelectItem value="Boli cronice ficat">Boli cronice ficat</SelectItem>
                        <SelectItem value="Tulburari mintale cronice">Tulburări mintale cronice</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex justify-end gap-3 border-t border-slate-100 pt-6">
                    <Button type="button" variant="outline" onClick={() => setSectiuneActiva('pacienti')}>
                      Anulează
                    </Button>
                    <Button type="submit">Salvează Pacientul</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* --- ZONA 3: MODULUL DE REMINDERE --- */}
          {sectiuneActiva === 'remindere' && (
            <div className="mx-auto max-w-4xl">
              {modReminder === 'meniu' && (
                <>
                  <div className="mb-8 flex flex-col items-center gap-2 text-center">
                    <Bell className="size-6 text-primary" />
                    <h3 className="text-2xl font-bold text-slate-800">Remindere</h3>
                    <p className="text-slate-500">Alegeți metoda de alocare a procedurilor</p>
                  </div>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <Card
                      role="button"
                      tabIndex={0}
                      onClick={() => setModReminder('individual')}
                      className="cursor-pointer border-slate-200 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <CardContent>
                        <div className="mb-6 flex size-14 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <User className="size-6" />
                        </div>
                        <h4 className="mb-2 text-xl font-bold text-slate-800">Pacient Individual</h4>
                        <p className="text-sm text-slate-500">Programați un control, analize sau un tratament medicamentos zilnic pentru un pacient specific.</p>
                      </CardContent>
                    </Card>
                    <Card
                      role="button"
                      tabIndex={0}
                      onClick={() => setModReminder('bulk')}
                      className="cursor-pointer border-slate-200 shadow-sm transition-shadow hover:shadow-md"
                    >
                      <CardContent>
                        <div className="mb-6 flex size-14 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                          <Users className="size-6" />
                        </div>
                        <h4 className="mb-2 text-xl font-bold text-slate-800">Pacienți multipli dintr-o categorie</h4>
                        <p className="text-sm text-slate-500">Alocați proceduri simultan pacienților filtrând după vârstă, sex și afecțiune cronică.</p>
                      </CardContent>
                    </Card>
                  </div>
                </>
              )}

              {modReminder !== 'meniu' && (
                <Card className="border-slate-200 shadow-sm">
                  <CardHeader className="flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-lg font-semibold text-slate-900">
                      {modReminder === 'individual' ? 'Programare Procedură Individuală' : 'Alocare Proceduri în Masă (Filtre)'}
                    </CardTitle>
                    <Button variant="ghost" onClick={() => setModReminder('meniu')}>
                      <ArrowLeft className="size-4" />
                      Înapoi
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <form className="space-y-6" onSubmit={gestioneazaSalvareReminder}>

                      {/* SCENARIUL INDIVIDUAL */}
                      {modReminder === 'individual' && (
                        <div className="space-y-1.5">
                          <Label htmlFor="idPacientSelectat">Selectați Pacientul</Label>
                          <Select required name="idPacientSelectat" value={idPacientSelectat} onValueChange={setIdPacientSelectat}>
                            <SelectTrigger id="idPacientSelectat" className="w-full">
                              <SelectValue placeholder="Alegeți un pacient..." />
                            </SelectTrigger>
                            <SelectContent>
                              {pacienti.map(p => (
                                <SelectItem key={p.id} value={String(p.id)}>{p.nume} {p.prenume} (Boală: {p.boala_cronica})</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {/* SCENARIUL BULK (FILTRE) */}
                      {modReminder === 'bulk' && (
                        <div className="space-y-4 rounded-lg border border-slate-200 bg-slate-50 p-6">
                          <h4 className="mb-2 border-b pb-2 font-bold text-slate-700">Criterii de Filtrare a Pacienților</h4>

                          <div className="space-y-1.5">
                            <Label htmlFor="boalaSelectataBulk">Boală Cronică</Label>
                            <Select value={boalaSelectataBulk || 'orice'} onValueChange={(v) => setBoalaSelectataBulk(v === 'orice' ? '' : v)}>
                              <SelectTrigger id="boalaSelectataBulk" className="w-full">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="orice">Orice boală / Indiferent</SelectItem>
                                <SelectItem value="Diabet">Diabet</SelectItem>
                                <SelectItem value="Cardiovasculara">Afecțiuni Cardiovasculare</SelectItem>
                                <SelectItem value="Respiratorie">Afecțiuni Respiratorii</SelectItem>
                                <SelectItem value="Autoimuna">Afecțiuni Autoimune</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                              <Label htmlFor="sexBulk">Sex</Label>
                              <Select value={sexBulk || 'orice'} onValueChange={(v) => setSexBulk(v === 'orice' ? '' : v)}>
                                <SelectTrigger id="sexBulk" className="w-full">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="orice">Orice sex</SelectItem>
                                  <SelectItem value="Masculin">Masculin</SelectItem>
                                  <SelectItem value="Feminin">Feminin</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor="varstaMinimaBulk">Vârstă Minimă</Label>
                              <Input id="varstaMinimaBulk" type="number" min="0" placeholder="Ex: 40" value={varstaMinimaBulk} onChange={e => setVarstaMinimaBulk(e.target.value)} />
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor="varstaMaximaBulk">Vârstă Maximă</Label>
                              <Input id="varstaMaximaBulk" type="number" min="0" placeholder="Ex: 65" value={varstaMaximaBulk} onChange={e => setVarstaMaximaBulk(e.target.value)} />
                            </div>
                          </div>
                        </div>
                      )}

                      <Separator />

                      {/* COMUN: DATELE PROCEDURII */}
                      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="tipProcedura">Tipul Procedurii</Label>
                          <Select value={tipProcedura} onValueChange={setTipProcedura}>
                            <SelectTrigger id="tipProcedura" className="w-full">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="control">Control Medical</SelectItem>
                              <SelectItem value="analiza">Set Analize Medicale</SelectItem>
                              {modReminder === 'individual' && <SelectItem value="prescriptie">Tratament / Prescripție</SelectItem>}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="dataProgramare" className="flex items-center gap-1.5">
                            <Clock className="size-3.5" />
                            {tipProcedura === 'prescriptie' ? 'Data începerii tratamentului' : 'Data programată'}
                          </Label>
                          <Input id="dataProgramare" type="date" required value={dataProgramare} onChange={e => setDataProgramare(e.target.value)} />
                        </div>
                      </div>

                      {tipProcedura !== 'prescriptie' && (
                        <div className="space-y-1.5">
                          <Label htmlFor="detaliiProcedura">
                            {tipProcedura === 'control' ? 'Specialitatea Controlului' : 'Analize Necesare (ex: Glicemie)'}
                          </Label>
                          <Input id="detaliiProcedura" type="text" required value={detaliiProcedura} onChange={e => setDetaliiProcedura(e.target.value)} />
                        </div>
                      )}

                      {tipProcedura === 'prescriptie' && (
                        <div className="space-y-4 rounded-lg border border-primary/20 bg-primary/5 p-6">
                          <h4 className="border-b border-primary/20 pb-2 font-bold text-slate-800">Detalii Tratament</h4>
                          <div className="space-y-1.5">
                            <Label htmlFor="diagnosticAsociat">Diagnostic asociat</Label>
                            <Input id="diagnosticAsociat" type="text" required value={detaliiProcedura} onChange={e => setDetaliiProcedura(e.target.value)} />
                          </div>
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="space-y-1.5">
                              <Label htmlFor="numeMedicament">Nume Medicament</Label>
                              <Input id="numeMedicament" type="text" required value={numeMedicament} onChange={e => setNumeMedicament(e.target.value)} />
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor="doza">Doza</Label>
                              <Input id="doza" type="text" required value={doza} onChange={e => setDoza(e.target.value)} />
                            </div>
                          </div>
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div className="space-y-1.5">
                              <Label htmlFor="frecventa">Frecvența</Label>
                              <Input id="frecventa" type="text" required value={frecventa} onChange={e => setFrecventa(e.target.value)} />
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor="dataSfarsit">Data finalizării</Label>
                              <Input id="dataSfarsit" type="date" required value={dataSfarsit} onChange={e => setDataSfarsit(e.target.value)} />
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="flex justify-end pt-4">
                        <Button type="submit">Salvează și Activează Remindere</Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </main>
      </div>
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

  if (!pacient) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-500">
        Se încarcă fișa medicală...
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50 font-sans">
      <header className="flex items-center gap-4 border-b border-slate-200 bg-white px-6 py-4">
        <Button variant="outline" onClick={() => navigare('/dashboard')}>
          <ArrowLeft className="size-4" />
          Înapoi la Listă
        </Button>
        <h2 className="text-xl font-semibold text-slate-800">
          Fișă Medicală: {pacient.nume} {pacient.prenume}
        </h2>
      </header>

      <main className="flex-1 overflow-y-auto p-6">
        <Card className="mb-6 border-slate-200 shadow-sm">
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-2xl font-bold text-slate-900">{pacient.nume} {pacient.prenume}</h3>
              <p className="mt-1 text-slate-500">Vârstă: {pacient.varsta} ani • Sex: {pacient.sex}</p>
            </div>
            <div className="text-right">
              <Badge
                className={
                  pacient.boala_cronica === 'Niciuna'
                    ? 'bg-green-100 text-green-700 hover:bg-green-100'
                    : 'bg-amber-100 text-amber-700 hover:bg-amber-100'
                }
              >
                Afecțiune: {pacient.boala_cronica}
              </Badge>
              <p className="mt-2 flex items-center justify-end gap-3 text-sm text-slate-500">
                <span className="flex items-center gap-1"><Phone className="size-3.5" />{pacient.numar_telefon}</span>
                <span className="flex items-center gap-1"><Mail className="size-3.5" />{pacient.email}</span>
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-primary">
                <Pill className="size-4" />
                Tratament Curent
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {tratamentCurent.map(item => (
                <div key={item.id} className="rounded-lg border border-primary/20 bg-primary/5 p-4">
                  <p className="font-semibold text-slate-800">{item.nume_medicament} ({item.doza})</p>
                  <p className="mt-1 text-sm text-slate-500">Frecvență: {item.frecventa}</p>
                </div>
              ))}
              {tratamentCurent.length === 0 && <p className="text-sm text-slate-400">Niciun tratament prescris în prezent.</p>}
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-amber-600">
                <Calendar className="size-4" />
                Programări Viitoare
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {programariViitoare.map(item => (
                <div key={item.id} className="rounded-lg border border-slate-100 p-4">
                  <p className="font-semibold text-slate-800">{item.tip_procedura} ({item.specialitate || item.analize_necesare})</p>
                  <p className="mt-1 text-sm font-medium text-amber-600">{item.data_programata}</p>
                </div>
              ))}
              {programariViitoare.length === 0 && <p className="text-sm text-slate-400">Nicio programare viitoare.</p>}
            </CardContent>
          </Card>

          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-slate-600">
                <History className="size-4" />
                Istoric Medical
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {istoricMedical.map(item => (
                <div key={item.id} className="rounded-lg border border-slate-100 bg-slate-50 p-4 opacity-80">
                  <p className="font-semibold text-slate-700">{item.tip_procedura}</p>
                  <p className="mt-1 text-sm text-slate-500">Data: {item.data_programata}</p>
                </div>
              ))}
              {istoricMedical.length === 0 && <p className="text-sm text-slate-400">Nicio înregistrare în istoric.</p>}
            </CardContent>
          </Card>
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