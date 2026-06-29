// Supabase client initialization removed to prevent exposing secret keys.
// Use process.env.SUPABASE_SERVICE_ROLE_KEY if database interaction is required.

async function fixPolicies() {
  // We need to add INSERT policies for staff_profiles
  // The service role key bypasses RLS, so we use it to run SQL via pg functions
  // Since we can't run raw SQL easily, let's use the approach of creating a temp function

  // First, let's try using the built-in pg_catalog approach
  const queries = [
    // Allow authenticated users to insert their own staff profile
    `CREATE POLICY IF NOT EXISTS "Users can insert their own staff profile" 
     ON staff_profiles FOR INSERT TO authenticated 
     WITH CHECK ((SELECT auth.uid()) = user_id)`,
    // Allow authenticated users to insert patients
    `CREATE POLICY IF NOT EXISTS "Authenticated users can insert patients" 
     ON patients FOR INSERT TO authenticated 
     WITH CHECK (true)`,
    // Allow authenticated users to insert medical records
    `CREATE POLICY IF NOT EXISTS "Authenticated users can insert medical records" 
     ON medical_records FOR INSERT TO authenticated 
     WITH CHECK (true)`,
    // Allow authenticated users to insert vitals
    `CREATE POLICY IF NOT EXISTS "Authenticated users can insert vitals" 
     ON vitals FOR INSERT TO authenticated 
     WITH CHECK (true)`,
    // Allow authenticated users to insert allergies
    `CREATE POLICY IF NOT EXISTS "Authenticated users can insert allergies" 
     ON allergies FOR INSERT TO authenticated 
     WITH CHECK (true)`,
    // Allow authenticated users to insert appointments
    `CREATE POLICY IF NOT EXISTS "Authenticated users can insert appointments" 
     ON appointments FOR INSERT TO authenticated 
     WITH CHECK (true)`,
  ];

  console.log('SQL to run in Supabase SQL Editor:');
  console.log('='.repeat(60));
  queries.forEach(q => console.log(q + ';\n'));
}

fixPolicies();
