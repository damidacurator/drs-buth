-- ============================================================
-- DRS-BUTH: Digital Record System — Full Database Schema
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)
-- ============================================================

-- ============================================================
-- 1. STAFF PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS staff_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'doctor', 'nurse', 'receptionist', 'lab_technician')),
  department TEXT,
  phone TEXT,
  staff_id_number TEXT,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE staff_profiles ENABLE ROW LEVEL SECURITY;

-- Staff can read all staff profiles
CREATE POLICY "Authenticated users can view staff profiles"
  ON staff_profiles FOR SELECT
  TO authenticated
  USING (true);

-- Staff can update their own profile
CREATE POLICY "Users can update their own staff profile"
  ON staff_profiles FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Authenticated users can insert their own staff profile
CREATE POLICY "Users can insert their own staff profile"
  ON staff_profiles FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- ============================================================
-- 2. PATIENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender TEXT CHECK (gender IN ('male', 'female', 'other')),
  blood_group TEXT,
  genotype TEXT,
  marital_status TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  occupation TEXT,
  religion TEXT,
  nationality TEXT DEFAULT 'Nigerian',
  state_of_origin TEXT,
  lga TEXT,
  next_of_kin_name TEXT,
  next_of_kin_phone TEXT,
  next_of_kin_relationship TEXT,
  photo_url TEXT,
  hospital_number TEXT UNIQUE NOT NULL,
  registered_by UUID REFERENCES staff_profiles(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view patients"
  ON patients FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert patients"
  ON patients FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update patients"
  ON patients FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- 3. MEDICAL RECORDS
-- ============================================================
CREATE TABLE IF NOT EXISTS medical_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE NOT NULL,
  staff_id UUID REFERENCES staff_profiles(id) NOT NULL,
  record_type TEXT NOT NULL CHECK (record_type IN ('diagnosis', 'prescription', 'lab_result', 'note', 'procedure', 'referral')),
  title TEXT NOT NULL,
  description TEXT,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE medical_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view medical records"
  ON medical_records FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert medical records"
  ON medical_records FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Staff can update their own medical records"
  ON medical_records FOR UPDATE TO authenticated
  USING (staff_id IN (SELECT id FROM staff_profiles WHERE user_id = (SELECT auth.uid())));

-- ============================================================
-- 4. VITALS
-- ============================================================
CREATE TABLE IF NOT EXISTS vitals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE NOT NULL,
  staff_id UUID REFERENCES staff_profiles(id) NOT NULL,
  blood_pressure_systolic INTEGER,
  blood_pressure_diastolic INTEGER,
  heart_rate INTEGER,
  temperature DECIMAL(4,1),
  weight DECIMAL(5,1),
  height DECIMAL(5,1),
  respiratory_rate INTEGER,
  oxygen_saturation DECIMAL(4,1),
  bmi DECIMAL(4,1),
  notes TEXT,
  recorded_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE vitals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view vitals"
  ON vitals FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert vitals"
  ON vitals FOR INSERT TO authenticated WITH CHECK (true);

-- ============================================================
-- 5. ALLERGIES
-- ============================================================
CREATE TABLE IF NOT EXISTS allergies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE NOT NULL,
  allergen TEXT NOT NULL,
  reaction TEXT,
  severity TEXT CHECK (severity IN ('mild', 'moderate', 'severe')),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE allergies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view allergies"
  ON allergies FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert allergies"
  ON allergies FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update allergies"
  ON allergies FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete allergies"
  ON allergies FOR DELETE TO authenticated USING (true);

-- ============================================================
-- 6. APPOINTMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE NOT NULL,
  staff_id UUID REFERENCES staff_profiles(id) NOT NULL,
  appointment_date TIMESTAMPTZ NOT NULL,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
  reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view appointments"
  ON appointments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert appointments"
  ON appointments FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update appointments"
  ON appointments FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- 7. HELPER FUNCTIONS
-- ============================================================

-- Function to auto-generate hospital numbers
CREATE OR REPLACE FUNCTION generate_hospital_number()
RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
  counter INTEGER;
BEGIN
  SELECT COUNT(*) + 1 INTO counter FROM patients;
  new_number := 'BUTH-' || LPAD(counter::TEXT, 6, '0');
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- Function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for patients updated_at
CREATE TRIGGER patients_updated_at
  BEFORE UPDATE ON patients
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Trigger for staff_profiles updated_at
CREATE TRIGGER staff_profiles_updated_at
  BEFORE UPDATE ON staff_profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 8. STORAGE BUCKETS (run these in Storage settings or SQL)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('patient-photos', 'patient-photos', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('medical-attachments', 'medical-attachments', false);

-- Storage policies for patient-photos
-- CREATE POLICY "Authenticated users can upload patient photos"
--   ON storage.objects FOR INSERT TO authenticated
--   WITH CHECK (bucket_id = 'patient-photos');

-- CREATE POLICY "Authenticated users can view patient photos"
--   ON storage.objects FOR SELECT TO authenticated
--   USING (bucket_id = 'patient-photos');

-- Storage policies for medical-attachments
-- CREATE POLICY "Authenticated users can upload medical attachments"
--   ON storage.objects FOR INSERT TO authenticated
--   WITH CHECK (bucket_id = 'medical-attachments');

-- CREATE POLICY "Authenticated users can view medical attachments"
--   ON storage.objects FOR SELECT TO authenticated
--   USING (bucket_id = 'medical-attachments');
