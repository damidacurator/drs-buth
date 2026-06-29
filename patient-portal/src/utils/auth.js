import { supabase } from '../supabase.js';

let currentUser = null;
let currentPatientAccount = null;

export async function getCurrentUser() {
  if (currentUser) return currentUser;
  const { data: { user } } = await supabase.auth.getUser();
  currentUser = user;
  return user;
}

export async function getPatientAccount() {
  if (currentPatientAccount) return currentPatientAccount;
  const user = await getCurrentUser();
  if (!user) return null;
  const { data } = await supabase
    .from('patient_accounts')
    .select('*, patients(*)')
    .eq('user_id', user.id)
    .single();
  currentPatientAccount = data;
  return data;
}

export async function getPatientProfile() {
  const account = await getPatientAccount();
  return account?.patients || null;
}

export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  currentUser = data.user;
  currentPatientAccount = null;
  return data;
}

export async function registerPatient(email, password, patientData) {
  // 1. Sign up
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email, password,
    options: { data: { full_name: `${patientData.first_name} ${patientData.last_name}`, role: 'patient' } },
  });
  if (authError) throw authError;
  if (!authData.user) throw new Error('Registration failed.');

  // 2. Auto-login or verify session
  let sessionUser = authData.user;
  if (!authData.session) {
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) {
      throw new Error('Registration succeeded, but auto-login failed. Please turn OFF "Enable email confirmations" in your Supabase Authentication settings (Authentication -> Providers -> Email).');
    }
    sessionUser = loginData.user;
  }
  
  currentUser = sessionUser;

  // 3. Generate hospital number
  const now = new Date();
  const dp = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
  const rp = Math.random().toString(36).slice(2, 6).toUpperCase();
  const hospitalNumber = `BUTH-${dp}-${rp}`;

  // 4. Create patient record
  const { data: patient, error: patientError } = await supabase.from('patients').insert({
    first_name: patientData.first_name,
    last_name: patientData.last_name,
    date_of_birth: patientData.date_of_birth,
    gender: patientData.gender,
    phone: patientData.phone || null,
    email: email,
    hospital_number: hospitalNumber,
  }).select().single();
  if (patientError) throw patientError;

  // 5. Link account
  const { error: linkError } = await supabase.from('patient_accounts').insert({
    user_id: sessionUser.id,
    patient_id: patient.id,
  });
  if (linkError) throw linkError;

  currentPatientAccount = null;
  return { user: sessionUser, patient };
}

export async function logout() {
  await supabase.auth.signOut();
  currentUser = null;
  currentPatientAccount = null;
}

export async function isAuthenticated() {
  const { data: { session } } = await supabase.auth.getSession();
  return !!session;
}

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') { currentUser = null; currentPatientAccount = null; }
    callback(event, session);
  });
}

export function clearCache() {
  currentUser = null;
  currentPatientAccount = null;
}
