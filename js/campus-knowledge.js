/**
 * Verified Presidency University, Bengaluru Official Knowledge Base
 * Extracted directly from presidencyuniversity.in, library.presidencyuniversity.in,
 * opac.presidencyuniversity.in, apply.presidencyuniversity.in, alumni.presidencyuniversity.in,
 * journal.presidencyuniversity.in, and B.Tech 3rd Year (3CSE09–3CSE11) schedules.
 */

export const KNOWLEDGE_TOPICS = [
  {
    id: 'library',
    title: 'Library & Knowledge Resource Centre',
    keywords: [
      'library', 'libraries', 'lib', 'opac', 'koha', 'dspace', 'knimbus',
      'book', 'books', 'issue', 'return', 'reading hall', 'law library', 'library hours', 'library timing'
    ],
    html: `<strong>Library &amp; Knowledge Resource Centre (LKRC):</strong><br>
      • <strong>Mon – Sat</strong>: <strong>8:30 AM – 6:30 PM</strong> <em>(Book Issue/Return: 9:00 AM – 5:30 PM)</em><br>
      • <strong>1st &amp; 3rd Saturday</strong>: <strong>8:30 AM – 4:30 PM</strong><br>
      • <strong>Sundays &amp; Holidays</strong>: <strong>Closed</strong><br>
      • <strong>Locations</strong>: Main Library (<strong>M Block 1F</strong> · Engineering Ref), Library Annexe (Management &amp; Commerce), Law Library (<strong>E Block 2F</strong> &amp; <strong>S Block 5F</strong>)<br>
      • <strong>Collection &amp; Portals</strong>: 40,500+ books, RFID kiosk/dropbox, Koha OPAC (<code>opac.presidencyuniversity.in</code>), DSpace, Knimbus, Turnitin (<code>library.presidencyuniversity.in</code>)`,
    promptLine: 'LIBRARY: Mon–Sat 8:30 AM–6:30 PM (Issue/Return 9:00 AM–5:30 PM); 1st & 3rd Sat 8:30 AM–4:30 PM; Sun Closed. Locations: Main Library M Block 1F, Library Annexe, Law Library E Block 2F & S Block 5F. 40,500+ books, RFID, Koha OPAC (opac.presidencyuniversity.in), DSpace, Knimbus (library.presidencyuniversity.in).'
  },
  {
    id: 'transport',
    title: 'AC Buses & Campus Shuttles',
    keywords: [
      'bus', 'buses', 'shuttle', 'shuttles', 'transport', 'transportation',
      'rajanukunte', 'bus timing', 'bus hours', 'route registration', 'syed shameel'
    ],
    html: `<strong>Transport, AC Buses &amp; Campus Shuttles:</strong><br>
      • <strong>Operating Hours</strong>: Mon – Sat <strong>6:00 AM – 7:00 PM</strong> (serving ~7,500 commuters across Bengaluru)<br>
      • <strong>Campus Shuttles</strong>: Continuous shuttles from <strong>Rajanukunte Main Road</strong> and all <strong>Hostels within 2 km</strong><br>
      • <strong>Bus Registration</strong>: Online via <strong>Linways ERP</strong> (<code>presidencyuniversity.linways.com</code> → Transportation Management)<br>
      • <strong>Transport Desk</strong>: <code>+91 9742255744</code> / <code>+91 8217865141</code> · Coordinator <strong>Mr. Syed Shameel</strong> (<code>+91 9845643786</code>, <code>syed.shameel@presidencyuniversity.in</code>)`,
    promptLine: 'TRANSPORT: AC buses & shuttles run Mon–Sat 6:00 AM–7:00 PM (~7,500 users). Continuous shuttles connect Rajanukunte Main Road and all hostels within 2 km. Registration via presidencyuniversity.linways.com. Transport Desk: +91 9742255744 / +91 8217865141; Mr. Syed Shameel (+91 9845643786, syed.shameel@presidencyuniversity.in).'
  },
  {
    id: 'medical_accessibility',
    title: 'Medical Center, Ambulance & Wheelchairs',
    keywords: [
      'medical', 'doctor', 'nurse', 'clinic', 'hospital', 'manipal', 'ambulance',
      'wheelchair', 'wheelchairs', 'divyangjan', 'disabled', 'handicapped',
      'counselling', 'counseling', 'psychologist', 'psychiatrist', '1to1help', 'health', 'emergency'
    ],
    html: `<strong>Medical Center, Ambulance &amp; Block Accessibility:</strong><br>
      • <strong>Medical Center (Manipal Hospitals)</strong>: Doctor during working hours + nurse till <strong>9:00 PM</strong> · <strong>10 inpatient beds</strong> (BLS)<br>
      • <strong>Emergency Ambulance</strong>: <strong>24-hour</strong> ambulance on campus &amp; at hostels<br>
      • <strong>Wheelchairs</strong>: <strong>2 wheelchairs stationed in EVERY block</strong> across campus<br>
      • <strong>Counselling</strong>: In-house Psychologist (Student Affairs / Counselling Room), visiting Psychiatrist, and <strong>24/7 1to1help</strong> support`,
    promptLine: 'MEDICAL & ACCESSIBILITY: Manipal Hospitals Medical Center (Doctor working hours + Nurse till 9:00 PM, 10 inpatient beds, 24h ambulance on campus & hostels). Wheelchair access: 2 wheelchairs in EVERY block. Counselling psychologist + 24/7 1to1help support.'
  },
  {
    id: 'hostel',
    title: 'Hostels & Student Housing',
    keywords: [
      'hostel', 'hostels', 'housing', 'warden', 'wardens', 'mess', 'boys hostel', 'girls hostel', 'accommodation'
    ],
    html: `<strong>Hostels &amp; Student Housing:</strong><br>
      • <strong>Facilities</strong>: 3 hostels (twin/triple rooms, Wi-Fi, 4 meals/day, laundry, 24/7 CCTV, overnight nurse + ambulance) + <strong>New 4-Wing Boys' Hostel (1,700 capacity)</strong> within 2 km<br>
      • <strong>Weekend Shuttle</strong>: Dedicated weekend &amp; holiday shopping shuttle to Yelahanka New Town for girls<br>
      • <strong>Housing Team</strong>: Directors <strong>Col. Paurush Pradhan</strong> &amp; <strong>Dr. Anil Nigam</strong> (<code>+91 9022092222</code>) · Coordinators <strong>Mr. Kumar</strong> (<code>+91 9148572616</code>) &amp; <strong>Mr. Wasim</strong> (<code>+91 9148572621</code>)`,
    promptLine: 'HOSTELS: 3 hostels (twin/triple, Wi-Fi, 4 meals/day, overnight nurse, weekend girls Yelahanka shuttle) + new 1,700-seat 4-wing Boys Hostel within 2 km. Directors Col. Paurush Pradhan & Dr. Anil Nigam (+91 9022092222); Coordinators Mr. Kumar (+91 9148572616) & Mr. Wasim (+91 9148572621).'
  },
  {
    id: 'contacts_helplines',
    title: 'Contacts, Address & Helplines',
    keywords: [
      'contact', 'contacts', 'phone', 'email', 'helpline', 'anti-ragging', 'antiragging', 'ragging',
      'grievance', 'icc', 'address', 'airport', 'railway', 'yelahanka', 'richmond', 'office'
    ],
    html: `<strong>Official Campus Address, Contacts &amp; Helplines:</strong><br>
      • <strong>Main Campus</strong>: Itgalpura, Rajanukunte, Yelahanka, Bengaluru – <strong>560119</strong> (~100 acres · 19,000+ students · 10–14 km Yelahanka Rly Stn · 24–30 km BLR Airport)<br>
      • <strong>Main Board &amp; Admissions</strong>: <code>+91 080-23093500</code> / <code>+91 080-44787350</code> · Admissions <code>+91 9022092222</code> / <code>+91 9024060000</code> · <code>info@presidencyuniversity.in</code><br>
      • <strong>City Offices</strong>: 8/1 King St, Richmond Town &amp; #83 Venkatadri Complex, Richmond Rd, Bengaluru – 560025<br>
      • <strong>Grievance &amp; ICC</strong>: <code>studentgrievance@presidencyuniversity.in</code> · <code>puicc@presidencyuniversity.in</code> (Ext 222 · Dr. Anu Sukhdev)<br>
      • <strong>24×7 Anti-Ragging</strong>: <code>1800-180-5522</code> · <code>helpline@antiragging.in</code> · <code>antiragging.in</code>`,
    promptLine: 'CONTACTS & ADDRESS: Itgalpura, Rajanukunte, Yelahanka, Bengaluru 560119 (~100 acres, 19,000+ students; Yelahanka Stn 10-14 km; BLR Airport 24-30 km). Board +91 080-23093500; Admissions +91 9022092222 / +91 9024060000; Grievance studentgrievance@presidencyuniversity.in; ICC puicc@presidencyuniversity.in (Ext 222); Anti-Ragging 1800-180-5522 (antiragging.in).'
  },
  {
    id: 'portals_exams',
    title: 'Student Portals, Exams & Academic Calendar',
    keywords: [
      'portal', 'portals', 'linways', 'erp', 'exam', 'exams', 'results', 'hall ticket', 'grade',
      'presidencyexams', 'calendar', 'academic calendar', 'website', 'subdomain', 'virtual tour',
      'scholarship', 'scholarships', 'admission', 'apply'
    ],
    html: `<strong>Official Student Portals &amp; Websites (9 Verified Sites):</strong><br>
      • <strong>Main Website</strong>: <code>presidencyuniversity.in</code> (academics, calendars, notices, scholarships)<br>
      • <strong>Linways ERP</strong> (attendance, timetables, bus, fees): <code>presidencyuniversity.linways.com</code><br>
      • <strong>Examinations &amp; Results</strong>: <code>presidencyexams.com</code> <em>(Login: Roll Number + DOB in dd/mm/yyyy · relative grading)</em><br>
      • <strong>Library &amp; Catalog</strong>: <code>library.presidencyuniversity.in</code> · <code>opac.presidencyuniversity.in</code><br>
      • <strong>Admissions / Alumni / Journal / 360° Tour</strong>: <code>apply.presidencyuniversity.in</code> · <code>alumni.presidencyuniversity.in</code> · <code>journal.presidencyuniversity.in</code> · <code>immersivetourz.com/presidencyuniversity/index.html</code>`,
    promptLine: 'PORTALS & WEBSITES (9 OFFICIAL SITES): 6 presidencyuniversity.in domains (presidencyuniversity.in main, apply.presidencyuniversity.in admissions, library.presidencyuniversity.in LKRC, opac.presidencyuniversity.in Koha catalog, alumni.presidencyuniversity.in AAPU, journal.presidencyuniversity.in research) + 3 official portals (presidencyuniversity.linways.com ERP, presidencyexams.com exam results, immersivetourz.com/presidencyuniversity/index.html 360 tour).'
  },
  {
    id: 'labs_blocks_coe',
    title: 'Official Labs, Studios & Industry Centres of Excellence',
    keywords: [
      'makerspace', 'build club', 'gpu', 'nvidia', 'dgx', 'mechatronics', 'cmm', 'machine shop',
      'cnc', 'physics lab', 'ftir', 'vcr engine', 'design studio', 'dt04', 'textile', 'ar', 'vr',
      'centre of excellence', 'center of excellence', 'coe lab', 'samsung', 'tech mahindra', 'capgemini', 'crdi', 'moot', 'podcast', 'media lab'
    ],
    html: `<strong>Verified Labs &amp; Centres of Excellence (from official site):</strong><br>
      • <strong>D Block</strong>: Ground Floor Gaming/AR-VR &amp; NVIDIA Labs (<code>DGL01–03</code>; 100 RX 550X PCs, RTX 4000 VR, Oculus Quest 2) · <strong>3rd Floor GPU Cluster</strong><br>
      • <strong>S Block 4F</strong>: <strong>MakerSpace</strong> &amp; Build Club prototyping · Law Library wing (5F)<br>
      • <strong>E Block</strong>: GF <strong>Machine Shop</strong> (CNC, 3D Profile Projector, 400 sq.m.) · <strong>1F Mechatronics Lab</strong> (CMM, Bearing Test Rig) · <strong>2F Law Library</strong><br>
      • <strong>F Block &amp; N Block</strong>: F-GF ECE &amp; VCR Engine Lab · N-GF Physics Lab (FTIR, Corrosion) · <strong>CRDI (R&amp;D)</strong> DSIR labs<br>
      • <strong>UB Design &amp; Media</strong>: <code>DT04</code> Draughting Studio (3F), Textile/Product/Game labs · Moot Court (Law) · TV/Podcast/Photo Studios (Media)<br>
      • <strong>Industry CoEs</strong>: <strong>Samsung Innovation Campus</strong>, <strong>Tech Mahindra CoE</strong>, <strong>Capgemini VLSI &amp; PLM CoE</strong>`,
    promptLine: 'OFFICIAL LABS & CoEs: 48 computer labs (2,800 PCs); D Block GF NVIDIA/AR-VR Labs + 3F High-End GPU Computing Cluster; S Block 4F MakerSpace; E Block GF Machine Shop (CNC, Profile Projector) & 1F Mechatronics (CMM) & 2F Law Library; F Block GF ECE & VCR Engine Lab; N Block GF Physics (FTIR/Corrosion); CRDI R&D Block; UB Block DT04 Draughting Studio (3F) + Textile/Product/Game studios; Law Moot Court; Media TV/Podcast studios; Samsung Innovation Campus, Tech Mahindra CoE, Capgemini VLSI & PLM CoE.'
  },
  {
    id: 'leadership_schools',
    title: 'Leadership, Schools, Deans & Accreditations',
    keywords: [
      'vc', 'vice chancellor', 'chancellor', 'registrar', 'dean', 'deans', 'leader', 'leadership',
      'controller', 'accreditation', 'naac', 'nirf', 'aicte', 'bci', 'school', 'schools', 'faculty',
      'duraipandian', 'shakkeera', 'thiruvengadam', 'nissar', 'venkateswaran'
    ],
    html: `<strong>University Leadership, Accreditations &amp; Schools:</strong><br>
      • <strong>Accreditations</strong>: <strong>NAAC</strong>, <strong>NIRF</strong>, <strong>AICTE</strong>, <strong>Bar Council of India (BCI)</strong><br>
      • <strong>Officers</strong>: Chancellor <strong>Dr. Nissar Ahmed</strong> · VC <strong>Dr. S. J. Thiruvengadam</strong> · Pro-VCs <strong>Dr. Vidya Shankar Shetty</strong> &amp; <strong>Dr. Sivaperumal</strong> · Registrar <strong>Dr. Venkateswaran S.</strong> · COE <strong>Mr. Chandrashekhar Ingle</strong> · Dean Student Affairs <strong>Dr. Anu Sukhdev</strong><br>
      • <strong>Deans &amp; Heads</strong>: SOCSE/SOIS <strong>Dr. N. Duraipandian</strong> · PSAIAC <strong>Dr. Shakkeera L.</strong> · Engineering <strong>Dr. Ramesh Sengottuvelu</strong> · Management <strong>Dr. K. Krishna Kumar</strong> · Commerce <strong>Dr. Padmavathi</strong> · Law <strong>Dr. Saroj Sharma</strong> · Design <strong>Ms. Srishti Bajaj</strong> · Media <strong>Dr. Ashish Sharma</strong> · SOLAS <strong>Dr. Pritha Sanyal</strong>`,
    promptLine: 'LEADERSHIP & SCHOOLS: Accredited by NAAC, NIRF, AICTE, BCI. Chancellor Dr. Nissar Ahmed, VC Dr. S. J. Thiruvengadam, Pro-VCs Dr. Vidya Shankar Shetty & Dr. Sivaperumal, Registrar Dr. Venkateswaran S., Registrar (Eval) Dr. Johny Joseph, COE Mr. Chandrashekhar Ingle, Dean Student Affairs Dr. Anu Sukhdev. Deans: SOCSE/SOIS Dr. N. Duraipandian, PSAIAC Dr. Shakkeera L., Engineering Dr. Ramesh Sengottuvelu, Management Dr. K. Krishna Kumar, Commerce Dr. Padmavathi, Law Dr. Saroj Sharma, Design Ms. Srishti Bajaj, Media Dr. Ashish Sharma, SOLAS Dr. Pritha Sanyal (+ Allied Health).'
  },
  {
    id: 'placements_clubs_schedule',
    title: 'B.Tech 3rd Year Breaks, Placements, Sports & 78 Clubs',
    keywords: [
      'placement', 'placements', 'ctc', 'package', 'salary', 'internship', 'csic', 'prabhu',
      'club', 'clubs', 'dsa', 'ncc', 'nss', 'rotaract', 'invincia', 'udaan', 'hackathon', 'iic', 'launchpad',
      'break', 'lunch', 'rush', 'btech', '3rd year', 'timetable', 'schedule', 'sports', 'amphitheatre', 'yoga'
    ],
    html: `<strong>B.Tech 3rd Year Schedule, Placements, Sports &amp; 78 Clubs:</strong><br>
      • <strong>B.Tech 3rd Yr (<code>3CSE09–11</code>)</strong>: Classes <code>8:50 AM – 4:15 PM</code> · Breaks <code>10:40–10:50</code> &amp; <code>2:20–2:30</code> · Lunch <code>11:45–1:25</code> <em>(Peak rush in P Block PT01–03/PIV/PS, NT02, L Block LGL/LFL &amp; D Block DSL03)</em><br>
      • <strong>Placements (CSIC)</strong>: Director Dr. B.V. Prabhu (<code>+91-9442805410</code>) · 2025 Batch: 260+ companies, 2,500+ placed (82%), Avg <strong>5.98 LPA</strong>, Highest <strong>14.37 LPA</strong> (prior 380+ cos, 96%)<br>
      • <strong>Sports &amp; Wellness</strong>: Mon–Sat <strong>9:00 AM – 6:00 PM</strong> (<code>+91 80 2345 6789/6790</code>, <code>sports@presidencyuniversity.in</code>) · Yoga Park &amp; Open-Air Amphitheatre<br>
      • <strong>DSA &amp; Innovation</strong>: <strong>78 Clubs</strong> (Build Club, Gen AI, Google Dev, AWS Builders, Aero-Drone, HackEye, Rotaract, TEDx, NSS, NCC), IIC &amp; Launchpad Incubation, Invincia 2026 &amp; Udaan 2026`,
    promptLine: 'B.TECH 3RD YR, PLACEMENTS, SPORTS & CLUBS: B.Tech 3rd Yr (3CSE09-3CSE11) hours 8:50 AM-4:15 PM, Breaks 10:40-10:50 & 2:20-2:30, Lunch 11:45-1:25 in P/N/L/D blocks (PT01-03, NT02, PIV01-02, PS02-03, LGL01, LFL01/03, DSL03). CSIC Placements Dr. B.V. Prabhu (+91-9442805410): 2025 batch 260+ companies, 2,500+ placed, Avg 5.98 LPA, Highest 14.37 LPA. Sports Mon-Sat 9 AM-6 PM (+91 80 2345 6789, sports@presidencyuniversity.in), Yoga Park, Open-Air Amphitheatre. 78 DSA Clubs (Build Club, Gen AI, Rotaract, NCC, NSS, Invincia 2026), IIC & Launchpad.'
  }
];

