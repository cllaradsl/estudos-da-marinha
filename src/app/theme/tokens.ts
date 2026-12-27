export interface Theme {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
  official: string;
  generated: string;
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  radius: {
    sm: number;
    md: number;
    lg: number;
  };
}

const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
const radius = { sm: 6, md: 10, lg: 14 };

export const lightTheme: Theme = {
  mode: 'light',
  bg: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceAlt: '#EAEEF4',
  border: '#D5DCE6',
  text: '#122238',
  textMuted: '#5C6B7F',
  primary: '#0B2545',
  primaryText: '#FFFFFF',
  success: '#1B7F4B',
  successBg: '#E4F5EC',
  warning: '#9A6500',
  warningBg: '#FFF3D6',
  danger: '#B42318',
  dangerBg: '#FDE8E6',
  info: '#175CD3',
  infoBg: '#E6F0FF',
  official: '#0B2545',
  generated: '#7A4DD0',
  spacing,
  radius,
};

export const darkTheme: Theme = {
  mode: 'dark',
  bg: '#0B1220',
  surface: '#141E30',
  surfaceAlt: '#1E2B42',
  border: '#2C3B55',
  text: '#EDF2F8',
  textMuted: '#9AAEC6',
  primary: '#3B82F6',
  primaryText: '#FFFFFF',
  success: '#34D399',
  successBg: '#12372C',
  warning: '#FBBF24',
  warningBg: '#3D2E0B',
  danger: '#F87171',
  dangerBg: '#3E1A1A',
  info: '#60A5FA',
  infoBg: '#152C4D',
  official: '#60A5FA',
  generated: '#C4B5FD',
  spacing,
  radius,
};
