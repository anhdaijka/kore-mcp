import {
  Bookmark,
  BookOpen,
  Code2,
  Compass,
  GraduationCap,
  LayoutGrid,
  Receipt,
  Settings,
  ShieldCheck,
  Sun,
  TrendingUp,
  Wallet,
} from "lucide-react";

const ICON_MAP = {
  compass: Compass,
  "shield-check": ShieldCheck,
  "layout-grid": LayoutGrid,
  settings: Settings,
  wallet: Wallet,
  "trending-up": TrendingUp,
  "book-open": BookOpen,
  bookmark: Bookmark,
  "code-2": Code2,
  "graduation-cap": GraduationCap,
  sun: Sun,
  receipt: Receipt,
} as const;

interface AppIconProps {
  name: string;
  size?: number;
  className?: string;
}

export function AppIcon({ name, size = 18, className }: AppIconProps) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? LayoutGrid;
  return <Icon size={size} className={className} />;
}

interface SquircleIconProps {
  name: string;
  accentColor: string;
  size?: "sm" | "md" | "lg";
}

export function SquircleAppIcon({
  name,
  accentColor,
  size = "md",
}: SquircleIconProps) {
  const dims =
    size === "sm"
      ? "h-6 w-6 rounded-md"
      : size === "lg"
        ? "h-11 w-11 rounded-[12px]"
        : "h-9 w-9 rounded-[10px]";
  const iconSize = size === "sm" ? 13 : size === "lg" ? 22 : 18;

  return (
    <div
      className={`flex items-center justify-center text-white shadow-sm shrink-0 ${dims}`}
      style={{
        background: `linear-gradient(155deg, ${accentColor}, color-mix(in srgb, ${accentColor} 72%, #000))`,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28), 0 4px 10px -2px rgba(0,0,0,0.35)",
      }}
    >
      <AppIcon name={name} size={iconSize} />
    </div>
  );
}
