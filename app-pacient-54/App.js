import './global.css';
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';

const IP_LAPTOP = '10.162.212.47';
const api = axios.create({
  baseURL: `http://${IP_LAPTOP}:8000`
});

const Tab = createBottomTabNavigator();

const getAuthHeader = async () => {
  const token = await SecureStore.getItemAsync('token_pacient');
  return { headers: { Authorization: `Bearer ${token}` } };
};

function EcranAcasa() {
  const [dateMedicale, setDateMedicale] = useState({ viitor: [], medicamente: [] });
  const [seIncarca, setSeIncarca] = useState(true);

  useEffect(() => {
    const incarcaDate = async () => {
      try {
        const config = await getAuthHeader();
        const raspuns = await api.get('/pacienti/me/istoric', config);
        setDateMedicale(raspuns.data);
      } catch (err) {
        console.log(err);
      } finally {
        setSeIncarca(false);
      }
    };
    incarcaDate();
  }, []);

  if (seIncarca) return <View style={styles.centerContainer}><ActivityIndicator size="large" color="#2563eb" /></View>;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>📅 Programări Viitoare</Text>
      {dateMedicale.viitor.length === 0 ? (
        <Text style={styles.emptyText}>Nu ai nicio programare viitoare.</Text>
      ) : (
        dateMedicale.viitor.map((item) => (
          <View key={item.id} style={styles.cardInfo}>
            <Text style={styles.cardTitle}>{item.tip_procedura}</Text>
            <Text style={styles.cardText}>{item.detalii}</Text>
            <Text style={styles.dateText}>{item.data_programata}</Text>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>💊 Tratament Curent</Text>
      {dateMedicale.medicamente.length === 0 ? (
        <Text style={styles.emptyText}>Nu ai niciun tratament activ.</Text>
      ) : (
        dateMedicale.medicamente.map((item) => (
          <View key={item.id} style={styles.cardInfo}>
            <Text style={styles.cardTitle}>{item.nume_medicament}</Text>
            <Text style={styles.cardText}>Doza: {item.doza}</Text>
            <Text style={styles.cardText}>Frecvența: {item.frecventa}</Text>
            {item.diagnostic ? <Text style={styles.cardText}>Diagnostic: {item.diagnostic}</Text> : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

function EcranIstoric() {
  const [istoric, setIstoric] = useState([]);
  const [seIncarca, setSeIncarca] = useState(true);

  useEffect(() => {
    const incarcaIstoric = async () => {
      try {
        const config = await getAuthHeader();
        const raspuns = await api.get('/pacienti/me/istoric', config);
        setIstoric(raspuns.data.trecut);
      } catch (err) {
        console.log(err);
      } finally {
        setSeIncarca(false);
      }
    };
    incarcaIstoric();
  }, []);

  if (seIncarca) return <View style={styles.centerContainer}><ActivityIndicator size="large" color="#2563eb" /></View>;

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.sectionTitle}>⏳ Istoric Medical</Text>
      {istoric.length === 0 ? (
        <Text style={styles.emptyText}>Nu există înregistrări în istoric.</Text>
      ) : (
        istoric.map((item) => (
          <View key={item.id} style={[styles.cardInfo, { opacity: 0.8 }]}>
            <Text style={styles.cardTitle}>{item.tip_procedura}</Text>
            <Text style={styles.cardText}>{item.detalii}</Text>
            <Text style={styles.dateText}>{item.data_programata}</Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

function EcranProfil({ setToken }) {
  const handleDeconectare = async () => {
    await SecureStore.deleteItemAsync('token_pacient');
    setToken(null);
  };

  return (
    <View style={styles.centerContainer}>
      <Text style={styles.appLogo}>MedGest</Text>
      <Text style={styles.subtitle}>Sănătatea ta în siguranță</Text>
      <TouchableOpacity style={styles.logoutButton} onPress={handleDeconectare}>
        <Text style={styles.logoutButtonText}>Deconectare</Text>
      </TouchableOpacity>
    </View>
  );
}

function AplicatiaPrincipala({ setToken }) {
  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: '#2563eb', headerTitleAlign: 'center' }}>
      <Tab.Screen name="Acasă" component={EcranAcasa} options={{ tabBarIcon: () => <Text>🏠</Text>, title: 'Tratamente' }} />
      <Tab.Screen name="Istoric" component={EcranIstoric} options={{ tabBarIcon: () => <Text>⏳</Text> }} />
      <Tab.Screen name="Profil" options={{ tabBarIcon: () => <Text>👤</Text> }}>
        {(props) => <EcranProfil {...props} setToken={setToken} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

function EcranLogin({ setToken }) {
  const [email, setEmail] = useState('');
  const [parola, setParola] = useState('');
  const [seIncarca, setSeIncarca] = useState(false);

  const gestioneazaAutentificarea = async () => {
    if (!email || !parola) return Alert.alert('Eroare', 'Completează toate câmpurile!');
    
    setSeIncarca(true);
    try {
      const dateFormular = `username=${encodeURIComponent(email)}&password=${encodeURIComponent(parola)}`;
      
      const raspuns = await api.post('/auth/login', dateFormular, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

      await SecureStore.setItemAsync('token_pacient', raspuns.data.access_token);
      setToken(raspuns.data.access_token); 
      
    } catch (err) {
      Alert.alert('Eroare', 'Email sau parolă incorectă!');
    } finally {
      setSeIncarca(false);
    }
  };

  return (
    <View style={styles.loginContainer}>
      <Text style={styles.appLogo}>MedGest</Text>
      <Text style={styles.subtitle}>Portal Pacient</Text>

      <View style={styles.formContainer}>
        <Text style={styles.label}>Adresă de Email</Text>
        <TextInput style={styles.input} placeholder="ex: pacient@email.com" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
        <Text style={styles.label}>Parolă</Text>
        <TextInput style={styles.input} placeholder="********" secureTextEntry value={parola} onChangeText={setParola} />
        <TouchableOpacity style={styles.loginButton} onPress={gestioneazaAutentificarea} disabled={seIncarca}>
          {seIncarca ? <ActivityIndicator color="#fff" /> : <Text style={styles.loginButtonText}>Autentificare</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function App() {
  const [token, setToken] = useState(null);
  const [verificareGata, setVerificareGata] = useState(false);

  useEffect(() => {
    const verificaToken = async () => {
      const tokenSalvat = await SecureStore.getItemAsync('token_pacient');
      if (tokenSalvat) setToken(tokenSalvat);
      setVerificareGata(true);
    };
    verificaToken();
  }, []);

  if (!verificareGata) return <View style={styles.centerContainer}><ActivityIndicator size="large" color="#2563eb" /></View>;

  return (
    <View className="flex-1 bg-slate-50 text-primary">
      <NavigationContainer>
        {token ? <AplicatiaPrincipala setToken={setToken} /> : <EcranLogin setToken={setToken} />}
      </NavigationContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 12, marginTop: 8 },
  emptyText: { fontSize: 15, color: '#94a3b8', fontStyle: 'italic', marginBottom: 20 },
  
  cardInfo: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 2, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#2563eb', marginBottom: 4 },
  cardText: { fontSize: 14, color: '#475569', marginBottom: 4 },
  dateText: { fontSize: 13, color: '#b45309', fontWeight: 'bold', marginTop: 4 },

  title: { fontSize: 24, fontWeight: 'bold', color: '#1e293b' },
  subtitle: { fontSize: 16, color: '#64748b', marginTop: 8, textAlign: 'center' },
  loginContainer: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#f8fafc' },
  appLogo: { fontSize: 40, fontWeight: 'bold', color: '#2563eb', textAlign: 'center' },
  formContainer: { marginTop: 40, backgroundColor: '#fff', padding: 24, borderRadius: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 15, elevation: 2 },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: '#f1f5f9', padding: 14, borderRadius: 10, fontSize: 16, color: '#1e293b' },
  loginButton: { backgroundColor: '#2563eb', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 32 },
  loginButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  logoutButton: { marginTop: 32, backgroundColor: '#fee2e2', paddingHorizontal: 32, paddingVertical: 14, borderRadius: 10 },
  logoutButtonText: { color: '#ef4444', fontWeight: 'bold', fontSize: 16 }
});
