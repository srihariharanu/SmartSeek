export const SEVERITY_META = {
  routine: {
    level: 1,
    label: 'Routine',
    color: '#10B981',
    bgClass: 'bg-severity-routine-container',
    textClass: 'text-on-severity-routine-container',
    dotClass: 'bg-severity-routine',
    barClass: 'bg-severity-routine',
  },
  moderate: {
    level: 2,
    label: 'Moderate',
    color: '#F59E0B',
    bgClass: 'bg-severity-moderate-container',
    textClass: 'text-on-severity-moderate-container',
    dotClass: 'bg-severity-moderate',
    barClass: 'bg-severity-moderate',
  },
  critical: {
    level: 3,
    label: 'Critical',
    color: '#EF4444',
    bgClass: 'bg-severity-critical-container',
    textClass: 'text-on-severity-critical-container',
    dotClass: 'bg-severity-critical',
    barClass: 'bg-severity-critical',
  },
};

export function severityKeyFromValue(val) {
  if (typeof val === 'number') {
    if (val >= 3) return 'critical';
    if (val === 2) return 'moderate';
    return 'routine';
  }
  const s = String(val || '').toLowerCase();
  if (s === 'critical' || s === 'high' || s === '3') return 'critical';
  if (s === 'moderate' || s === 'medium' || s === '2') return 'moderate';
  return 'routine';
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const CASE_STUDIES = [
  {
    id: 'dashcam-junction-4',
    category: 'dashcam',
    categoryLabel: 'Dashcam',
    title: 'Junction 4 Red-Light Near-Miss',
    shortName: 'Junction 4 Near-Miss',
    subtitle: 'Dashcam Incident #402 — Northbound I-280 approach analyzed with Gemini Helium.',
    duration: 134,
    durationLabel: '02:45',
    feedLabel: 'FEED #402 • I-280',
    thumbnail: '/images/case-dashcam.png',
    heroThumbnail: '/images/landing-hero.png',
    videoUrl: 'https://storage.smartseek.local/dashcam-junction-4.mp4',
    defaultPrompt: 'Find sudden brake clusters, lane encroachments, and near-miss violations.',
    tokensUsed: 1420,
    tokensBaseline: 9100,
    savingsPct: 84,
    skippedPct: 78,
    traces: [
      { timestamp: '00:00', text: 'Metadata indexed • 1 FPS coarse scan', tokens: 180, tone: 'routine' },
      { timestamp: '00:14', text: 'Zoomed 5 FPS on lane merge', tokens: 420, tone: 'moderate' },
      { timestamp: '00:42', text: 'Critical violation confirmed (94% match)', tokens: 820, tone: 'accent' },
    ],
    events: [
      {
        id: 'evt_1',
        seconds: 14,
        timestamp: '00:14',
        label: 'Sudden brake light cluster detected 35m ahead in center lane.',
        severity: 2,
        event_type: 'braking',
        is_real_match: 0.86,
        thumbnail: '/images/console-demo.png',
      },
      {
        id: 'evt_2',
        seconds: 42,
        timestamp: '00:42',
        label: 'Silver sedan crosses solid divider without signaling at Northbound exit.',
        severity: 3,
        event_type: 'violation',
        is_real_match: 0.94,
        thumbnail: '/images/console-demo.png',
      },
      {
        id: 'evt_3',
        seconds: 88,
        timestamp: '01:28',
        label: 'Safe following distance restored; traffic flow normalized.',
        severity: 1,
        event_type: 'clearance',
        is_real_match: 0.98,
        thumbnail: '/images/case-cctv.png',
      },
    ],
  },
  {
    id: 'cctv-loading-dock',
    category: 'cctv',
    categoryLabel: 'CCTV',
    title: 'Loading Dock Forklift Review',
    shortName: 'Loading Dock Review',
    subtitle: 'Warehouse Bay B overhead camera audited for pedestrian clearance zones.',
    duration: 312,
    durationLabel: '05:12',
    feedLabel: 'CAM-B2 • DOCK WEST',
    thumbnail: '/images/case-cctv.png',
    heroThumbnail: '/images/case-cctv.png',
    videoUrl: 'https://storage.smartseek.local/cctv-loading-dock.mp4',
    defaultPrompt: 'Detect forklift proximity alerts and bay-door obstruction events.',
    tokensUsed: 1890,
    tokensBaseline: 9000,
    savingsPct: 79,
    skippedPct: 74,
    traces: [
      { timestamp: '00:00', text: 'Static dock geometry cached • Low-res pass', tokens: 240, tone: 'routine' },
      { timestamp: '01:12', text: 'Forklift beacon triggered 4 FPS zoom', tokens: 710, tone: 'moderate' },
      { timestamp: '03:04', text: 'Pallet clearance verified with Decision-2', tokens: 940, tone: 'accent' },
    ],
    events: [
      {
        id: 'cctv_1',
        seconds: 44,
        timestamp: '00:44',
        label: 'Routine pallet staging completed inside marked yellow apron.',
        severity: 1,
        event_type: 'routine_ops',
        is_real_match: 0.95,
        thumbnail: '/images/case-cctv.png',
      },
      {
        id: 'cctv_2',
        seconds: 138,
        timestamp: '02:18',
        label: 'Forklift enters pedestrian crosswalk prior to audible beacon stop.',
        severity: 2,
        event_type: 'proximity',
        is_real_match: 0.89,
        thumbnail: '/images/case-cctv.png',
      },
      {
        id: 'cctv_3',
        seconds: 242,
        timestamp: '04:02',
        label: 'Bay door shutter sealed and safety perimeter cleared.',
        severity: 1,
        event_type: 'clearance',
        is_real_match: 0.97,
        thumbnail: '/images/case-cctv.png',
      },
    ],
  },
  {
    id: 'lecture-algorithms',
    category: 'lecture',
    categoryLabel: 'Lecture',
    title: 'Algorithms Lecture — Heap & Priority Queue',
    shortName: 'Algorithms Lecture',
    subtitle: '45-minute lecture indexed directly to whiteboard derivations and exam cues.',
    duration: 2720,
    durationLabel: '45:20',
    feedLabel: 'HALL-A • STAGE CAM',
    thumbnail: '/images/case-lecture.png',
    heroThumbnail: '/images/case-lecture.png',
    videoUrl: 'https://storage.smartseek.local/lecture-algorithms.mp4',
    defaultPrompt: 'Find whiteboard proof steps, complexity comparisons, and exam tips.',
    tokensUsed: 1620,
    tokensBaseline: 18000,
    savingsPct: 91,
    skippedPct: 89,
    traces: [
      { timestamp: '00:00', text: 'Slide transitions mapped • Skipped pauses', tokens: 290, tone: 'routine' },
      { timestamp: '12:15', text: 'Board write-burst detected • OCR zoom', tokens: 610, tone: 'moderate' },
      { timestamp: '28:40', text: 'Exam scope cue isolated (96% match)', tokens: 720, tone: 'accent' },
    ],
    events: [
      {
        id: 'lec_1',
        seconds: 735,
        timestamp: '12:15',
        label: 'Binary heap sift-down invariant derived on left chalkboard.',
        severity: 1,
        event_type: 'derivation',
        is_real_match: 0.94,
        thumbnail: '/images/case-lecture.png',
      },
      {
        id: 'lec_2',
        seconds: 1720,
        timestamp: '28:40',
        label: 'Professor confirms O(n) build-heap proof appears on midterm.',
        severity: 3,
        event_type: 'exam_cue',
        is_real_match: 0.96,
        thumbnail: '/images/case-lecture.png',
      },
      {
        id: 'lec_3',
        seconds: 2340,
        timestamp: '39:00',
        label: 'Audience Q&A comparing Fibonacci heaps vs binary heaps.',
        severity: 2,
        event_type: 'qa',
        is_real_match: 0.91,
        thumbnail: '/images/case-lecture.png',
      },
    ],
  },
];
