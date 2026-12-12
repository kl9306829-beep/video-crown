// Video Crown browser client configuration.
// The publishable key is designed for client-side use.
// Never put a Supabase secret/service-role key in this file.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

export const SUPABASE_URL = 'https://zdepcdflzycshchouvrx.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_SI6ibztx_lWo63GZkTptLQ_eWLRSVhe';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
