import {
  Briefcase,
  Car,
  Coffee,
  Dumbbell,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Laptop,
  Plane,
  PlusCircle,
  Repeat,
  RotateCcw,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
  type LucideProps,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  utensils: Utensils,
  'shopping-basket': ShoppingBasket,
  car: Car,
  home: Home,
  zap: Zap,
  'shopping-bag': ShoppingBag,
  repeat: Repeat,
  'heart-pulse': HeartPulse,
  plane: Plane,
  film: Film,
  'graduation-cap': GraduationCap,
  tag: Tag,
  briefcase: Briefcase,
  laptop: Laptop,
  'trending-up': TrendingUp,
  'rotate-ccw': RotateCcw,
  'plus-circle': PlusCircle,
  coffee: Coffee,
  smartphone: Smartphone,
  gift: Gift,
  wallet: Wallet,
  dumbbell: Dumbbell,
};

interface CategoryIconProps extends Omit<LucideProps, 'name'> {
  name?: string | null;
}

export function CategoryIcon({ name, strokeWidth = 1.75, ...props }: CategoryIconProps) {
  const Icon = (name && ICON_MAP[name]) || Tag;
  return <Icon strokeWidth={strokeWidth} {...props} />;
}
