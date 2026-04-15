/*
  # Create PCNS Navigation Tables

  ## Purpose
  Stores navigation sessions and visited locations for the Precision Campus Navigation System.

  ## New Tables

  ### navigation_sessions
  - `id` (uuid, PK) - Unique session identifier
  - `user_id` (uuid, FK) - References auth.users, nullable for anonymous use
  - `anchor_lat` (float8) - GPS latitude at punch-in point
  - `anchor_lng` (float8) - GPS longitude at punch-in point
  - `start_time` (timestamptz) - When the session was started
  - `end_time` (timestamptz) - When the session ended, nullable until complete
  - `total_steps` (integer) - Total steps counted during session
  - `destination_id` (text) - ID of the target location, nullable

  ### visited_locations
  - `id` (uuid, PK) - Unique visit record identifier
  - `session_id` (uuid, FK) - References navigation_sessions
  - `location_name` (text) - Human-readable location name
  - `timestamp` (timestamptz) - When location was visited

  ## Security
  - RLS enabled on both tables
  - Anonymous sessions allowed (user_id can be null)
  - Users can only read/write their own sessions via user_id match
  - Public insert allowed for session creation so anonymous users can use the app
*/

CREATE TABLE IF NOT EXISTS navigation_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  anchor_lat float8 NOT NULL DEFAULT 28.5449,
  anchor_lng float8 NOT NULL DEFAULT 77.3392,
  start_time timestamptz NOT NULL DEFAULT now(),
  end_time timestamptz,
  total_steps integer NOT NULL DEFAULT 0,
  destination_id text DEFAULT ''
);

ALTER TABLE navigation_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow insert navigation sessions"
  ON navigation_sessions
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view own sessions"
  ON navigation_sessions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can update own sessions"
  ON navigation_sessions
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS visited_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES navigation_sessions(id) ON DELETE CASCADE,
  location_name text NOT NULL DEFAULT '',
  timestamp timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE visited_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow insert visited locations"
  ON visited_locations
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view own visited locations"
  ON visited_locations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM navigation_sessions ns
      WHERE ns.id = visited_locations.session_id
      AND ns.user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_navigation_sessions_user_id ON navigation_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_visited_locations_session_id ON visited_locations(session_id);
