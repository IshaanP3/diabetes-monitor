# Diabetes Tracker

An iPhone-first, local-first diabetes tracking app built with Expo and React Native.

The app records blood glucose, weight, insulin, meals, and optional evidence photos. It includes accessible native navigation, SQLite persistence, charts and trend summaries, an offline searchable USDA food catalog, and CSV sharing.

## App source

The Expo project is in [`app/`](app/). See the [complete app documentation](app/README.md) for features, architecture, privacy details, setup, testing, and EAS build instructions.

## Quick start

```powershell
cd app
npm.cmd install
npm.cmd run verify
npx.cmd expo-doctor
npm.cmd start
```

Scan the displayed QR code with an iPhone running Expo Go. If local-network discovery fails, run:

```powershell
npm.cmd start -- --tunnel
```

## Current status

- Expo SDK 57 with Expo Router
- Local SQLite storage with no account or cloud synchronization
- 29 automated tests
- Expo Doctor: 20/20 checks passed
- iOS production export verified

This repository is a test application and has not been submitted to the App Store.
