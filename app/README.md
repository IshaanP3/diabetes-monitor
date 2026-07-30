# Diabetes Tracker

An iPhone-first, local-first Expo app for recording blood glucose, weight, insulin, meals, and optional evidence photos. It uses three native bottom tabs: Charts, Add, and Log.

The app does not use Gemini, ChatGPT, another AI provider, a backend, an account, analytics, or cloud synchronization.

## Current features

- Expo SDK 57, Expo Router, native stacks and tabs, strict TypeScript, and SQLite.
- Glucose, weight, insulin, and meal records with editing, confirmed deletion, duplicate warnings, notes, and historical timestamps.
- A retained evidence photo on every record type; meals may additionally retain a scale-display photo.
- Five chart metrics, seven periods, immediate single-point rendering, list alternatives, and mathematical trend summaries.
- A red banner when the latest glucose value is below 70 mg/dL or above 180 mg/dL. This is a fixed general reference range, not an individualized clinical target.
- An offline type-ahead catalog of 5,431 foods with carbohydrate and total sugar per 100 g.
- CSV preview and explicit iOS share-sheet export.

## Food catalog

The bundled catalog is generated from the USDA FoodData Central **FNDDS 2021–2023 JSON release dated October 31, 2024**. FoodData Central publishes downloadable JSON and CSV datasets, and its nutrient units are expressed per 100 g.

- Dataset page: <https://fdc.nal.usda.gov/download-datasets/>
- Source archive: <https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_json_2024-10-31.zip>
- Generated catalog: `src/data/usda-food-catalog.json`
- Generator: `scripts/generate-food-catalog.mjs`

The generator keeps only foods containing both nutrient ID `1005` (carbohydrate by difference) and nutrient ID `2000` (total sugars). It stores the FoodData Central ID, description, carbohydrate, and total sugar. The resulting app search is entirely offline.

To regenerate after downloading and extracting the archive:

```powershell
npm.cmd run food-catalog:generate -- path\to\surveyDownload.json
```

Preparation method and specific products can differ from a catalog entry, so meal totals remain visibly labeled as estimates.

## Glucose warning

The Charts page examines only the most recent glucose record:

- Below `70 mg/dL`: low banner.
- Above `180 mg/dL`: high banner.
- `mmol/L` entries are converted mathematically before comparison.

The CDC describes glucose below 70 mg/dL as low and presents 70–180 mg/dL as a common time-in-range reference for many people with diabetes. Individual targets vary and must come from the user’s clinician.

- <https://www.cdc.gov/diabetes/treatment/index.html>
- <https://www.cdc.gov/diabetes/treatment/continuous-glucose-monitors.html>

## Windows setup

```powershell
npm.cmd install
npm.cmd run verify
npx.cmd expo-doctor
npm.cmd start
```

This computer blocks PowerShell `.ps1` npm shims, so examples use `npm.cmd` and `npx.cmd`; changing the execution policy is unnecessary.

To open the app in Expo Go:

1. Put the iPhone and computer on the same Wi-Fi.
2. Run `npm.cmd start`.
3. Press `s` if the terminal is targeting a development build instead of Expo Go.
4. Scan the QR code with the iPhone Camera app.

If LAN discovery fails, use `npm.cmd start -- --tunnel`.

## Storage and photos

SQLite stores event time as UTC epoch milliseconds plus the original timezone name and offset. Original entered units are preserved.

Evidence photos are copied into app-controlled document storage and their local URI is stored with the record. They are shown on the record-detail screen and removed when that record is deleted. “Delete all app data” removes every record and the complete evidence-photo directory.

Camera access is requested only when the user opens a record camera. The app captures still images and requests neither microphone nor broad photo-library access. Photos are not analyzed or uploaded.

Expo Go SQLite is not configured for full database encryption. Review encrypted-at-rest storage before using real health information.

## Project structure

```text
src/app/           Expo Router routes and layouts
src/screens/       Screen workflows
src/components/    Native, accessible reusable UI
src/domain/        Models, validation, trends, warnings, conversion
src/database/      SQLite migrations and repository
src/data/          Generated offline USDA catalog
src/services/      Catalog search, photo storage, CSV export
scripts/           Catalog generation and project utilities
```

Repository writes publish a local invalidation event so Charts and Log refresh immediately without a global state library.

## Verification

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run format:check
npx.cmd expo-doctor
npx.cmd expo export --platform ios
```

Manual iPhone checks should cover:

- Creating, editing, restarting, and deleting all record types.
- Taking, replacing, viewing, and deleting evidence photos.
- Camera denial and continuing without a photo.
- Food type-ahead narrowing and USDA result selection.
- Meal totals for multiple food weights.
- Latest-glucose banners for both units and boundary values.
- One-point and multiple-point charts, every period, and list parity.
- Maximum Dynamic Type, VoiceOver, reduced motion, safe areas, and keyboard visibility.
- CSV selection, preview, and share-sheet output.

## Development builds and TestFlight

`eas.json` includes development, preview, and production profiles. Before a real build, replace the placeholder bundle identifier `com.yourname.diabetesmonitor`, app icon, splash art, and store copy.

```powershell
npx.cmd eas-cli@latest build --platform ios --profile development
npx.cmd eas-cli@latest build --platform ios --profile production
npx.cmd eas-cli@latest submit --platform ios --profile production
```

Apple credentials, paid enrollment, App Store Connect setup, certificates, submission, and TestFlight review remain user-controlled steps. No build or submission has been performed.
