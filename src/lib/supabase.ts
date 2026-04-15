import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function createSession(anchorLat: number, anchorLng: number, destinationId?: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('navigation_sessions')
    .insert({
      anchor_lat: anchorLat,
      anchor_lng: anchorLng,
      destination_id: destinationId ?? '',
      total_steps: 0,
    })
    .select('id')
    .maybeSingle();

  if (error) {
    console.error('Failed to create session:', error);
    return null;
  }
  return data?.id ?? null;
}

export async function endSession(sessionId: string, totalSteps: number): Promise<void> {
  const { error } = await supabase
    .from('navigation_sessions')
    .update({ end_time: new Date().toISOString(), total_steps: totalSteps })
    .eq('id', sessionId);

  if (error) {
    console.error('Failed to end session:', error);
  }
}

export async function logVisit(sessionId: string, locationName: string): Promise<void> {
  const { error } = await supabase
    .from('visited_locations')
    .insert({ session_id: sessionId, location_name: locationName });

  if (error) {
    console.error('Failed to log visit:', error);
  }
}
