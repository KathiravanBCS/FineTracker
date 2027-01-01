import type { IconName } from '../components/ui';
import type { LoanType } from './types';

export const loanTypeInfo: Record<LoanType, { label: string; icon: IconName }> = {
  HOME: { label: 'Home', icon: 'home-outline' },
  VEHICLE: { label: 'Vehicle', icon: 'car-outline' },
  PERSONAL: { label: 'Personal', icon: 'person-outline' },
  GOLD: { label: 'Gold', icon: 'diamond-outline' },
  EDUCATION: { label: 'Education', icon: 'school-outline' },
  CARD: { label: 'Card EMI', icon: 'card-outline' },
  OTHER: { label: 'Other', icon: 'ellipsis-horizontal-outline' },
};
