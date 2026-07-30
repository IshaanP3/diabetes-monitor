import { AppScreen } from '@/components/app-screen';
import { BodyText, Card, SectionTitle } from '@/components/card';
import { InfoBanner } from '@/components/info-banner';

export function PrivacyScreen() {
  return (
    <AppScreen>
      <InfoBanner
        tone="warning"
        title="Use fictional data in Expo Go"
        message="Expo Go is a development environment. Use fictional records until the storage and privacy design has received professional review."
      />
      <Card>
        <SectionTitle>Local-first storage</SectionTitle>
        <BodyText>
          Structured records are stored in the app’s local SQLite database. There is no account,
          automatic synchronization, analytics, cloud nutrition request, or photo upload.
        </BodyText>
        <BodyText>
          Expo Go SQLite is not configured for full database encryption. Stronger at-rest protection
          must be evaluated in a development build.
        </BodyText>
      </Card>
      <Card>
        <SectionTitle>Evidence photos</SectionTitle>
        <BodyText>
          Camera access is requested only when you open a record camera. The app captures still
          images and does not request microphone or broad photo-library access.
        </BodyText>
        <BodyText>
          A captured photo is retained in app-controlled storage and linked to its glucose, weight,
          insulin, or meal data point. Meal records may also retain a scale-display photo. Photos
          remain on the device until the record or all app data is deleted.
        </BodyText>
      </Card>
      <Card>
        <SectionTitle>Offline food catalog</SectionTitle>
        <BodyText>
          Food type search uses a bundled copy of USDA FoodData Central FNDDS 2021–2023 containing
          carbohydrate and total-sugar values per 100 grams. Typing and selecting food does not send
          the query over the network.
        </BodyText>
        <BodyText>
          Opening the USDA source button launches the public FoodData Central website. Nutrition
          values remain estimates because preparation and individual products can differ.
        </BodyText>
      </Card>
      <Card>
        <SectionTitle>Medical boundaries</SectionTitle>
        <BodyText>
          This app is a tracking and informational tool. A red chart banner compares only the latest
          glucose value with a fixed general 70–180 mg/dL reference range. It is not a diagnosis or
          personalized target and does not calculate insulin, recommend medication, predict
          emergencies, or replace a healthcare professional.
        </BodyText>
        <BodyText>Follow the care plan provided by your healthcare professional.</BodyText>
      </Card>
      <Card>
        <SectionTitle>Compliance</SectionTitle>
        <BodyText>
          No claim is made that this app complies with HIPAA, GDPR, medical-device rules, or another
          legal framework. Professional legal, privacy, security, and clinical review is required
          before real-world distribution.
        </BodyText>
      </Card>
    </AppScreen>
  );
}
