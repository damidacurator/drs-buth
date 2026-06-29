-- ============================================================
-- DRS-BUTH Patient Portal — Database Migration
-- Run this in Supabase SQL Editor AFTER the main schema.sql
-- ============================================================

-- ============================================================
-- 1. PATIENT ACCOUNTS (links Supabase auth to patients table)
-- ============================================================
CREATE TABLE IF NOT EXISTS patient_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE patient_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view their own account"
  ON patient_accounts FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "Patients can insert their own account"
  ON patient_accounts FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ============================================================
-- 2. SYMPTOM LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS symptom_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE NOT NULL,
  symptoms JSONB NOT NULL DEFAULT '[]'::jsonb,
  description TEXT,
  logged_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE symptom_logs ENABLE ROW LEVEL SECURITY;

-- Patients can view their own symptom logs
CREATE POLICY "Patients can view own symptom logs"
  ON symptom_logs FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT patient_id FROM patient_accounts WHERE user_id = (SELECT auth.uid())
    )
    OR
    EXISTS (SELECT 1 FROM staff_profiles WHERE user_id = (SELECT auth.uid()))
  );

-- Patients can insert their own symptom logs
CREATE POLICY "Patients can insert own symptom logs"
  ON symptom_logs FOR INSERT TO authenticated
  WITH CHECK (
    patient_id IN (
      SELECT patient_id FROM patient_accounts WHERE user_id = (SELECT auth.uid())
    )
  );

-- Patients can delete their own symptom logs
CREATE POLICY "Patients can delete own symptom logs"
  ON symptom_logs FOR DELETE TO authenticated
  USING (
    patient_id IN (
      SELECT patient_id FROM patient_accounts WHERE user_id = (SELECT auth.uid())
    )
  );

-- ============================================================
-- 3. NOTIFICATIONS (for doctor alerts)
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES staff_profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('appointment_request', 'appointment_cancelled', 'general')),
  title TEXT NOT NULL,
  message TEXT,
  data JSONB DEFAULT '{}'::jsonb,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Staff can view their own notifications
CREATE POLICY "Staff can view own notifications"
  ON notifications FOR SELECT TO authenticated
  USING (
    staff_id IN (SELECT id FROM staff_profiles WHERE user_id = (SELECT auth.uid()))
  );

-- Staff can update (mark as read) their own notifications
CREATE POLICY "Staff can update own notifications"
  ON notifications FOR UPDATE TO authenticated
  USING (
    staff_id IN (SELECT id FROM staff_profiles WHERE user_id = (SELECT auth.uid()))
  );

-- Anyone authenticated can insert notifications (patients create appointment requests)
CREATE POLICY "Authenticated users can insert notifications"
  ON notifications FOR INSERT TO authenticated
  WITH CHECK (true);

-- ============================================================
-- 4. MODIFY APPOINTMENTS TABLE
-- ============================================================
-- Add booking_status column for patient-booked appointments
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS booking_status TEXT DEFAULT 'accepted'
  CHECK (booking_status IN ('pending', 'accepted', 'rejected'));

-- Add symptoms text for patient-submitted symptoms with booking
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS symptoms TEXT;

-- Add flag to identify patient-booked appointments
ALTER TABLE appointments ADD COLUMN IF NOT EXISTS booked_by_patient BOOLEAN DEFAULT false;

-- Allow patients to insert appointments
DROP POLICY IF EXISTS "Patients can insert appointments" ON appointments;
CREATE POLICY "Patients can insert appointments"
  ON appointments FOR INSERT TO authenticated
  WITH CHECK (true);

-- Allow patients to view their own appointments
DROP POLICY IF EXISTS "Patients can view own appointments" ON appointments;
CREATE POLICY "Patients can view own appointments"
  ON appointments FOR SELECT TO authenticated
  USING (
    patient_id IN (
      SELECT patient_id FROM patient_accounts WHERE user_id = (SELECT auth.uid())
    )
    OR
    EXISTS (SELECT 1 FROM staff_profiles WHERE user_id = (SELECT auth.uid()))
  );

-- Staff can also view all patients (for availability check)
-- (already covered by existing "Authenticated users can view appointments" policy)

-- ============================================================
-- 5. ALLOW PATIENTS TO VIEW STAFF PROFILES (for doctor selection)
-- ============================================================
-- Existing policy already allows authenticated users to view staff profiles

-- ============================================================
-- 6. ALLOW PATIENTS TO INSERT PATIENTS (for self-registration)
-- ============================================================
-- Existing policy already allows authenticated users to insert patients
