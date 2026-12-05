export const ENTRANCE_ASSETS = {
  doorsImageUrl:
    '/assets/aistudio/Symmetrical_front-facing_architectural_photography_of_8fe604f5_d5419cd5.png',
  lobbyImageUrl:
    '/src/assets/images/cinema_lobby_concierge_1795866574395.jpg',
};

export type DateIndex = 0 | 1 | 2;

export interface ShowDateOption {
  index: DateIndex;
  pillLabel: string;
  fullLabel: string;
  shortLabel: string;
  isoDate: string;
}

export type ShowtimeStatus = 'filling-fast' | 'available';

export interface ShowtimeSlot {
  id: string;
  time: string;
  periodLabel: string;
  format: string;
  seatsLeft: number;
  status: ShowtimeStatus;
  statusLabel: string;
  hall: string;
}

export interface LanguageFormatOption {
  id: string;
  label: string; // e.g., "TAMIL · IMAX 3D"
  language: string; // e.g., "TAMIL"
  format: string; // e.g., "IMAX 3D"
  hall: string; // e.g., "IMAX Hall 3"
  primeLabel: string;
  showsByDate: [ShowtimeSlot[], ShowtimeSlot[], ShowtimeSlot[]];
}

export interface MovieShowListing {
  id: string;
  title: string;
  ratingBadge: string;
  languageFormatTag: string; // summary on top movie tab
  genre: string;
  duration: string;
  rating: string;
  ticketPrice: number;
  languageOptions: LanguageFormatOption[];
}

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;
const MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
] as const;

export function buildShowDates(baseDate: Date = new Date()): ShowDateOption[] {
  const indices: DateIndex[] = [0, 1, 2];

  return indices.map((index) => {
    const d = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() + index,
    );
    const weekday = WEEKDAYS[d.getDay()];
    const dayNum = String(d.getDate()).padStart(2, '0');
    const month = MONTHS[d.getMonth()];
    const shortLabel = `${weekday} ${dayNum} ${month}`;

    const year = d.getFullYear();
    const monthNum = String(d.getMonth() + 1).padStart(2, '0');
    const isoDate = `${year}-${monthNum}-${dayNum}`;

    let pillLabel = shortLabel;
    if (index === 0) {
      pillLabel = `TODAY · ${shortLabel}`;
    } else if (index === 1) {
      pillLabel = `TOMORROW · ${shortLabel}`;
    }

    return {
      index,
      pillLabel,
      fullLabel: shortLabel,
      shortLabel,
      isoDate,
    };
  });
}

export const SHOW_DATES: ShowDateOption[] = buildShowDates();

interface ScheduleTemplateItem {
  key: string;
  time: string;
  periodLabel: string;
}

// Day 0: Afternoon / Evening / Late remaining shows
const DAY0_TEMPLATE: ScheduleTemplateItem[] = [
  { key: '1630', time: '04:30 PM', periodLabel: 'Afternoon' },
  { key: '1815', time: '06:15 PM', periodLabel: 'Evening' },
  { key: '1930', time: '07:30 PM', periodLabel: 'Prime' },
  { key: '2245', time: '10:45 PM', periodLabel: 'Late Show' },
];

// Day 1: Full-day 6-show schedule starting mid-morning
const DAY1_TEMPLATE: ScheduleTemplateItem[] = [
  { key: '1015', time: '10:15 AM', periodLabel: 'Morning' },
  { key: '1345', time: '01:45 PM', periodLabel: 'Matinee' },
  { key: '1700', time: '05:00 PM', periodLabel: 'Evening' },
  { key: '1900', time: '07:00 PM', periodLabel: 'Prime' },
  { key: '2015', time: '08:15 PM', periodLabel: 'Prime' },
  { key: '2300', time: '11:00 PM', periodLabel: 'Late Show' },
];

