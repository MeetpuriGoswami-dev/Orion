import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing Supabase credentials");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function clearDatabase() {
  console.log("Clearing database...");
  const tables = ["relationships", "document_skills", "timeline_insights", "skills", "documents"];
  for (const table of tables) {
    console.log(`Deleting all rows from ${table}...`);
    const { error } = await supabase.from(table).delete().neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) {
      console.error(`Error deleting ${table}:`, error.message);
    } else {
      console.log(`Successfully cleared ${table}`);
    }
  }
  console.log("Database cleared successfully!");
}

clearDatabase();
