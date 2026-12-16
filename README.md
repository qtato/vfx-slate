# VFX Slate — On-Set VFX & Post-Production Supervision App

A mobile-first Expo (React Native) application for VFX Supervisors, On-Set Data Wranglers, and Post-Production teams. Works **100% offline** on set with optional **Supabase** team cloud sync.

## Features
- **Project → Scene → Shot Hierarchy**: Organize shoot days, scenes, slates, takes, and shot statuses (`PREP`, `SHOOTING`, `WRAPPED`).
- **On-Set & Post-Production Checklists**:
  - **Lighting, HDRI & Color Ref**: Chrome/18% Gray Spheres, Macbeth Chart, 360° Bracketed HDRI, Practicals Notes.
  - **Plates, Camera & Matchmove**: Clean Plate, Camera Telemetry, Lens Distortion Grid, Tracking Markers, Witness Cams.
  - **Subject Reference (All Angles)**: Orthographic stills (Front/Back/L/R), 360° All-Angle Orbit stills, Macro Textures, Continuity, Scale Reference.
  - **3DGS Video & Photogrammetry**: Subject Orbital Video Passes, Set Walk-Through Video, Locked Exposure/WB/Focus, Fast Shutter, LiDAR/Scale Bars, Clean Overlap.
  - **Post-Production Turnover & DIT**: Slate/Roll/Card Numbers, DIT Checksum, Chroma Key Check, Look-Dev Brief.
- **Camera & Lens Data Sheet**: Log body, sensor, lens, focal length, T-stop, shutter, FPS, ISO, WB, height, tilt, focus distance, and copy setup from the previous shot in 1 tap.
- **Reference Media & Notes**: Attach tagged photos/videos (Slate, Chrome/Gray Ball, Subject Angles, 3DGS Sweep) + On-Set & Post-Production turnover notes.
- **Exports**: Printable **PDF Report**, **CSV Shot Sheet**, and **JSON Backup / Import**.

## Running the App
```powershell
# Start Expo dev server (scan QR code with Expo Go on iOS/Android)
npx.cmd expo start

# Run Web Preview
npx.cmd expo start --web
```

## Optional Team Cloud Sync (Supabase)
1. Create a free project at [supabase.com](https://supabase.com).
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Open **Sync & Export** in the app and enter your Project URL, Anon Key, and a shared Team Workspace Code.
