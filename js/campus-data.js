/**
 * Presidency University (Itgalpur, Rajanakunte, Bengaluru)
 * Campus Vertices (V01-V34), Block Codes, GPS Coordinates & Edge Distances (meters).
 *
 * Sources:
 * - GPS coordinates: sirida20/PresidencyUniversity-CampusNavHelper (database.sql)
 * - Block letters & paths: Jayasimha-k/Presidency_university_campus_guide
 * - Schematic layout: Campus Map Signboard (145° SSW-up)
 */

export const MAP_SCALE_METERS_PER_PX = 0.59;

export const BASE_NODES = [
  { id: 'entrance', code: 'V01', block: 'Gate 1', bx: 397, by: 1052, x: 397, y: 1052, name: 'UNIVERSITY ENTRANCE', lat: 13.171742, lon: 77.536218, note: 'Main Entry (OSM Gate) · Student ID Checkpoint' },
  { id: 'parking', code: 'V02', block: 'Parking', bx: 460, by: 1006, x: 460, y: 1006, name: 'PARKING AREA', lat: 13.171380, lon: 77.536520, note: 'Student 2-Wheeler Parking (Near Main Gate)' },
  { id: 'hostel', code: 'V03', block: 'Mess', bx: 249, by: 681, x: 249, y: 681, name: 'HOSTEL MESS', lat: 13.169494, lon: 77.536236, note: 'Dining Hall (OSM Bldg) · Along West Lawn Avenue' },
  { id: 'sports', code: 'V04', block: 'Field', bx: 482, by: 887, x: 482, y: 887, name: 'SPORTS FIELD', lat: 13.170560, lon: 77.534580, note: 'Main Playground & Football Court' },
  { id: 'cricket', code: 'V05', block: 'Nets', bx: 594, by: 686, x: 594, y: 686, name: 'CRICKET PITCH', lat: 13.170080, lon: 77.534250, note: 'Cricket Nets · Adjacent to Sports Courts' },
  { id: 'fountain', code: 'V06', block: 'Hub', bx: 460, by: 595, x: 460, y: 595, name: 'FOUNTAIN', lat: 13.169295, lon: 77.534897, note: 'Central Four-Way Junction Roundabout (OSM Verified)' },
  { id: 'hr', code: 'V07', block: 'Admin-HR', bx: 476, by: 515, x: 476, y: 515, name: 'HR OFFICE', lat: 13.168860, lon: 77.535080, note: 'Central Admin North Wing (Above Fountain Plaza)' },
  { id: 'fee', code: 'V08', block: 'Accounts', bx: 340, by: 506, x: 340, y: 506, name: 'FEE COUNTER', lat: 13.168668, lon: 77.535289, note: 'Central Admin Fee Desk · CCD & Federal Bank ATM (OSM)' },
  { id: 'transport', code: 'V09', block: 'Transp.', bx: 320, by: 531, x: 320, y: 531, name: 'TRANSPORT OFFICE', lat: 13.168590, lon: 77.535680, note: 'Shuttle & University Bus Desk' },
  { id: 'medical', code: 'V10', block: 'Med', bx: 295, by: 506, x: 295, y: 506, name: 'MEDICAL', lat: 13.168450, lon: 77.535620, note: 'Campus Medical Room' },
  { id: 'coe', code: 'V11', block: 'COE', bx: 427, by: 472, x: 427, y: 472, name: 'CONTROLLER OF EXAMINATION', lat: 13.168540, lon: 77.535120, note: 'Examination Cell · Central Admin Block' },
  { id: 'dsa', code: 'V12', block: 'DSA', bx: 395, by: 457, x: 395, y: 457, name: 'DSA', lat: 13.168260, lon: 77.535480, note: 'Department of Student Affairs' },
  { id: 'cafeteria', code: 'V13', block: 'Food Ct', bx: 186, by: 523, x: 186, y: 523, name: 'CAFETERIA', lat: 13.168393, lon: 77.536134, note: 'Main Canteen (OSM Verified · 2 Floors + Outdoor)' },
  { id: 'auditorium', code: 'V14', block: 'Audi', bx: 208, by: 504, x: 208, y: 504, name: 'AUDITORIUM', lat: 13.168240, lon: 77.536320, note: 'Main Auditorium (1F above Cafeteria)' },
  { id: 'management', code: 'V15', block: 'M Block', bx: 278, by: 470, x: 278, y: 457, name: 'SCHOOL OF MANAGEMENT', lat: 13.168114, lon: 77.536561, note: 'M Block (OSM Verified) · 1st Floor Library · 4 Floors & Lift' },
  { id: 'registrar', code: 'V16', block: 'D-Reg', bx: 489, by: 488, x: 489, y: 476, name: 'OFFICE OF THE REGISTRAR', lat: 13.168950, lon: 77.534420, note: 'HR-2 Admin Annex (Near Central Spine)' },
  { id: 'admission', code: 'V17', block: 'D-Front', bx: 569, by: 518, x: 569, y: 518, name: 'ADMISSION OFFICE', lat: 13.169155, lon: 77.534019, note: 'Front Office near H & D Blocks (OSM Verified)' },
  { id: 'design', code: 'V18', block: 'UB', bx: 606, by: 244, x: 606, y: 240, name: 'SCHOOL OF DESIGN', lat: 13.166420, lon: 77.533350, note: 'University Block (UB) · Design & Prototyping Studios' },
  { id: 'commerce', code: 'V19', block: 'C/Com', bx: 528, by: 513, x: 528, y: 502, name: 'SCHOOL OF COMMERCE', lat: 13.168340, lon: 77.534620, note: 'Commerce Academic Wing (Beside HR & Admission)' },
  { id: 'engineering', code: 'V20', block: 'SoE', bx: 632, by: 484, x: 632, y: 473, name: 'SCHOOL OF ENGINEERING', lat: 13.167878, lon: 77.533513, note: 'School of Engineering Main Wing (D/E/F/H/J Courtyard)' },
  { id: 'media', code: 'V21', block: 'Media', bx: 618, by: 407, x: 618, y: 396, name: 'SCHOOL OF MEDIA STUDIES', lat: 13.167360, lon: 77.533820, note: 'Media Studios, Editing & Podcast Wing' },
  { id: 'law', code: 'V22', block: 'Law', bx: 616, by: 336, x: 616, y: 336, name: 'SCHOOL OF LAW', lat: 13.166897, lon: 77.533179, note: 'Law Wing (OSM Verified) · Moot Court (Lib in M-1F / E-2F / S-5F)' },

  // Restored Missing Blocks (Aligned 1:1 with 3D Blender Campus Model)
  { id: 'dblock', code: 'V24', block: 'D Block', bx: 681, by: 560, x: 681, y: 550, name: 'D BLOCK (NVIDIA LABS)', missing: true, lat: 13.169020, lon: 77.533620, note: 'Restored · NVIDIA DGL01-03, Stationery (GF), Registrar Nearby' },
  { id: 'eblock', code: 'V25', block: 'E Block', bx: 682, by: 498, x: 682, y: 488, name: 'E BLOCK (CRDI & MECH LABS)', missing: true, lat: 13.168480, lon: 77.533650, note: 'Restored · Seminar Halls 3-4, Law Lib (2F), CRDI (4F)' },
  { id: 'fblock', code: 'V26', block: 'F Block', bx: 682, by: 433, x: 682, y: 423, name: 'F BLOCK (ECE DEPT)', missing: true, lat: 13.168020, lon: 77.533780, note: 'Restored · Electronics Dept & Seminar Halls 1-2' },
  { id: 'lblock', code: 'V27', block: 'L Block', bx: 683, by: 366, x: 683, y: 357, name: 'L BLOCK (GYM & HOD)', missing: true, lat: 13.167520, lon: 77.533850, note: 'Restored · HOD Cabins (2F), Gym (5F), Mini Audi, Hatti Kaapi' },
  { id: 'hblock', code: 'V28', block: 'H Block', bx: 574, by: 487, x: 574, y: 476, name: 'H BLOCK', missing: true, lat: 13.168350, lon: 77.534050, note: 'Restored · H Block Engineering Academic Wing (4 Floors)' },
  { id: 'jblock', code: 'V36', block: 'J Block', bx: 600, by: 451, x: 600, y: 441, name: 'J BLOCK', missing: true, lat: 13.168050, lon: 77.534120, note: 'Restored · J Block Engineering Academic Wing (4 Floors)' },
  { id: 'kblock', code: 'V37', block: 'K Block', bx: 560, by: 431, x: 560, y: 421, name: 'K BLOCK', missing: true, lat: 13.167850, lon: 77.534250, note: 'Restored · K Block Engineering Academic Wing (4 Floors)' },
  { id: 'npqru', code: 'V29', block: 'N·P·Q·R·U', bx: 582, by: 300, x: 582, y: 295, name: 'N/P/Q/R/U ENG. BLOCKS', missing: true, lat: 13.166580, lon: 77.534620, note: 'Restored · N, P, Q, R & U Academic Blocks (East Wing)' },
  { id: 'sblock', code: 'V30', block: 'S Block', bx: 646, by: 306, x: 646, y: 297, name: 'S BLOCK (MAKER SPACE)', missing: true, lat: 13.166280, lon: 77.534180, note: 'Restored · 6F Faculty Cabins, Law Lib (5F), Build Club' },
  { id: 'library', code: 'V31', block: 'M Block 1F', bx: 338, by: 465, x: 338, y: 457, name: 'LIBRARY (M BLOCK 1F)', missing: true, lat: 13.168080, lon: 77.536420, note: 'Located on M Block 1st Floor · Central & Technical Library' },
  { id: 'courts', code: 'V32', block: 'Courts', bx: 683, by: 686, x: 683, y: 686, name: 'SPORTS COURTS (BB/VB/KB)', missing: true, lat: 13.169873, lon: 77.533873, note: 'OSM University Pitch · Basketball, Volleyball & Kabaddi' },
  { id: 'foodhub', code: 'V33', block: 'Food Hub', bx: 548, by: 392, x: 548, y: 392, name: 'UDAYA UPAHAR / FOOD STALLS', missing: true, lat: 13.167680, lon: 77.534210, note: 'Restored · Udaya Upahar, Cafe Taj Delight, Lassi & Momo Stalls' },
  { id: 'facparking', code: 'V34', block: 'Fac. Pkg', bx: 232, by: 755, x: 232, y: 755, name: 'FACULTY & STAFF PARKING', missing: true, lat: 13.170050, lon: 77.536180, note: 'Restored · 4W & 2W Faculty Parking along West Avenue' },
  { id: 'dominos', code: 'V35', block: 'Domino\'s', bx: 238, by: 523, x: 238, y: 523, name: 'DOMINO\'S PIZZA', missing: true, lat: 13.168420, lon: 77.536020, note: 'Google Maps Satellite · Near Cafeteria & Management Block' },
  { id: 'mainlawn', code: 'V38', block: 'Main Lawn', bx: 338, by: 850, x: 338, y: 850, name: 'MAIN LAWN', lat: 13.170420, lon: 77.535420, note: 'Walkable Central Lawn · Shortcut between Main Gate, Hostel, Auditorium & Fountain' }
];

