import {
  Ban,
  Bell,
  CalendarClock,
  CalendarDays,
  ChartLine,
  ChartNoAxesColumn,
  Clock,
  Heart,
  History,
  Images,
  LayoutDashboard,
  ListChecks,
  MessageSquareQuote,
  Scissors,
  Settings,
  Sun,
  Tags,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@noir/shared';
import type { TranslationKey } from '@/i18n';

export interface DashNavItem {
  /** URL segment under the role's base path ('' = index). */
  segment: string;
  label: TranslationKey;
  icon: LucideIcon;
}

export interface DashNavGroup {
  label: TranslationKey;
  items: DashNavItem[];
}

export const dashboardNav: Record<Role, DashNavGroup[]> = {
  customer: [
    {
      label: 'dashboard.groups.main',
      items: [
        { segment: '', label: 'dashboard.nav.overview', icon: LayoutDashboard },
        { segment: 'upcoming', label: 'dashboard.nav.upcoming', icon: CalendarClock },
        { segment: 'history', label: 'dashboard.nav.history', icon: History },
        { segment: 'favorites', label: 'dashboard.nav.favorites', icon: Heart },
        { segment: 'reviews', label: 'dashboard.nav.myReviews', icon: MessageSquareQuote },
        { segment: 'profile', label: 'dashboard.nav.profile', icon: UserRound },
      ],
    },
  ],
  barber: [
    {
      label: 'dashboard.groups.main',
      items: [
        { segment: '', label: 'dashboard.nav.today', icon: Sun },
        { segment: 'appointments', label: 'dashboard.nav.upcoming', icon: CalendarClock },
        { segment: 'calendar', label: 'dashboard.nav.calendar', icon: CalendarDays },
        { segment: 'schedule', label: 'dashboard.nav.schedule', icon: Clock },
        { segment: 'blocked', label: 'dashboard.nav.blockedTime', icon: Ban },
        { segment: 'customers', label: 'dashboard.nav.customers', icon: Users },
        { segment: 'stats', label: 'dashboard.nav.stats', icon: ChartNoAxesColumn },
        { segment: 'profile', label: 'dashboard.nav.profile', icon: UserRound },
      ],
    },
  ],
  admin: [
    {
      label: 'dashboard.groups.main',
      items: [
        { segment: '', label: 'dashboard.nav.overview', icon: LayoutDashboard },
        { segment: 'analytics', label: 'dashboard.nav.analytics', icon: ChartLine },
        { segment: 'appointments', label: 'dashboard.nav.appointments', icon: ListChecks },
      ],
    },
    {
      label: 'dashboard.groups.business',
      items: [
        { segment: 'barbers', label: 'dashboard.nav.barbers', icon: Scissors },
        { segment: 'customers', label: 'dashboard.nav.customers', icon: Users },
        { segment: 'services', label: 'dashboard.nav.services', icon: ListChecks },
        { segment: 'categories', label: 'dashboard.nav.categories', icon: Tags },
        { segment: 'schedules', label: 'dashboard.nav.schedule', icon: Clock },
        { segment: 'blocked', label: 'dashboard.nav.blockedTime', icon: Ban },
      ],
    },
    {
      label: 'dashboard.groups.content',
      items: [
        { segment: 'reviews', label: 'dashboard.nav.reviews', icon: MessageSquareQuote },
        { segment: 'gallery', label: 'dashboard.nav.gallery', icon: Images },
      ],
    },
    {
      label: 'dashboard.groups.system',
      items: [
        { segment: 'notifications', label: 'dashboard.nav.notifications', icon: Bell },
        { segment: 'settings', label: 'dashboard.nav.settings', icon: Settings },
      ],
    },
  ],
};
