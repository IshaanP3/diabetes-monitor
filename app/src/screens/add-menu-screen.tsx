import { Link } from 'expo-router';

import { AccessibleButton } from '@/components/accessible-button';
import { AppScreen } from '@/components/app-screen';
import { BodyText, Card, SectionTitle } from '@/components/card';
import { InfoBanner } from '@/components/info-banner';

const actions = [
  {
    href: '/(tabs)/(add)/glucose',
    label: 'Add blood glucose',
    hint: 'Opens the manual blood glucose form',
    icon: 'drop.fill',
  },
  {
    href: '/(tabs)/(add)/insulin',
    label: 'Add insulin dose',
    hint: 'Opens the insulin recording form',
    icon: 'syringe.fill',
  },
  {
    href: '/(tabs)/(add)/weight',
    label: 'Add weight',
    hint: 'Opens the weight form',
    icon: 'scalemass.fill',
  },
  {
    href: '/(tabs)/(add)/meal',
    label: 'Add meal or snack',
    hint: 'Opens optional meal estimation',
    icon: 'fork.knife',
  },
] as const;

export function AddMenuScreen() {
  return (
    <AppScreen>
      <InfoBanner
        title="Tracking only"
        message="This app records information and may flag the latest glucose value against a general range. It does not recommend insulin."
      />
      <Card>
        <SectionTitle>What would you like to record?</SectionTitle>
        <BodyText>Choose one large button. You can review the details before saving.</BodyText>
      </Card>
      {actions.map((action) => (
        <Link key={action.href} href={action.href} asChild>
          <AccessibleButton {...action} />
        </Link>
      ))}
    </AppScreen>
  );
}
