import { EmoteDef, EmoteType } from '../types';

export const EMOTES: EmoteDef[] = [
  {
    id: 'target',
    label: 'Target locked',
    badgeText: 'Target locked',
    icon: 'TGT',
    color: '#E04F54',
  },
  {
    id: 'gg',
    label: 'Good game',
    badgeText: 'Good game',
    icon: 'GG',
    color: '#A855F7',
  },
  {
    id: 'overload',
    label: 'Overload',
    badgeText: 'Overload',
    icon: 'OVR',
    color: '#4DA6E8',
  },
  {
    id: 'fire',
    label: 'On fire',
    badgeText: 'On fire',
    icon: 'FIR',
    color: '#F97316',
  },
  {
    id: 'shield',
    label: 'Shields up',
    badgeText: 'Shields up',
    icon: 'SHD',
    color: '#38B778',
  },
  {
    id: 'dust',
    label: 'Outpaced',
    badgeText: 'Outpaced',
    icon: 'BST',
    color: '#E8A32A',
  },
];

export function getEmoteById(id: EmoteType): EmoteDef {
  return EMOTES.find((e) => e.id === id) || EMOTES[0];
}