// Day 2: Extended 8-show full-day schedule
const DAY2_TEMPLATE: ScheduleTemplateItem[] = [
  { key: '0930', time: '09:30 AM', periodLabel: 'Morning' },
  { key: '1145', time: '11:45 AM', periodLabel: 'Matinee' },
  { key: '1415', time: '02:15 PM', periodLabel: 'Afternoon' },
  { key: '1645', time: '04:45 PM', periodLabel: 'Evening' },
  { key: '1830', time: '06:30 PM', periodLabel: 'Prime' },
  { key: '2015', time: '08:15 PM', periodLabel: 'Prime' },
  { key: '2200', time: '10:00 PM', periodLabel: 'Late Show' },
  { key: '2330', time: '11:30 PM', periodLabel: 'Midnight' },
];

function buildDaySlots(
  template: ScheduleTemplateItem[],
  prefix: string,
  dateIndex: DateIndex,
  formatLabel: string,
  hall: string,
  seatCounts: number[],
  primeLabel: string,
): ShowtimeSlot[] {
  return template.map((item, idx) => {
    const seatsLeft = Math.max(4, seatCounts[idx] ?? 40);
    const periodLabel = item.key === '2015' ? primeLabel : item.periodLabel;
    const isFillingFast = seatsLeft <= 24;

    return {
      id: `${prefix}-d${dateIndex}-${item.key}`,
      time: item.time,
      periodLabel,
      format: formatLabel,
      seatsLeft,
      status: isFillingFast ? 'filling-fast' : 'available',
      statusLabel: isFillingFast ? 'Filling Fast' : 'Available',
      hall,
    };
  });
}

function buildLanguageShows(
  prefix: string,
  label: string,
  language: string,
  format: string,
  hall: string,
  primeLabel: string,
  baseCounts: [number[], number[], number[]],
  seatOffset: number,
  timeShiftIndex = 0,
): LanguageFormatOption {
  const adjust = (arr: number[]) =>
    arr.map((val, i) => {
      const wave = ((i + timeShiftIndex) % 2 === 0 ? 1 : -1) * seatOffset;
      return Math.max(5, Math.min(78, val + wave));
    });

  return {
    id: `${prefix}-${language.toLowerCase()}-${format.toLowerCase().replace(/\s+/g, '-')}`,
    label,
    language,
    format,
    hall,
    primeLabel,
    showsByDate: [
      buildDaySlots(
        DAY0_TEMPLATE,
        `${prefix}-${language.toLowerCase()}`,
        0,
        label,
        hall,
        adjust(baseCounts[0]),
        primeLabel,
      ),
      buildDaySlots(
        DAY1_TEMPLATE,
        `${prefix}-${language.toLowerCase()}`,
        1,
        label,
        hall,
        adjust(baseCounts[1]),
        primeLabel,
      ),
      buildDaySlots(
        DAY2_TEMPLATE,
        `${prefix}-${language.toLowerCase()}`,
        2,
        label,
        hall,
        adjust(baseCounts[2]),
        primeLabel,
      ),
    ],
  };
}

