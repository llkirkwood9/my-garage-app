# Wrenchkeeper

A fully local Expo / React Native app for tracking vehicle maintenance. Everything is kept on the device:
SQLite for data, the app's document folder for photos and files. There is no server and no account. The only
internet use is NHTSA's public VIN and recall lookups (`src/Lib/Nhtsa.ts`), each only when its button is tapped.

## Features

- **Multiple vehicles**, each with a photo, VIN, plate and odometer. A typed or scanned VIN can fill in the
  year, make, model and trim.
- **Maintenance history** with category, date, odometer, cost, shop, notes and receipts. One record can hold
  several services, each with its own category and cost. Services and shops used before are suggested.
- **Warranties** on a record, by date, odometer or both, with a notification before one runs out.
- **Fuel log** with economy (mpg or L/100 km) between full tanks.
- **Costs** by month and category, and per mile, for all time, 12 months or this year.
- **Other expenses** such as insurance and parking, once or repeating.
- **Tires**: tread and pressure per wheel, rotations and new sets, with an estimate of when they'll need replacing.
- **Trips** by purpose, with the distance driven for each.
- **Recalls** for a vehicle's model, each of which can become a reminder.
- **Search** across every vehicle, archived ones included.
- **Reminders** due by date, by odometer, or whichever comes first, optionally repeating. Marking one
  done rolls it forward and can log it as maintenance.
- **Inspections** from an editable standard checklist, each item Green / Yellow / Red / N/A with
  notes and attachments. Yellow and red items get a follow-up reminder (defaults 30 / 7 days, set in
  Settings, overridable per item) until marked dealt with or re-checked by a later inspection.
- **Log repair** on a yellow or red item opens a maintenance record with its name and notes, and marks
  it dealt with once saved.
- **Service schedule**: tick common services to add repeating reminders, with editable intervals.
- **Documents** such as insurance and registration, with attachments and an optional expiry date.
- **Specs & parts**: a reference list of oil, tires, filters and anything else.
- **Attachments** on records, inspection items and documents: photos, PDF, Word, Excel, CSV, RTF and
  text files up to 25 MB. Printed reports include the photos and list the other files by name.
- **Estimated dates** for mileage reminders, from how far the vehicle is usually driven, with a monthly
  prompt to update the odometer when no reading has been logged.
- **Archive** a vehicle that was sold or put away: its history stays, its notifications stop.
- **CSV export** of a vehicle's maintenance history.
- **Local notifications**: a heads-up before and on each due date, inspection follow-ups, document expiry, and an
  alert when a logged odometer reading reaches a mileage reminder. Tapping one opens the vehicle or
  inspection; Snooze brings it back tomorrow, and Done on a reminder opens the sheet that marks it done.
- **App lock** (off by default) with the device's face, fingerprint or passcode.
- **Icon shortcuts**: hold the app's icon to log fuel or maintenance, or update an odometer.
- **Printing**: a full vehicle report with the sections you pick, a vehicle's maintenance history, a single record, or an inspection, with or without
  attachments, to a printer (AirPrint / Android print) or as a shareable PDF.
- **Backup and restore**: one `.wrenchkeeper` file with every record, attachment and setting, saved through the
  share sheet. Restoring replaces what is in the app.

## Version

`YYYY.MM.<build>`, set by `app.config.js` from `version.json`, which only the release workflow writes.
Any other build is the month's build 0. `src/Lib/Version.ts` is where the app reads it.

## Running

The project is on Expo SDK 58. The quickest way to run it is the Expo Go app, which must support the
same SDK:

```powershell
npm install
npx expo start --go
```

Scan the QR code with the phone. Local notifications work in Expo Go, with a warning that remote
push doesn't (the app doesn't use it). The app's own icon, splash screen and permission messages
only show in a development build, and the icon
shortcuts only work in one:

```powershell
npx eas-cli@latest build --profile development --platform ios
npx expo start
```

Or locally on a Mac / with Android Studio: `npx expo run:ios` / `npx expo run:android`. Make a new
development build after an SDK upgrade or a new native package.

### In a browser

```powershell
npm run web
```

opens the app at http://localhost:8081. `npx expo export --platform web` builds a static site in
`dist/` that any static host can serve (route every path to `index.html`). In the browser:

- Data lives in that browser only: SQLite (WebAssembly) for records, `localStorage` for settings,
  IndexedDB for photos. Clearing site data erases it.
- The database is opened asynchronously there, because SQLite's synchronous calls need a
  cross-origin isolated page; `RunInTransaction` stands in for exclusive transactions, which the
  web build doesn't have.
- No notifications, app lock, icon shortcuts or VIN scanning; reminders and follow-ups show on the Reminders tab.
- Photos come from the file picker (or the camera on a phone browser).
- Print opens the browser's print dialog, which also saves PDFs.

Before pushing:

```powershell
npx tsc --noEmit; npx expo lint
```

## Layout

Follows the app half of the CFS blueprint, with what was `shared/` folded into `src/`:

```
src/app/         Expo Router route stubs
src/Pages/       screen markup
src/Components/  Elements/ (primitives) and per-feature components
src/Hooks/       one hook per screen (useX.ts) plus app hooks (UseX.ts)
src/Services/    database reads/writes, one file per table; never throw (CallDb)
src/Lib/         pure rules, formatting, limits, database, notifications, photos, print
src/Models/      one type per entity
src/Context/     settings
```

Schema changes go at the end of `MIGRATIONS` in `src/Lib/Database.ts`; never edit a shipped one.
A new table also goes in `TABLES` in `src/Services/BackupServices.ts`, or backups will miss it.
Photos are stored by file name only, because iOS moves the app folder on update.

## Icon and colours

The icon, Android adaptive layers and splash image are drawn by `scripts/make_icons.py`
(`python scripts/make_icons.py assets/images`, needs Pillow). The accent colour is Tailwind green
(`green-700`, `green-600` in dark mode); sky blue is kept only for informational toasts and badges.
