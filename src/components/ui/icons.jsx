// Ikon garis sederhana (inline SVG, stroke 1.8) agar tidak menambah library.
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const make = (d) => function Icon({ size = 20, ...p }) {
  return <svg {...base} width={size} height={size} {...p}>{d}</svg>;
};

export const IconHome = make(<><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>);
export const IconBook = make(<><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z" /><path d="M4 21V5" /></>);
export const IconNote = make(<><path d="M5 3h14v18H5z" /><path d="M9 8h6M9 12h6M9 16h3" /></>);
export const IconRevision = make(<><path d="M3 12a9 9 0 0115-6.7L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 01-15 6.7L3 16" /><path d="M3 21v-5h5" /></>);
export const IconFile = make(<><path d="M14 3H6a1 1 0 00-1 1v16a1 1 0 001 1h12a1 1 0 001-1V8z" /><path d="M14 3v5h5" /></>);
export const IconUser = make(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></>);
export const IconUsers = make(<><circle cx="9" cy="8" r="3.5" /><path d="M2 20a7 7 0 0114 0" /><path d="M16 4.5a3.5 3.5 0 010 7M18 20a7 7 0 00-3-5.7" /></>);
export const IconChart = make(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>);
export const IconActivity = make(<><path d="M3 12h4l3-8 4 16 3-8h4" /></>);
export const IconSearch = make(<><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>);
export const IconBell = make(<><path d="M6 9a6 6 0 0112 0c0 6 2 7 2 7H4s2-1 2-7z" /><path d="M10 20a2 2 0 004 0" /></>);
export const IconEye = make(<><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>);
export const IconEyeOff = make(<><path d="M3 3l18 18" /><path d="M10.6 5.1A9.7 9.7 0 0112 5c6 0 10 7 10 7a17 17 0 01-3.2 4M6.5 6.6C3.6 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 004.4-1.1" /></>);
export const IconPlus = make(<><path d="M12 5v14M5 12h14" /></>);
export const IconUpload = make(<><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 20h16" /></>);
export const IconDownload = make(<><path d="M12 4v12M7 11l5 5 5-5" /><path d="M4 20h16" /></>);
export const IconCheck = make(<><path d="M5 12l5 5 9-10" /></>);
export const IconX = make(<><path d="M6 6l12 12M18 6L6 18" /></>);
export const IconMenu = make(<><path d="M4 6h16M4 12h16M4 18h16" /></>);
export const IconChevronDown = make(<><path d="M6 9l6 6 6-6" /></>);
export const IconAlert = make(<><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18v.5" /></>);
export const IconEdit = make(<><path d="M4 20h4L19 9l-4-4L4 16z" /></>);
export const IconTrash = make(<><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>);
export const IconLogout = make(<><path d="M9 4H5v16h4" /><path d="M16 8l4 4-4 4M20 12H9" /></>);
