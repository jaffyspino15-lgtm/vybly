import React from 'react';
import {
  BookOpen,
  Cloud,
  Disc3,
  Feather,
  Flame,
  Leaf,
  Orbit,
  Radio,
  Square,
  Zap,
} from 'lucide-react';

const ICON_MAP = {
  cozy: Flame,
  cyberpunk: Zap,
  minimalist: Square,
  cottagecore: Leaf,
  y2k: Disc3,
  'dark-academia': BookOpen,
  'soft-girl': Cloud,
  futuristic: Orbit,
  vintage: Radio,
  scandinavian: Feather,
  // Also allow lookup by icon key name
  flame: Flame,
  zap: Zap,
  square: Square,
  leaf: Leaf,
  'disc-3': Disc3,
  'book-open': BookOpen,
  cloud: Cloud,
  orbit: Orbit,
  radio: Radio,
  feather: Feather,
};

export default function AestheticIcon({ slug, name, className = 'h-3.5 w-3.5' }) {
  const Icon = ICON_MAP[slug] || ICON_MAP[name] || Orbit;
  return <Icon className={className} aria-hidden="true" />;
}
