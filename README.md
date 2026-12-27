# KidCAD Studio

A playful, responsive, zero-login 3D toy and keychain designer for kids (ages 5–12), with printability guardrails for **Toybox Alpha**, **Toybox Luna**, and standard home FDM printers.

## Features
- **Sketch & Stamp (Ages 5–7):** 2D drawing & stamping canvas extruded into 3D with optional keychain loop.
- **Toy & Voxel Builder (Ages 6–10):** Snap-grid Block Builder with gravity check + modular Toy Assembler kits (Zoom Racer, Block Buddy, Star Hopper).
- **Shape Lab (Ages 9–12):** Tinkercad-style CSG modeling with `three-bvh-csg`, Solid/Hole toggle, Group/Merge & Ungroup.
- **9-Color Filament Palette & Nozzle Limiter:** Limit colors to 1, 2, 3, 4, or All (9) nozzles with auto-merge support.
- **Multi-Format Exports:** Binary STL (Z-up, mm), Wavefront OBJ, color-preserving 3MF, and multi-color STLs ZIP.
- **My Creations Gallery:** Local browser storage (`localStorage`) with live 3D thumbnail snapshots.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
```
Build output directory: `dist`
