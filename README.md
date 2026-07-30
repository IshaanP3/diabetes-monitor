# Diabetes Tracker

[![Status: active prototype](https://img.shields.io/badge/status-active%20prototype-2563EB)](#project-status)
[![Tests: 29 passing](https://img.shields.io/badge/tests-29%20passing-22C55E)](#testing)
[![Expo SDK 57](https://img.shields.io/badge/Expo-SDK%2057-111827)](https://expo.dev/)
[![License: MIT](https://img.shields.io/badge/license-MIT-F59E0B)](app/LICENSE)

Diabetes Tracker is an iPhone-first mobile app for recording blood glucose, weight, insulin, meals, and supporting photos. It combines an accessible native interface with local SQLite storage, offline food search, trend visualization, and CSV export.

The project is designed around a simple constraint: health records should remain useful without requiring an account, internet connection, or cloud service. All core workflows run locally on the device.

## Why this project

Diabetes logs often spread information across handwritten notes, meal applications, camera rolls, and glucose meters. Diabetes Tracker brings those records into one timeline while preserving the context behind each entry.

The app focuses on three practical goals:

- make common entry flows easy to use on an iPhone;
- keep records and evidence photos available offline;
- present trends without inventing data between measurements.

## Product highlights

- Native **Charts**, **Add**, and **Log** tabs with separate navigation histories
- Glucose, weight, insulin, and multi-component meal records
- Editing, deletion confirmation, historical timestamps, notes, and duplicate detection
- Evidence photos linked directly to individual records
- Searchable offline catalog of 5,431 USDA foods
- Carbohydrate and total-sugar estimates calculated from confirmed food weights
- Seven chart periods, immediate single-point rendering, and list alternatives
- Ordinary least-squares trend summaries based only on recorded observations
- Latest-glucose banner using a fixed general reference range
- CSV preview and explicit iOS share-sheet export
- Dynamic Type support, VoiceOver labels, large touch targets, and reduced-motion handling

## Engineering highlights

### Local-first data model

Records are stored in SQLite with transactional migrations, foreign keys, cascading cleanup, and local invalidation events. Screen data refreshes immediately after repository writes without introducing a global state library.

Event timestamps preserve the UTC instant, original timezone identifier, and offset. Glucose and weight entries retain their original value and unit; conversions are calculated for display instead of overwriting source data.

### Evidence-photo lifecycle

Photos are captured only when the user opens a camera flow. Retained images are copied into app-controlled document storage, linked to their record, displayed on the detail screen, and removed when the record or all app data is deleted.

The app requests camera access only. It does not request microphone access or broad photo-library permission, and it does not upload or analyze photos.

### Offline nutrition search

Meal entry uses a generated catalog from the USDA FoodData Central FNDDS 2021–2023 release. Type-ahead search narrows the local dataset as the user types, and the selected food provides carbohydrate and total-sugar values per 100 grams.

The generator stores only the fields required by the app:

- FoodData Central ID
- food description
- carbohydrate per 100 g
- total sugar per 100 g

No Gemini, ChatGPT, cloud nutrition API, backend, or API key is required.

### Honest chart behavior

Charts display recorded observations as separate points rather than implying continuous measurements between entries. Trend calculations:

1. sort valid observations by their actual timestamp;
2. run ordinary least-squares regression against elapsed hours;
3. require at least two distinct timestamps;
4. classify the fitted change without extrapolating beyond the selected range.

Every chart has a textual summary and list-view alternative.

## Architecture

```text
Expo Router routes
        |
        v
Screen workflows ---- Accessible UI components
        |
        v
Domain validation, units, duplicate checks, and trends
        |
        v
SQLite repository ---- Photo storage ---- CSV export
        |
        v
Local iPhone storage
```

```text
app/
|-- src/app/          Routes, layouts, and native tab stacks
|-- src/screens/      Entry, chart, log, detail, export, and settings flows
|-- src/components/   Accessible reusable interface components
|-- src/domain/       Models, validation, unit conversion, trends, warnings
|-- src/database/     SQLite migrations, preferences, and repository
|-- src/services/     Food search, photo lifecycle, and CSV generation
|-- src/data/         Generated offline USDA food catalog
|-- scripts/          Food-catalog generation
|-- app.json          Expo application configuration
|-- eas.json          Development, preview, and production build profiles
`-- package.json      Scripts and pinned dependencies
```

## Run on an iPhone

Requirements:

- Node.js 20 or newer
- npm
- an iPhone with [Expo Go](https://apps.apple.com/app/expo-go/id982107779)
- the laptop and iPhone on the same Wi-Fi network

```powershell
git clone https://github.com/IshaanP3/diabetes-monitor.git
cd diabetes-monitor\app
npm ci
npx expo start --go
```

Scan the QR code with the iPhone Camera app. If the phone cannot reach the laptop over the local network, start Expo with a tunnel:

```powershell
npx expo start --go --tunnel
```

No environment file, account, database setup, API key, or external service is required. `node_modules`, Expo caches, and generated build output are intentionally not committed; `npm ci` recreates the required dependencies from `package-lock.json`.

## Testing

```powershell
cd app
npm run typecheck
npm run lint
npm test
npm run format:check
npx expo-doctor
npx expo export --platform ios
```

The current automated suite contains 29 tests covering:

- unit conversion and original-value preservation;
- locale-aware validation;
- duplicate detection and edit exclusion;
- chart periods and mathematical trends;
- glucose-warning boundaries;
- offline food search;
- CSV escaping and output.

The latest verified build passes TypeScript, ESLint, Prettier, all 29 tests, all 20 Expo Doctor checks, and an iOS production export.

## Project status

Current version: **0.1.0 — active prototype**

Completed:

- [x] Core local record creation, editing, and deletion
- [x] Evidence photos for every record type
- [x] Offline USDA food search and meal calculations
- [x] Charts, list alternatives, and trend summaries
- [x] CSV preview and sharing
- [x] Accessibility-oriented native UI
- [x] Development, preview, and production EAS profiles

Next steps:

- [ ] Complete a physical-device VoiceOver and maximum Dynamic Type audit
- [ ] Connect directly to supported Bluetooth-enabled glucose monitors for optional reading import
- [ ] Add opt-in AI photo detection for scale readings and meal identification, with user review before saving
- [ ] Replace the placeholder iOS bundle identifier
- [ ] Finalize App Store icon, splash artwork, and store copy
- [ ] Evaluate encrypted-at-rest storage in a development build
- [ ] Validate TestFlight installation and upgrade behavior

## Privacy and current limitations

- Records and retained photos remain on the device.
- The app has no account, analytics, advertising, cloud synchronization, or automatic upload.
- Expo Go SQLite is not configured for full database encryption.
- Nutrition values are reference estimates and can vary by product and preparation.
- The latest-glucose banner uses a fixed general range rather than an individualized clinical target.
- This repository is a test application and has not been submitted to the App Store.

Detailed implementation and build notes are available in [`app/README.md`](app/README.md).

## Data source

The bundled food catalog is generated from the USDA FoodData Central **FNDDS 2021–2023 JSON release dated October 31, 2024**.

- [FoodData Central datasets](https://fdc.nal.usda.gov/download-datasets/)
- [Source archive](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_json_2024-10-31.zip)

## License

Project code is available under the [MIT License](app/LICENSE).
