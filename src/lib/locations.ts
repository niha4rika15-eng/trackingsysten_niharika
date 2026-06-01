export interface EBlockLocation {
  id: string;
  name: string;
  floor: string;
  lat: number;
  lng: number;
  icon: 'flask-conical' | 'presentation' | 'user-cog' | 'coffee';
  description: string;
}

export const E_BLOCK_LOCATIONS: EBlockLocation[] = [
  {
    id: 'csbs-lab',
    name: 'CSBS Lab',
    floor: 'Floor 2',
    lat: 28.54512,
    lng: 77.33905,
    icon: 'flask-conical',
    description: 'Computer Science & Business Systems Laboratory',
  },
  {
    id: 'seminar-hall-201',
    name: 'Seminar Hall 201',
    floor: 'Floor 2',
    lat: 28.54528,
    lng: 77.33920,
    icon: 'presentation',
    description: 'Main seminar hall for department events',
  },
  {
    id: 'hod-office',
    name: 'HOD Office',
    floor: 'Floor 2',
    lat: 28.54504,
    lng: 77.33935,
    icon: 'user-cog',
    description: 'Head of Department — CSBS',
  },
  {
    id: 'cafeteria',
    name: 'Cafeteria',
    floor: 'Ground Floor',
    lat: 28.54490,
    lng: 77.33912,
    icon: 'coffee',
    description: 'Student cafeteria & refreshments',
  },
];

export const AMITY_CENTER: [number, number] = [28.54510, 77.33918];

export const E_BLOCK_BOUNDS: [[number, number], [number, number]] = [
  [28.54475, 77.33890],
  [28.54545, 77.33950],
];
