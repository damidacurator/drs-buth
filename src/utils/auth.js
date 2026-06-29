import { supabase } from '../supabase.js';

let currentUser = null;
let currentStaffProfile = null;

/**
 * Get the current session user
 */
export async function getCurrentUser() {
  if (currentUser) return currentUser;
  const { data: { user } } = await supabase.auth.getUser();
  currentUser = user;
  return user;
}

/**
 * Get the staff profile for the current user
 */
export async function getStaffProfile() {
  if (currentStaffProfile) return currentStaffProfile;
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('staff_profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (error) {
    console.error('Error fetching staff profile:', error);
    return null;
  }
  currentStaffProfile = data;
  return data;
}

/**
 * Login with email and password
 */
export async function login(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  currentUser = data.user;
  currentStaffProfile = null;

  // Ensure staff profile exists (self-heal if trigger didn't fire)
  await ensureStaffProfile(data.user);

  return data;
}

/**
 * Register a new staff member and auto-login
 */
export async function registerStaff(email, password, profileData) {
  // Step 1: Sign up the user with metadata
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: profileData.full_name,
        role: profileData.role,
        department: profileData.department || null,
      },
    },
  });

  if (authError) throw authError;
  if (!authData.user) throw new Error('Registration failed. Please try again.');

  // Step 2: Try to auto-login immediately
  // (works if email confirmation is disabled)
  try {
    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!loginError && loginData.user) {
      currentUser = loginData.user;
      currentStaffProfile = null;

      // Step 3: Ensure staff profile exists
      await ensureStaffProfile(loginData.user, profileData);
      return { user: loginData.user, autoLoggedIn: true };
    }
  } catch (e) {
    // Auto-login failed (email confirmation may be required) — that's okay
  }

  // If auto-login didn't work, just ensure profile and return
  await ensureStaffProfile(authData.user, profileData);
  return { user: authData.user, autoLoggedIn: false };
}

/**
 * Ensure a staff profile exists for the given user.
 * Creates one if it doesn't exist (self-healing).
 */
async function ensureStaffProfile(user, profileData) {
  if (!user) return;

  // Check if profile already exists
  const { data: existing } = await supabase
    .from('staff_profiles')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) return; // Profile exists, all good

  // Profile doesn't exist — create it
  const meta = user.user_metadata || {};
  const { error } = await supabase
    .from('staff_profiles')
    .insert({
      user_id: user.id,
      full_name: profileData?.full_name || meta.full_name || user.email.split('@')[0],
      role: profileData?.role || meta.role || 'doctor',
      department: profileData?.department || meta.department || null,
    });

  if (error) {
    // Don't throw — the profile might be created by trigger
    console.warn('Could not create staff profile:', error.message);
  }
}

/**
 * Logout
 */
export async function logout() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  currentUser = null;
  currentStaffProfile = null;
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated() {
  const { data: { session } } = await supabase.auth.getSession();
  return !!session;
}

/**
 * Check if current user is admin
 */
export async function isAdmin() {
  const profile = await getStaffProfile();
  return profile?.role === 'admin';
}

/**
 * Reset password
 */
export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });
  if (error) throw error;
}

/**
 * Listen for auth state changes
 */
export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT') {
      currentUser = null;
      currentStaffProfile = null;
    }
    callback(event, session);
  });
}

/**
 * Clear cached user data (useful on profile updates)
 */
export function clearCache() {
  currentUser = null;
  currentStaffProfile = null;
}
