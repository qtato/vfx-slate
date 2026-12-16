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

## Google Sign-In & Live Share Codes (Free Firebase Spark Tier)
1. Create a free project at [console.firebase.google.com](https://console.firebase.google.com).
2. Enable **Authentication → Sign-in method → Google**, and add `qtato.github.io` under **Authentication → Settings → Authorized domains**.
3. Create **Cloud Firestore** and paste the rules from `firestore.rules` into **Firestore → Rules**.
4. Register a **Web App** in Project Settings and paste `firebaseConfig` into `src/config/firebaseConfig.ts`.
