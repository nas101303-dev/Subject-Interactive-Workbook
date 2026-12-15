import type { CoverKey } from '../types';

export const HERO_IMAGE_PATH = '/src/assets/images/hero_onshore_operations_1797322140457.jpg';

export const SUBJECT_COVER_ASSETS: Record<
  CoverKey,
  {
    label: string;
    imageUrl: string | null;
    fallbackClass: string;
  }
> = {
  optics: {
    label: 'Wellhead & Pressure Control',
    imageUrl: '/src/assets/images/subject_wellhead_drilling_1797322140097.jpg',
    fallbackClass: 'from-slate-800 via-blue-900 to-slate-900',
  },
  geometry: {
    label: 'Surface Separation & Piping',
    imageUrl: '/src/assets/images/subject_process_piping_1797322140485.jpg',
    fallbackClass: 'from-slate-700 via-slate-800 to-blue-950',
  },
  studio: {
    label: 'Onshore Training Facility',
    imageUrl: '/src/assets/images/hero_onshore_operations_1797322140457.jpg',
    fallbackClass: 'from-slate-800 via-slate-700 to-slate-900',
  },
  minimal: {
    label: 'Technical Blueprint Grid',
    imageUrl: null,
    fallbackClass: 'from-slate-100 via-slate-200 to-blue-100',
  },
};
