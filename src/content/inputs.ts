// Facts only Maykel can give. Each field stays null until he provides it; tests/release/inputs.test.ts keeps the
// site from publishing while any of them is still null.
export interface Inputs {
  email: string | null;
  oljProfileUrl: string | null;
  monthlyRate: string | null;                       // the peso figure exactly as his OnlineJobs.ph profile shows it; a dollar figure says "about"
  overlap: { start: string; end: string } | null;   // 24 h "HH:MM", PHT
  photo: string | null;                             // file name in src/assets/about/
  confirmsChangeNotes: boolean | null;              // null until he answers; only true shows the claim
}

export const inputs: Inputs = {
  email: 'maykelromero95@gmail.com',   // Maykel, 12-12: his address for job offers
  oljProfileUrl: 'https://www.onlinejobs.ph/jobseekers/info/3295188',   // the share link on his saved profile, 12-11
  monthlyRate: 'PHP 51,040 (about US$800)',   // profile, 12-11: "Php 51,040.00/month"; Maykel chose "$800 a month"
  overlap: { start: '22:00', end: '02:00' },   // Maykel, 12-11: "10pm–2am"
  photo: 'photo.jpg',   // Maykel, 12-12: his headshot, through scripts/strip-image.mjs --max-width 960
  confirmsChangeNotes: true,   // Maykel, 12-11: "Yes, keep the line"
};
