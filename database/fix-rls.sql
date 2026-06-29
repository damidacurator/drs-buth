-- ============================================================
-- DRS-BUTH: COMPLETE DATABASE FIX
-- Run this ONCE in Supabase SQL Editor
-- (Dashboard > SQL Editor > New Query > Paste > Run)
-- ============================================================

-- ==========================================
-- STEP 1: Fix INSERT policies (stop RLS errors)
-- ==========================================

-- Staff profiles: allow users to create their own profile
DROP POLICY IF EXISTS "Admins can insert staff profiles" ON staff_profiles;
DROP POLICY IF EXISTS "Users can insert their own staff profile" ON staff_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON staff_profiles;
CREATE POLICY "Users can insert own profile"
  ON staff_profiles FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Patients
DROP POLICY IF EXISTS "Authenticated users can insert patients" ON patients;
CREATE POLICY "Authenticated users can insert patients"
  ON patients FOR INSERT TO authenticated WITH CHECK (true);

-- Medical records
DROP POLICY IF EXISTS "Authenticated users can insert medical records" ON medical_records;
CREATE POLICY "Authenticated users can insert medical records"
  ON medical_records FOR INSERT TO authenticated WITH CHECK (true);

-- Vitals
DROP POLICY IF EXISTS "Authenticated users can insert vitals" ON vitals;
CREATE POLICY "Authenticated users can insert vitals"
  ON vitals FOR INSERT TO authenticated WITH CHECK (true);

-- Allergies
DROP POLICY IF EXISTS "Authenticated users can insert allergies" ON allergies;
CREATE POLICY "Authenticated users can insert allergies"
  ON allergies FOR INSERT TO authenticated WITH CHECK (true);

-- Appointments
DROP POLICY IF EXISTS "Authenticated users can insert appointments" ON appointments;
CREATE POLICY "Authenticated users can insert appointments"
  ON appointments FOR INSERT TO authenticated WITH CHECK (true);

-- ==========================================
-- STEP 2: Fix UPDATE policies
-- ==========================================
DROP POLICY IF EXISTS "Authenticated users can update patients" ON patients;
CREATE POLICY "Authenticated users can update patients"
  ON patients FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can update records" ON medical_records;
CREATE POLICY "Authenticated users can update records"
  ON medical_records FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can update appointments" ON appointments;
CREATE POLICY "Authenticated users can update appointments"
  ON appointments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- ==========================================
-- STEP 3: Auto-create profile trigger
-- When someone registers, auto-create their staff profile
-- ==========================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.staff_profiles (user_id, full_name, role, department)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'New Staff'),
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'doctor'),
    NEW.raw_user_meta_data ->> 'department'
  );
  RETURN NEW;
EXCEPTION WHEN unique_violation THEN
  -- Profile already exists, skip
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==========================================
-- STEP 4: Confirm all existing emails
-- ==========================================
UPDATE auth.users SET email_confirmed_at = NOW() WHERE email_confirmed_at IS NULL;
