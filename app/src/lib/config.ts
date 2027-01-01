/**
 * Address of the FineTracker API, including `/api`. Set EXPO_PUBLIC_API_URL in `app/.env` for
 * local work, or in Render for the web build. On an Android emulator, localhost is the emulator
 * itself: use http://10.0.2.2:8050/api, or your computer's LAN address on a real phone.
 */
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8050/api'
).replace(/\/+$/, '');