// Weighted undirected edges in meters (calibrated from GPS Haversine + 3D GLB road topology)
export const BASE_EDGES = [
  ['entrance', 'parking', 55, 'GPS'],
  ['entrance', 'facparking', 185, 'Calibrated'],
  ['entrance', 'sports', 145, 'GPS'],
  ['entrance', 'fountain', 275, 'Calibrated'],
  ['parking', 'sports', 95, 'Calibrated'],
  ['entrance', 'mainlawn', 135, 'Lawn Footpath'],
  ['mainlawn', 'parking', 115, 'Lawn Edge'],
  ['mainlawn', 'sports', 90, 'Lawn Crossing'],
  ['mainlawn', 'facparking', 85, 'Lawn West Path'],
  ['mainlawn', 'hostel', 120, 'Lawn North Path'],
  ['mainlawn', 'fountain', 165, 'Lawn Footpath'],
  ['mainlawn', 'auditorium', 260, 'Lawn–Plaza Way'],
  ['hostel', 'auditorium', 145, 'Hostel–Audi Path'],
  ['facparking', 'hostel', 65, 'Calibrated'],
  ['hostel', 'fountain', 145, 'Calibrated'],
  ['hostel', 'cafeteria', 120, 'GPS'],
  ['sports', 'cricket', 135, 'GPS'],
  ['sports', 'fountain', 165, 'Calibrated'],
  ['cricket', 'fountain', 120, 'Calibrated'],
  ['cricket', 'courts', 45, 'GPS'],
  ['courts', 'dblock', 110, 'Calibrated'],
  ['cricket', 'dblock', 135, 'Calibrated'],
  ['fountain', 'hr', 75, 'Calibrated'],
  ['fountain', 'fee', 90, 'Calibrated'],
  ['fountain', 'transport', 90, 'Calibrated'],
  ['fountain', 'admission', 145, 'Calibrated'],
  ['hr', 'registrar', 60, 'Calibrated'],
  ['hr', 'coe', 55, 'Calibrated'],
  ['hr', 'commerce', 65, 'Calibrated'],
  ['coe', 'fee', 65, 'Calibrated'],
  ['coe', 'dsa', 45, 'Calibrated'],
  ['fee', 'transport', 40, 'Calibrated'],
  ['fee', 'medical', 45, 'Calibrated'],
  ['medical', 'transport', 40, 'Calibrated'],
  ['medical', 'dsa', 65, 'Calibrated'],
  ['transport', 'management', 85, 'Direct Road'],
  ['medical', 'management', 95, 'Direct Road'],
  ['dsa', 'library', 75, 'Connecting Way'],
  ['dsa', 'management', 75, 'Connecting Way'],
  ['library', 'management', 25, 'M-1F'],
  ['medical', 'dominos', 55, 'Calibrated'],
  ['dominos', 'auditorium', 25, 'Satellite'],
  ['dominos', 'management', 50, 'Satellite'],
  ['cafeteria', 'auditorium', 25, 'GPS'],
  ['cafeteria', 'dominos', 30, 'Satellite'],
  ['auditorium', 'management', 60, 'GPS'],
  ['auditorium', 'fountain', 160, 'Front Plaza Ave'],
  ['commerce', 'registrar', 70, 'Calibrated'],
  ['commerce', 'admission', 75, 'Calibrated'],
  ['commerce', 'hblock', 75, 'Courtyard Way'],
  ['fountain', 'commerce', 105, 'Plaza Way'],
  ['fountain', 'coe', 110, 'Plaza Way'],
  ['coe', 'registrar', 60, 'Direct Walkway'],
  ['registrar', 'admission', 140, 'Direct Walkway'],
  ['registrar', 'hblock', 112, 'Direct Walkway'],
  ['fee', 'dsa', 50, 'Direct Walkway'],
  ['medical', 'auditorium', 55, 'Direct Walkway'],
  ['admission', 'dblock', 105, 'Calibrated'],
  ['admission', 'hblock', 45, 'Calibrated'],
  ['admission', 'engineering', 75, 'Courtyard Crossing'],
  ['dblock', 'eblock', 45, 'Calibrated'],
  ['dblock', 'engineering', 80, 'Calibrated'],
  ['eblock', 'fblock', 45, 'Calibrated'],
  ['eblock', 'engineering', 38, 'Calibrated'],
  ['eblock', 'jblock', 75, 'Courtyard Crossing'],
  ['fblock', 'lblock', 45, 'Calibrated'],
  ['fblock', 'engineering', 45, 'Calibrated'],
  ['fblock', 'jblock', 68, 'Courtyard Crossing'],
  ['fblock', 'media', 50, 'Calibrated'],
  ['engineering', 'hblock', 50, 'Calibrated'],
  ['hblock', 'jblock', 28, 'Calibrated'],
  ['jblock', 'engineering', 38, 'Calibrated'],
  ['jblock', 'kblock', 28, 'Calibrated'],
  ['jblock', 'foodhub', 45, 'Courtyard Way'],
  ['jblock', 'media', 35, 'Calibrated'],
  ['kblock', 'hblock', 35, 'Calibrated'],
  ['kblock', 'foodhub', 25, 'Calibrated'],
  ['kblock', 'media', 40, 'Calibrated'],
  ['commerce', 'foodhub', 75, 'Calibrated'],
  ['foodhub', 'npqru', 65, 'Calibrated'],
  ['media', 'law', 42, 'Courtyard Way'],
  ['media', 'lblock', 48, 'Courtyard Way'],
  ['media', 'npqru', 65, 'Calibrated'],
  ['lblock', 'sblock', 50, 'Calibrated'],
  ['lblock', 'law', 50, 'Calibrated'],
  ['law', 'foodhub', 55, 'Courtyard Way'],
  ['sblock', 'law', 35, 'Calibrated'],
  ['sblock', 'npqru', 48, 'Calibrated'],
  ['law', 'npqru', 40, 'Calibrated'],
  ['npqru', 'design', 45, 'Calibrated'],
  ['design', 'sblock', 45, 'Direct Walkway']
];

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
