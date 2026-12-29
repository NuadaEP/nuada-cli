---
name: expo-tailwind-setup
description: Style Nuada Expo screens with NativeWind. Use when apps/mobile exists and the change is layout or visual design.
---

# expo-tailwind-setup

Mobile uses **Expo + NativeWind v4** (`apps/mobile/global.css`, `tailwind.config.js` with `nativewind/preset` plus `packages/ui/tailwind-preset.cjs`). Import `nuadaStyles` from `packages/ui` for class bundles aligned with web.

Generate screens and components with `nuada make:page --mobile` and `nuada make:component --mobile` before editing NativeWind classes.