export function matchKnowledgeTopics(queryText) {
  const q = String(queryText || '').toLowerCase();
  if (!q) return [];

  if (/\b(everything|all\s+info|complete\s+info|website\s+info|overview|summary|campus\s+guide|all\s+details)\b/i.test(q)) {
    return KNOWLEDGE_TOPICS;
  }

  const scored = [];
  for (const t of KNOWLEDGE_TOPICS) {
    let score = 0;
    for (const kw of t.keywords) {
      if (kw.includes(' ')) {
        if (q.includes(kw)) score += 3;
      } else if (new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(q)) {
        score += 2;
      }
    }
    if (score > 0) scored.push({ topic: t, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((s) => s.topic);
}

export function formatOfficialKnowledgePrompt() {
  return KNOWLEDGE_TOPICS.map((t) => `- ${t.promptLine}`).join('\n');
}

/**
 * Computes exact Bengaluru / Presidency University IST (UTC+05:30) time & live campus facility status
 * directly from an official UTC epoch millisecond timestamp.
 */
export function getIstTimeInfo(utcMs = Date.now()) {
  const safeUtc = Number.isFinite(Number(utcMs)) ? Number(utcMs) : Date.now();
  const istDate = new Date(safeUtc + 5.5 * 3600 * 1000);
  const year = istDate.getUTCFullYear();
  const month = istDate.getUTCMonth() + 1;
  const dayOfMonth = istDate.getUTCDate();
  const weekday = istDate.getUTCDay(); // 0=Sun .. 6=Sat
  const hours = istDate.getUTCHours();
  const minutes = istDate.getUTCMinutes();
  const minsOfDay = hours * 60 + minutes;
  const istHourDecimal = +(hours + minutes / 60).toFixed(3);

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h12 = hours % 12 || 12;
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const mm = String(minutes).padStart(2, '0');
  const istFormatted = `${h12}:${mm} ${ampm} IST · ${dayNames[weekday]} ${dayOfMonth} ${monthNames[month - 1]} ${year}`;
  const istShort = `${h12}:${mm} ${ampm} IST`;

  const nthSaturday = weekday === 6 ? Math.ceil(dayOfMonth / 7) : 0;
  const isWorkday = weekday >= 1 && weekday <= 6;

  // Library: Mon-Sat 8:30 AM - 6:30 PM (1st & 3rd Sat till 4:30 PM; Closed Sun)
  const libCloseMins = (nthSaturday === 1 || nthSaturday === 3) ? (16 * 60 + 30) : (18 * 60 + 30);
  const libraryOpen = isWorkday && minsOfDay >= (8 * 60 + 30) && minsOfDay < libCloseMins;
  const libraryIssueOpen = isWorkday && minsOfDay >= (9 * 60) && minsOfDay < Math.min(libCloseMins, 17 * 60 + 30);
  const libraryStatus = !isWorkday
    ? 'Closed today (Sunday) · Opens Mon 8:30 AM IST'
    : libraryOpen
      ? `Open now (closes ${libCloseMins === 990 ? '4:30 PM' : '6:30 PM'} IST${libraryIssueOpen ? ' · Issue/Return Open' : ''})`
      : minsOfDay < 8 * 60 + 30
        ? 'Closed now · Opens at 8:30 AM IST'
        : 'Closed for today · Opens next working day 8:30 AM IST';

  // AC Buses & Shuttles: Mon-Sat 6:00 AM - 7:00 PM
  const transportOpen = isWorkday && minsOfDay >= 6 * 60 && minsOfDay < 19 * 60;
  const transportStatus = !isWorkday
    ? 'Regular weekday buses off (Sun) · Hostel shuttles per weekend notice'
    : transportOpen
      ? 'Running now (6:00 AM – 7:00 PM IST)'
      : 'Closed now (runs Mon–Sat 6:00 AM – 7:00 PM IST)';

  // Medical Center: Doctor working hrs (9-5), Nurse till 9:00 PM, Ambulance 24x7
  const nurseOnDuty = minsOfDay >= 8 * 60 && minsOfDay < 21 * 60;
  const medicalStatus = nurseOnDuty
    ? 'Open now (Nurse till 9:00 PM IST · 24h Emergency Ambulance ready)'
    : '24h Emergency Ambulance active (Nurse desk 8 AM–9 PM IST)';

  // Sports Complex: Mon-Sat 9:00 AM - 6:00 PM
  const sportsOpen = isWorkday && minsOfDay >= 9 * 60 && minsOfDay < 18 * 60;
  const sportsStatus = isWorkday && sportsOpen
    ? 'Open now (closes 6:00 PM IST)'
    : 'Closed now (open Mon–Sat 9:00 AM – 6:00 PM IST)';

  // Automatic B.Tech 3rd Year Rush Detection
  const inBreak1 = isWorkday && minsOfDay >= (10 * 60 + 40) && minsOfDay <= (10 * 60 + 55);
  const inBreak2 = isWorkday && minsOfDay >= (14 * 60 + 20) && minsOfDay <= (14 * 60 + 35);
  const inLunch = isWorkday && minsOfDay >= (11 * 60 + 45) && minsOfDay <= (13 * 60 + 25);
  const campusRushMode = inLunch ? 'lunch' : (inBreak1 || inBreak2) ? 'break' : 'normal';

  const sunMood = istHourDecimal >= 19.2 || istHourDecimal < 6.0
    ? 'night'
    : (istHourDecimal >= 17.25 || istHourDecimal < 7.8)
      ? 'sunset'
      : 'day';

  return {
    utcMs: safeUtc,
    utcIso: new Date(safeUtc).toISOString(),
    istFormatted,
    istShort,
    weekday,
    dayName: dayNames[weekday],
    hours,
    minutes,
    minsOfDay,
    istHourDecimal,
    libraryOpen,
    libraryStatus,
    transportOpen,
    transportStatus,
    medicalStatus,
    sportsOpen,
    sportsStatus,
    campusRushMode,
    sunMood
  };
}

/**
 * Exact 1:1 mapping from every campus graph vertex ID to an official 3DVista panorama label
 * verified from https://www.immersivetourz.com/presidencyuniversity/locale/en.txt
 */
export const TOUR360_SCENES = {
  entrance: 'Main Entrance',
  parking: 'Parking Area',
  facparking: 'Staff Parking',
  mainlawn: 'Garden Area',
  sports: 'Football Court',
  cricket: 'Cricket Ground',
  courts: 'Basketball Court',
  fountain: 'Water Fountain Area',
  hostel: 'Boys Hostel Entrance',
  hr: 'Admin Block Entrance',
  registrar: 'Admin Block Entrance',
  coe: 'Examinations Department',
  dsa: 'Dept of Student Affairs',
  fee: 'Admin Block Entrance',
  medical: 'Manipal Clinic Entrance',
  transport: 'Transport',
  management: 'MBA Class Room 1',
  library: 'Library',
  cafeteria: 'Food Court 1',
  dominos: '117 Food Court Open seating',
  auditorium: 'Auditorium',
  admission: 'Admissions Office',
  commerce: 'Class Room 1',
  dblock: 'Computer Lab',
  eblock: 'Machine Shop',
  fblock: 'VLSI Design Lab',
  lblock: 'Gym',
  hblock: 'Innovation Lab',
  jblock: 'Samsung Innovation Campus Entrance',
  kblock: 'Food Courts 2',
  npqru: 'Physics Lab',
  sblock: 'Makers Space',
  engineering: 'Samsung Innovation Campus',
  media: 'Media Studio',
  law: 'Moot Court',
  design: 'School of Design Entrance',
  foodhub: 'Udaya Upahara Canteen'
};

export const TOUR360_PANORAMA_IDS = {
  'Main Entrance': 'panorama_841B39E1_AFE6_90F2_41C3_244E7A6065BB',
  'Parking Area': 'panorama_855D50EC_A7E5_A5C1_41E3_42DF5E776F6B',
  'Staff Parking': 'panorama_855C929F_A7FA_A47F_41D8_47CE5EC9942B',
  'Garden Area': 'panorama_855DE224_A7E5_E441_41DD_19FBF34E12EC',
  'Football Court': 'panorama_85522FA2_A7E5_BC41_41B3_FC46F809F070',
  'Cricket Ground': 'panorama_EC756B5C_A5A5_64C1_41C1_B44360D393A1',
  'Basketball Court': 'panorama_EC753BDD_A5A5_7BC3_41D1_5445353029BC',
  'Water Fountain Area': 'panorama_855DFC0E_A7E5_7C41_41DA_BB51B3943B60',
  'Boys Hostel Entrance': 'panorama_E056B834_A56E_A441_41D6_115BB044A0FA',
  'Admin Block Entrance': 'panorama_855DE543_A7FA_ACC7_41C9_246A9614CE06',
  'Examinations Department': 'panorama_E2D0F1B4_A57E_A441_41CD_C3C2F1A5645C',
  'Dept of Student Affairs': 'panorama_E2D0142F_A57D_AC5F_41BD_3D31BA70CD64',
  'Manipal Clinic Entrance': 'panorama_E2D0E63B_A57D_6C47_41DF_90A117488A02',
  Transport: 'panorama_855CDDCE_A7FA_FFC1_41DB_9AD92BD8343C',
  'MBA Class Room 1': 'panorama_E4A433BF_A6DD_EBBF_41D3_252012892DB6',
  Library: 'panorama_E3669410_A6DA_AC41_41E1_947403CBB315',
  'Food Court 1': 'panorama_855C18AC_A7FA_A441_41D8_FD593D26D96B',
  '117 Food Court Open seating': 'panorama_E1B17FA5_A56B_9C43_41DE_82F111B76BAC',
  Auditorium: 'panorama_E2D11456_A57D_ACC1_41DB_AAA45CC75BD2',
  'Admissions Office': 'panorama_9E704E30_A6E7_9C41_4166_CEE86BC52C2C',
  'Class Room 1': 'panorama_9DF5A254_A6FA_A4C1_41DC_9AAE9D278AB6',
  'Computer Lab': 'panorama_D1B06AEA_AFA2_90F6_41B7_9B9204684F59',
  'Machine Shop': 'panorama_9BF18376_A6EA_E4C1_41E3_E7C2605644F9',
  'VLSI Design Lab': 'panorama_9B8CF306_A6E6_A441_41E0_2A08CEDCD55A',
  Gym: 'panorama_F6B8CE6D_A5A6_FCC3_41D9_B9922AB8366C',
  'Innovation Lab': 'panorama_9DF442F5_A6E5_65C3_41E0_98E770CE0631',
  'Samsung Innovation Campus Entrance': 'panorama_9984BFD4_A6EB_BBC1_41E1_FD5BB5DA7E8A',
  'Food Courts 2': 'panorama_E1B1B142_A56B_A4C1_418C_4CB6F7F9776C',
  'Physics Lab': 'panorama_9DF553CB_A6E5_6BC7_41DA_91B40ADF9AC6',
  'Makers Space': 'panorama_E6ACE25E_A6EB_E4C1_41C3_30F90DF552EE',
  'Samsung Innovation Campus': 'panorama_9984DE93_A6EB_9C46_41E3_8A21FC6D416B',
  'Media Studio': 'panorama_EB0C88A4_A56B_E441_41D1_076C356783CA',
  'Moot Court': 'panorama_E6A382AD_A6DA_E443_41E4_47C58D9E0CB6',
  'School of Design Entrance': 'panorama_E07AD459_A6A5_6CC3_41B3_3FE9A4A4AD72',
  'Udaya Upahara Canteen': 'panorama_855B76BB_A7FD_6C47_41C6_73112EC19963',
  'Seminar Hall 1': 'panorama_E2D053D7_A57D_EBCF_41E0_898D8E1754C2',
  'Multimedia Studio': 'panorama_E4795A26_A6AA_A441_41DE_3357CDBEF7C5',
  'Product Design Classroom': 'panorama_E4797DB2_A6A5_7C41_41E3_16D9B873E20F',
  'Aerial View Inside View': 'panorama_BE2E0447_A6AF_6CCF_41E0_D83FF00CBEC8'
};

const ROOM_TO_TOUR360 = {
  'M-1F-LIB': 'Library',
  'E-SH3/4': 'Seminar Hall 1',
  'F-SH1/2': 'Seminar Hall 1',
  'LAW-MOOT': 'Moot Court',
  'MEDIA-LAB': 'Multimedia Studio',
  'S-4F-MS': 'Makers Space',
  'E-GF-SHOP': 'Machine Shop',
  'N-GF-PHY': 'Physics Lab',
  DT04: 'Product Design Classroom',
  'L-5F-GYM': 'Gym'
};

export function getTour360Scene(vertexId, roomObj = null) {
  if (roomObj?.formattedCode && ROOM_TO_TOUR360[roomObj.formattedCode]) {
    return ROOM_TO_TOUR360[roomObj.formattedCode];
  }
  return TOUR360_SCENES[vertexId] || 'Main Entrance';
}

export function getTour360SceneMeta(vertexId, roomObj = null) {
  const label = getTour360Scene(vertexId, roomObj);
  const pid = TOUR360_PANORAMA_IDS[label] || TOUR360_PANORAMA_IDS['Main Entrance'];
  const level = label.startsWith('Aerial View') ? 2 : 3;
  return { label, pid, level };
}

export function buildTour360Url(sceneLabel = '') {
  const base = 'https://www.immersivetourz.com/presidencyuniversity/index.html';
  if (!sceneLabel) return `${base}?skip-loading`;
  const enc = encodeURIComponent(sceneLabel);
  return `${base}?skip-loading&media-name=${enc}#media-name=${enc}`;
}
