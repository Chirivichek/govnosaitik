import {
  Globe,
  MessageCircle,
  Send,
  Twitch,
  Twitter,
  Youtube,
  type LucideIcon,
} from 'lucide-react';
import type { SocialIconType } from '../data/vtuberConfig';

/** Единый маппинг иконок соцсетей для главной, страницы соцсетей и админки. */
export const socialIcons: Record<SocialIconType, LucideIcon> = {
  twitch: Twitch,
  youtube: Youtube,
  telegram: Send,
  discord: MessageCircle,
  x: Twitter,
  globe: Globe,
};

export const socialIconOptions: Array<{ value: SocialIconType; label: string }> = [
  { value: 'twitch', label: 'Twitch' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'telegram', label: 'Telegram' },
  { value: 'discord', label: 'Discord' },
  { value: 'x', label: 'X / Twitter' },
  { value: 'globe', label: 'Другая платформа' },
];
