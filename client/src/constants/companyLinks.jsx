const InstagramIcon = ({ size = 16, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
  </svg>
);

const YouTubeIcon = ({ size = 16, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false" {...props}>
    <rect x="3" y="5" width="18" height="14" rx="4" />
    <path d="m10 9 5 3-5 3z" fill="currentColor" stroke="none" />
  </svg>
);

const LinkedInIcon = ({ size = 16, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false" {...props}>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M7.5 10v7M7.5 7.5v.01M11 17v-3.5a2 2 0 1 1 4 0V17M11 11v6" />
  </svg>
);

export const OFFICIAL_EMAIL = 'nkskilledge@gmail.com';
export const OFFICIAL_EMAIL_LINK = `mailto:${OFFICIAL_EMAIL}`;

export const OFFICIAL_SOCIAL_LINKS = [
  {
    label: 'Instagram',
    url: 'https://www.instagram.com/nkskilledge/',
    Icon: InstagramIcon
  },
  {
    label: 'YouTube',
    url: 'https://www.youtube.com/@nkskilledge',
    Icon: YouTubeIcon
  },
  {
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/in/nkskilledge-private-limited/',
    Icon: LinkedInIcon
  }
];
