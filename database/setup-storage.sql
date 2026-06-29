-- ============================================================
-- DRS-BUTH: Storage Bucket Setup
-- Run this in your Supabase SQL Editor
-- ============================================================

-- 1. Create the storage buckets (set public = true so getPublicUrl works)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'medical-attachments',
  'medical-attachments',
  true,
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'patient-photos',
  'patient-photos',
  true,
  5242880, -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- 2. Drop existing policies if they exist (prevent conflicts)
DROP POLICY IF EXISTS "Authenticated users can upload medical attachments" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view medical attachments" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete medical attachments" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload patient photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view patient photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete patient photos" ON storage.objects;

-- 3. Create storage policies for medical-attachments

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload medical attachments"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'medical-attachments');

-- Allow anyone to view/download files (bucket is public)
CREATE POLICY "Anyone can view medical attachments"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'medical-attachments');

-- Allow authenticated users to delete their uploads
CREATE POLICY "Authenticated users can delete medical attachments"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'medical-attachments');

-- 4. Create storage policies for patient-photos

CREATE POLICY "Authenticated users can upload patient photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'patient-photos');

CREATE POLICY "Anyone can view patient photos"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'patient-photos');

CREATE POLICY "Authenticated users can delete patient photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'patient-photos');
