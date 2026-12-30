# Changelog

All notable changes to this plugin are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.2] - 2026-12-30

### Fixed
- **A missing measurement no longer removes an accessory.** When the unit left one
  out, or did not answer one request (central fan, Wi-Fi status), the accessory was
  removed from HomeKit and created again at the next poll, so it could lose its room
  and automations. An incomplete answer right after a restart could do this to nearly
  all of them. An accessory now keeps its last value, and is removed only when its
  feature is turned off in the settings, or when 60 answers in a row lack its room.
- **A failed command is no longer shown as done.** A boost or a profile that the unit
  refused, or never received, stayed on in the Home app until the next successful
  poll. The failure is now reported to HomeKit, which keeps the previous value.
- An empty value (`null`) from the unit is no longer shown as 0, in HomeKit or over
  MQTT.

## [1.2.1] - 2026-12-30

### Added
- **Rooms are chosen by name in the settings page**: the per-room settings (boost
  overrides, maximum flow) offer a menu of the rooms read from the unit, instead of
  asking for a room ID. Saved settings do not change. When the unit cannot be
  reached, the page says why and shows the IDs as before.
- **`roomMaxFlowRates`**: the flow (m³/h) shown as 100 % on a room's ventilation
  fan, per room, in the settings page or in `config.json`. A vent can go above its
  nominal flow, and its fan used to stay at 100 % from there. Rooms without a value
  still use their nominal flow. The Eve and MQTT values do not change.

### Fixed
- **Room ventilation fans** are now declared to HomeKit exactly like the profile
  fans, so that the Home app can show the same fan tile for both. Their speed
  (the room's current flow in % of its nominal flow) was read-only, while HomeKit
  defines a fan's speed as writable. The tile is still display only: a speed set
  from HomeKit is never sent to the unit, and the real flow is shown again about
  a second later. Existing accessories keep their room and automations, and the
  m³/h values shown in Eve do not change.
- **Room names sent to HomeKit** now follow the Renson app. When a room was
  renamed there, only the name used inside Homebridge changed: HomeKit kept
  receiving the old one for every accessory of that room, so two rooms that once
  shared a name could not be told apart (two `SDB Ventilation` fans, for
  example). Names left over from earlier versions are corrected at the first
  refresh.
- Renaming a room no longer makes every refresh fail on Homebridge 1.8, which
  has no `updateDisplayName()`.
- The plugin's own settings page, with its room list, was never shown: `customUi`
  was set in `package.json`, while Homebridge UI reads it in `config.schema.json`.
  That page is gone; the standard form is used, with the room menus added to it.

### Notes
- The Home app keeps the name it stored when an accessory was added. Rename the
  existing tiles there once; their room and automations are not affected.

## [1.1.2] - 2026-12-20

### Fixed
- **Room discovery in the configuration UI** ("Découvrir les pièces") always
  answered "Aucune pièce trouvée": it expected `room` to be an array, while the
  Healthbox 3 API returns an object keyed by room id. It now reads the rooms
  exactly like the plugin does, so the ids offered in the boost-override table
  are the ones the plugin matches `roomBoostOverrides` against.
- The discovery result message (rooms found, or the error) is now actually
  displayed: an inline `display: none` hid it in every case.
- Boost overrides in the configuration UI: an override whose room is given by
  name is shown on that room, and one whose room is not reported by the unit is
  kept (marked "pièce introuvable") instead of being dropped on the next save.
  Removing every override row and saving now really clears
  `roomBoostOverrides` (Homebridge UI merges the saved object, so the key used
  to be left untouched).

## [1.1.1] - 2026-12-20

### Fixed
- **Node.js 26 support declared** (`engines.node: ^20 || ^22 || ^24 || ^26`).
  Homebridge running on Node 26 no longer logs *"The plugin
  "homebridge-renson-healthbox3" requires a Node.js version of ^20 || ^22 || ^24
  which does not satisfy the current Node.js version"*, and `npm install` no
  longer reports `EBADENGINE` (or fails outright with `engine-strict=true`).

### Notes
- No code change. The plugin is plain JavaScript and its dependencies (`mqtt`,
  `@homebridge/plugin-ui-utils`) ship no native add-ons. Verified on Node.js
  26.15.1 with Homebridge 2.5.1 against a simulated Healthbox: accessory
  creation, HomeKit boost control, MQTT publishing, clean shutdown and the
  custom configuration UI server all work as expected.

## [1.1.0] - 2026-06-09

### Changed
- **Tiered polling** of the Healthbox local API. Each refresh cycle now issues
  only the two endpoints whose data actually changes — `/v2/api/data/current`
  (all room sensors, IAQ, flows, profiles) and `/v2/device/fan` (central fan) —
  instead of ~9 calls every cycle. This cuts the request load on the unit's
  embedded controller by roughly 70–80 %, reducing intermittent `502 Bad
  Gateway` responses and sensor stalls.
- **Boost endpoints** are polled on demand: only for rooms with an active boost,
  plus a lightweight full sweep at most once per minute to catch boosts started
  from the Renson app or the physical button. Boost triggered from HomeKit is
  watched immediately so the countdown is accurate without waiting for a sweep.
- **Quasi-static data** is decoupled from the fast loop: firmware/Wi-Fi status
  are fetched at startup and refreshed every 30 minutes; the device error list
  every 5 minutes.

### Notes
- No configuration changes required; fully backward compatible.
- Declares Homebridge 2.x compatibility (`engines.homebridge: ^1.8.0 || ^2.0.0`).

## [1.0.1] - 2026-05-31

### Added
- Initial public release: room temperature/humidity/CO₂/VOC and air-quality
  index sensors, per-room ventilation rate and flow, central fan metrics
  (voltage, pressure, flow, power, RPM), boost switches and profile control,
  optional MQTT publishing, and child-bridge support.
