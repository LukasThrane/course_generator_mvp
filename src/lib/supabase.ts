import { createClient } from "@supabase/supabase-js";

// Used only for Supabase Storage (audio file uploads)
export function createStorageClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!
  );
}
