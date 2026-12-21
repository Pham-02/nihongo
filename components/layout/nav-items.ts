import {
  BookOpen,
  BookText,
  Languages,
  LayoutDashboard,
  Layers,
  LineChart,
  PenLine,
  Search,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/review/", label: "Review", icon: Layers },
  { href: "/kana/", label: "Kana", icon: Languages },
  { href: "/vocabulary/", label: "Vocabulary", icon: BookText },
  { href: "/kanji/", label: "Kanji", icon: PenLine },
  { href: "/grammar/", label: "Grammar", icon: BookOpen },
  { href: "/reading/", label: "Reading", icon: BookText },
  { href: "/dictionary/", label: "Dictionary", icon: Search },
  { href: "/stats/", label: "Statistics", icon: LineChart },
  { href: "/settings/", label: "Settings", icon: Settings },
];