export const MOVIE_LISTINGS: MovieShowListing[] = [
  {
    id: 'ramayana',
    title: 'RAMAYANA',
    ratingBadge: '★ 9.4/10 · 548K Votes',
    languageFormatTag: 'TAMIL · HINDI · TELUGU · ENG',
    genre: 'Epic Drama',
    duration: '2h 55m',
    rating: 'U/A',
    ticketPrice: 220,
    languageOptions: [
      buildLanguageShows(
        'ram',
        'TAMIL · IMAX 3D',
        'TAMIL',
        'IMAX 3D',
        'IMAX Hall 3',
        'IMAX Prime',
        [
          [18, 9, 14, 41],
          [62, 48, 33, 19, 22, 54],
          [72, 64, 55, 43, 31, 38, 52, 68],
        ],
        0,
        0,
      ),
      buildLanguageShows(
        'ram',
        'HINDI · DOLBY ATMOS',
        'HINDI',
        'DOLBY ATMOS',
        'Atmos Hall 2',
        'Atmos Prime',
        [
          [26, 15, 19, 48],
          [58, 44, 29, 24, 30, 61],
          [68, 60, 50, 39, 28, 35, 49, 64],
        ],
        6,
        1,
      ),
      buildLanguageShows(
        'ram',
        'TELUGU · 4K LASER',
        'TELUGU',
        '4K LASER',
        'Laser Screen 1',
        'Laser Prime',
        [
          [32, 21, 16, 52],
          [65, 53, 38, 26, 33, 59],
          [74, 67, 58, 47, 36, 42, 56, 70],
        ],
        9,
        2,
      ),
      buildLanguageShows(
        'ram',
        'ENGLISH · 2D',
        'ENGLISH',
        '2D',
        'Grand Screen 4',
        'Classic Prime',
        [
          [44, 28, 23, 57],
          [70, 59, 46, 31, 38, 66],
          [76, 71, 63, 52, 43, 49, 61, 73],
        ],
        12,
        1,
      ),
    ],
  },
  {
    id: 'avengers-doomsday',
    title: 'AVENGERS: DOOMSDAY',
    ratingBadge: '★ 9.1/10 · 412K Votes',
    languageFormatTag: 'ENGLISH · TAMIL · HINDI',
    genre: 'Sci-Fi Action',
    duration: '2h 48m',
    rating: 'U/A 13+',
    ticketPrice: 220,
    languageOptions: [
      buildLanguageShows(
        'avg',
        'ENGLISH · IMAX 3D',
        'ENGLISH',
        'IMAX 3D',
        'IMAX Hall 3',
        'IMAX Prime',
        [
          [29, 11, 7, 36],
          [66, 51, 37, 21, 29, 58],
          [74, 59, 49, 41, 28, 39, 53, 67],
        ],
        0,
        0,
      ),
      buildLanguageShows(
        'avg',
        'TAMIL · DOLBY ATMOS',
        'TAMIL',
        'DOLBY ATMOS',
        'Atmos Hall 2',
        'Atmos Prime',
        [
          [22, 13, 10, 39],
          [61, 46, 32, 18, 23, 53],
          [69, 57, 45, 36, 24, 34, 48, 63],
        ],
        7,
        1,
      ),
      buildLanguageShows(
        'avg',
        'HINDI · 4K LASER',
        'HINDI',
        '4K LASER',
        'Laser Screen 1',
        'Laser Prime',
        [
          [38, 24, 18, 49],
          [68, 55, 42, 29, 34, 62],
          [75, 65, 56, 47, 37, 44, 57, 71],
        ],
        10,
        2,
      ),
    ],
  },
  {
    id: 'aot-aakasamlo-oka-tara',
    title: 'AOT - AAKASAMLO OKA TARA',
    ratingBadge: '★ 9.3/10 · 186K Votes',
    languageFormatTag: 'TELUGU · TAMIL',
    genre: 'Drama',
    duration: '2h 26m',
    rating: 'U',
    ticketPrice: 190,
    languageOptions: [
      buildLanguageShows(
        'aot',
        'TELUGU · 4K LASER',
        'TELUGU',
        '4K LASER',
        'Laser Screen 1',
        'Laser Prime',
        [
          [34, 16, 12, 47],
          [69, 55, 42, 23, 35, 61],
          [75, 63, 52, 44, 34, 46, 54, 66],
        ],
        0,
        0,
      ),
      buildLanguageShows(
        'aot',
        'TAMIL · DOLBY ATMOS',
        'TAMIL',
        'DOLBY ATMOS',
        'Atmos Hall 2',
        'Atmos Prime',
        [
          [27, 14, 15, 43],
          [64, 50, 36, 20, 27, 56],
          [71, 59, 48, 39, 29, 40, 51, 62],
        ],
        8,
        1,
      ),
    ],
  },
];
