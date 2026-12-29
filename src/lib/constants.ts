export const STUDY_IMAGES = {
  heroDesk: '/src/assets/images/hero_study_desk_1798195360262.jpg',
  scienceLab: '/src/assets/images/subject_science_lab_1798195360038.jpg',
  mathematics: '/src/assets/images/subject_mathematics_1798195359145.jpg',
  humanities: '/src/assets/images/subject_humanities_1798195361475.jpg',
} as const;

export const NCERT_PORTAL_URL = 'https://ncert.nic.in/textbook.php';
export const CBSE_SQP_URL = 'https://cbseacademic.nic.in/SQP_CLASSX_2025-26.html';
export const CBSE_SQP_XII_URL = 'https://cbseacademic.nic.in/SQP_CLASSXII_2025-26.html';
export const CBSE_ACADEMIC_URL = 'https://cbseacademic.nic.in/';

export function getYoutubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
