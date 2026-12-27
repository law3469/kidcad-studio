import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useThree } from '@react-three/fiber';
import { OrbitControls, TransformControls, Text, Grid } from '@react-three/drei';
import * as THREE from 'three';
import {
  AlertTriangle,
  ArrowDownToLine,
  Maximize2,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { FloatingColorDock } from './FloatingColorDock';
import { useKidCadStore } from '../store/useKidCadStore';
import { BED_PRESETS, VOXEL_SIZE_MM } from '../utils/constants';
import {
  buildCsgGroupGeometry,
  buildPrimitiveGeometry,
  buildSketchColoredParts,
  buildToyPartGeometry,
  buildVoxelGeometry,
} from '../utils/geometryBuilder';
import { SceneObject, VoxelObject } from '../types/scene';
import { computePrintStats } from '../utils/exportPipeline';

/**
 * Helper to determine if a voxel has solid support straight down to Y=0.
 */
function getFloatingVoxelIds(objects: SceneObject[]): Set<string> {
  const voxels = objects.filter((o): o is VoxelObject => o.kind === 'voxel');
  const posSet = new Set(voxels.map((v) => `${v.gridPos[0]},${v.gridPos[1]},${v.gridPos[2]}`));
  const floating = new Set<string>();
  for (const v of voxels) {
    const [gx, gy, gz] = v.gridPos;
    if (gy <= 0) continue;
    let supported = false;
    // Direct column support check
    let curY = gy - 1;
    while (curY >= 0) {
      if (!posSet.has(`${gx},${curY},${gz}`)) {
        supported = false;
        break;
      }
      if (curY === 0) supported = true;
      curY--;
    }
    if (!supported) floating.add(v.id);
  }
  return floating;
}

const SceneObjectMesh: React.FC<{
  obj: SceneObject;
  isSelected: boolean;
  isOutOfBounds: boolean;
  isFloating: boolean;
  onRef?: (id: string, grp: THREE.Group | null) => void;
}> = ({ obj, isSelected, isOutOfBounds, isFloating, onRef }) => {
  const mode = useKidCadStore((s) => s.mode);
  const voxelTool = useKidCadStore((s) => s.voxelTool);
  const voxelSubTab = useKidCadStore((s) => s.voxelSubTab);
  const gravityCheck = useKidCadStore((s) => s.gravityCheck);
  const selectObject = useKidCadStore((s) => s.selectObject);
  const placeVoxel = useKidCadStore((s) => s.placeVoxel);
  const removeVoxel = useKidCadStore((s) => s.removeVoxel);
  const paintVoxel = useKidCadStore((s) => s.paintVoxel);
  const recolorSelected = useKidCadStore((s) => s.recolorSelected);
  const activeColor = useKidCadStore((s) => s.activeColor);

  const groupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    onRef?.(obj.id, groupRef.current);
    return () => onRef?.(obj.id, null);
  }, [obj.id, onRef]);

  // Build geometries memoized cleanly
  const singleGeo = useMemo(() => {
    if (obj.kind === 'primitive') return buildPrimitiveGeometry(obj.primitiveType, obj.text);
    if (obj.kind === 'voxel') return buildVoxelGeometry(obj.voxelKind, obj.voxelSize);
    if (obj.kind === 'toy_part') return buildToyPartGeometry(obj.partKind);
    if (obj.kind === 'csg_group') return buildCsgGroupGeometry(obj);
    return null;
  }, [
    obj.kind,
    obj.kind === 'primitive' ? obj.primitiveType : null,
    obj.kind === 'primitive' ? obj.text : null,
    obj.kind === 'voxel' ? obj.voxelKind : null,
    obj.kind === 'voxel' ? obj.voxelSize : null,
    obj.kind === 'toy_part' ? obj.partKind : null,
    obj.kind === 'csg_group' ? JSON.stringify(obj.children) : null,
  ]);

  const sketchParts = useMemo(() => {
    if (obj.kind !== 'sketch') return [];
    return buildSketchColoredParts(obj.sketch);
  }, [obj.kind, obj.kind === 'sketch' ? obj.sketch : null]);

  useEffect(() => {
    return () => {
      singleGeo?.dispose();
    };
  }, [singleGeo]);

  useEffect(() => {
    return () => {
      sketchParts.forEach((p) => p.geometry.dispose());
    };
  }, [sketchParts]);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();

    if (mode === 'voxel' && voxelSubTab === 'blocks' && obj.kind === 'voxel') {
      if (e.button === 2 || voxelTool === 'erase') {
        removeVoxel(obj.id);
        return;
      }
      if (voxelTool === 'paint') {
        paintVoxel(obj.id);
        return;
      }
      // Place adjacent voxel along clicked face normal
      const n = e.face?.normal;
      if (n) {
        const worldNormal = n.clone().applyEuler(new THREE.Euler(...obj.rotation)).round();
        const nextPos: [number, number, number] = [
          obj.gridPos[0] + Math.round(worldNormal.x),
          Math.max(0, obj.gridPos[1] + Math.round(worldNormal.y)),
          obj.gridPos[2] + Math.round(worldNormal.z),
        ];
        placeVoxel(nextPos);
      }
      return;
    }

    if (mode === 'voxel' && voxelSubTab === 'toys' && obj.kind === 'toy_part') {
      selectObject(obj.id, false);
      recolorSelected(activeColor);
      return;
    }

    selectObject(obj.id, e.shiftKey);
  };

  const handleContextMenu = (e: ThreeEvent<MouseEvent>) => {
    if (mode === 'voxel' && voxelSubTab === 'blocks' && obj.kind === 'voxel') {
      e.stopPropagation();
      e.nativeEvent.preventDefault();
      removeVoxel(obj.id);
    }
  };

  const showFloatingWarn = gravityCheck && isFloating && obj.kind === 'voxel';
  const emissiveColor = isOutOfBounds
    ? '#EF4444'
    : showFloatingWarn
    ? '#F59E0B'
    : '#000000';
  const emissiveIntensity = isOutOfBounds ? 0.55 : showFloatingWarn ? 0.45 : 0;

  return (
    <group
      ref={groupRef}
      position={obj.position}
      rotation={obj.rotation}
      scale={obj.scale}
      onPointerDown={handlePointerDown}
      onContextMenu={handleContextMenu}
    >
      {obj.kind === 'sketch' ? (
        sketchParts.map((part, idx) => (
          <mesh key={idx} geometry={part.geometry} castShadow receiveShadow>
            <meshStandardMaterial
              color={part.color}
              roughness={0.38}
              metalness={0.05}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        ))
      ) : singleGeo ? (
        <mesh geometry={singleGeo} castShadow receiveShadow>
          {obj.isHole ? (
            <meshStandardMaterial
              color="#94A3B8"
              transparent
              opacity={0.45}
              roughness={0.6}
              wireframe={false}
              emissive={isSelected ? '#38BDF8' : '#475569'}
              emissiveIntensity={isSelected ? 0.25 : 0.08}
            />
          ) : (
            <meshStandardMaterial
              color={obj.color}
              roughness={0.36}
              metalness={0.06}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
            />
          )}
        </mesh>
      ) : null}

      {/* Crisp selection outline (keeps filament color 100% true!) */}
      {isSelected && singleGeo && !obj.isHole && (
        <lineSegments>
          <edgesGeometry args={[singleGeo, 28]} />
          <lineBasicMaterial color="#0EA5E9" transparent opacity={0.85} />
        </lineSegments>
      )}

      {/* Hole outline ring indicator */}
      {obj.isHole && singleGeo && (
        <mesh geometry={singleGeo}>
          <meshBasicMaterial color="#0EA5E9" wireframe transparent opacity={0.35} />
        </mesh>
      )}
    </group>
  );
};

const PrintBedMesh: React.FC<{ width: number; depth: number; height: number }> = ({
  width,
  depth,
  height,
}) => {
  const mode = useKidCadStore((s) => s.mode);
  const voxelSubTab = useKidCadStore((s) => s.voxelSubTab);
  const voxelTool = useKidCadStore((s) => s.voxelTool);
  const placeVoxel = useKidCadStore((s) => s.placeVoxel);
  const selectObject = useKidCadStore((s) => s.selectObject);

  const handleBedClick = (e: ThreeEvent<PointerEvent>) => {
    if (e.button === 2) return;
    e.stopPropagation();
    if (mode === 'voxel' && voxelSubTab === 'blocks' && voxelTool === 'place') {
      const gx = Math.round(e.point.x / VOXEL_SIZE_MM);
      const gz = Math.round(e.point.z / VOXEL_SIZE_MM);
      placeVoxel([gx, 0, gz]);
      return;
    }
    selectObject(null);
  };

  return (
    <group>
      {/* Solid Bed Plate */}
      <mesh
        position={[0, -1.2, 0]}
        receiveShadow
        onPointerDown={handleBedClick}
      >
        <boxGeometry args={[width, 2.4, depth]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.65} metalness={0.04} />
      </mesh>

      {/* Crisp Bed Rim */}
      <mesh position={[0, -2.6, 0]}>
        <boxGeometry args={[width + 7, 1.8, depth + 7]} />
        <meshStandardMaterial color="#64748B" roughness={0.45} />
      </mesh>

      {/* Millimeter Grid */}
      <Grid
        position={[0, 0.04, 0]}
        args={[width, depth]}
        cellSize={mode === 'voxel' ? VOXEL_SIZE_MM : 5}
        cellThickness={0.65}
        cellColor="#CBD5E1"
        sectionSize={mode === 'voxel' ? VOXEL_SIZE_MM * 2 : 10}
        sectionThickness={1.25}
        sectionColor="#64748B"
        fadeDistance={420}
        infiniteGrid={false}
      />

      {/* Subtle Boundary Volume Wireframe */}
      <lineSegments position={[0, height / 2, 0]}>
        <edgesGeometry args={[new THREE.BoxGeometry(width, height, depth)]} />
        <lineBasicMaterial color="#3B82F6" transparent opacity={0.14} />
      </lineSegments>

      {/* Subtle corner posts */}
      {[
        [-width / 2, -depth / 2],
        [width / 2, -depth / 2],
        [-width / 2, depth / 2],
        [width / 2, depth / 2],
      ].map(([cx, cz], i) => (
        <mesh key={i} position={[cx, 2, cz]}>
          <boxGeometry args={[1.6, 4, 1.6]} />
          <meshStandardMaterial color="#2563EB" />
        </mesh>
      ))}

      {/* FRONT label */}
      <Text
        position={[0, 0.15, depth / 2 + 5]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={Math.max(4, Math.min(7, width * 0.055))}
        color="#64748B"
        anchorX="center"
        anchorY="middle"
      >
        FRONT
      </Text>
    </group>
  );
};

const SceneController: React.FC<{
  objectRefs: React.MutableRefObject<Record<string, THREE.Group | null>>;
  outOfBoundsIds: Set<string>;
}> = ({ objectRefs, outOfBoundsIds }) => {
  const { camera, gl, scene, size } = useThree();
  const orbitRef = useRef<any>(null);

  const bedId = useKidCadStore((s) => s.bedId);
  const mode = useKidCadStore((s) => s.mode);
  const objects = useKidCadStore((s) => s.objects);
  const selectedIds = useKidCadStore((s) => s.selectedIds);
  const transformMode = useKidCadStore((s) => s.transformMode);
  const snapGrid = useKidCadStore((s) => s.snapGrid);
  const updateObject = useKidCadStore((s) => s.updateObject);
  const pushHistory = useKidCadStore((s) => s.pushHistory);
  const cameraResetTrigger = useKidCadStore((s) => s.cameraResetTrigger);
  const pendingAutoDrop = useKidCadStore((s) => s.pendingAutoDrop);
  const pendingShrinkToFit = useKidCadStore((s) => s.pendingShrinkToFit);
  const setThumbnailGetter = useKidCadStore((s) => s.setThumbnailGetter);
  const showToast = useKidCadStore((s) => s.showToast);

  const bed = BED_PRESETS.find((b) => b.id === bedId) ?? BED_PRESETS[1];

  // Register thumbnail snapshot function
  useEffect(() => {
    setThumbnailGetter(() => {
      gl.render(scene, camera);
      return gl.domElement.toDataURL('image/jpeg', 0.65);
    });
    return () => setThumbnailGetter(null);
  }, [gl, scene, camera, setThumbnailGetter]);

  // Aspect-aware camera reset or bed size change
  useEffect(() => {
    const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
    const isPortrait = aspect < 0.95;
    const portraitBoost = isPortrait ? Math.min(2.15, 1.32 / aspect) : 1;
    const dist = Math.max(bed.width, bed.depth) * 1.32 * portraitBoost;
    camera.position.set(dist * 0.78, dist * (isPortrait ? 0.8 : 0.68), dist * 0.92);
    if (orbitRef.current) {
      // Shift target slightly lower on portrait so the bed sits higher above the floating color dock
      const targetY = isPortrait ? -Math.min(bed.height * 0.08, 6) : Math.min(bed.height * 0.1, 12);
      orbitRef.current.target.set(0, targetY, 0);
      orbitRef.current.update();
    }
  }, [cameraResetTrigger, bed.width, bed.depth, bed.height, camera, size.width, size.height]);

  // Auto-Drop selected (or all) objects flush to Y = 0
  useEffect(() => {
    if (pendingAutoDrop === 0) return;
    const targets = selectedIds.length > 0 ? selectedIds : objects.map((o) => o.id);
    if (targets.length === 0) return;
    const timer = setTimeout(() => {
      for (const id of targets) {
        const grp = objectRefs.current[id];
        if (!grp) continue;
        grp.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(grp);
        if (!box.isEmpty()) {
          const dy = -box.min.y;
          if (Math.abs(dy) > 0.05) {
            const obj = useKidCadStore.getState().objects.find((o) => o.id === id);
            if (obj) {
              updateObject(
                id,
                { position: [obj.position[0], obj.position[1] + dy, obj.position[2]] },
                true
              );
            }
          }
        }
      }
    }, 30);
    return () => clearTimeout(timer);
  }, [pendingAutoDrop]);

  // Shrink to fit current bed preset
  useEffect(() => {
    if (pendingShrinkToFit === 0) return;
    const stateObjs = useKidCadStore.getState().objects;
    if (stateObjs.length === 0) return;

    const totalBox = new THREE.Box3();
    for (const o of stateObjs) {
      const grp = objectRefs.current[o.id];
      if (!grp) continue;
      grp.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(grp);
      if (!b.isEmpty()) totalBox.union(b);
    }
    if (totalBox.isEmpty()) return;

    const size = new THREE.Vector3();
    totalBox.getSize(size);
    const pad = 0.88;
    const sx = (bed.width * pad) / Math.max(size.x, 0.01);
    const sz = (bed.depth * pad) / Math.max(size.z, 0.01);
    const sy = (bed.height * pad) / Math.max(size.y, 0.01);
    const factor = Math.min(1, sx, sy, sz);

    pushHistory();
    const center = new THREE.Vector3();
    totalBox.getCenter(center);

    for (const o of stateObjs) {
      const nextPos: [number, number, number] = [
        (o.position[0] - center.x) * factor,
        (o.position[1] - totalBox.min.y) * factor,
        (o.position[2] - center.z) * factor,
      ];
      const nextScale: [number, number, number] = [
        o.scale[0] * factor,
        o.scale[1] * factor,
        o.scale[2] * factor,
      ];
      updateObject(o.id, { position: nextPos, scale: nextScale }, true);
    }
    showToast(`Shrunk model (${Math.round(factor * 100)}%) to fit ${bed.name}!`);
  }, [pendingShrinkToFit]);

  const floatingIds = useMemo(() => getFloatingVoxelIds(objects), [objects]);

  const primarySelectedId = selectedIds.length === 1 ? selectedIds[0] : null;
  const primarySelectedObj = objects.find((o) => o.id === primarySelectedId);
  const showGizmo =
    mode === 'shape' &&
    primarySelectedId &&
    primarySelectedObj &&
    objectRefs.current[primarySelectedId];

  return (
    <>
      <color attach="background" args={['#E8F3FF']} />
      <hemisphereLight args={['#FFFFFF', '#CBD5E1', 0.95]} />
      <directionalLight
        position={[90, 140, 80]}
        intensity={1.15}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={10}
        shadow-camera-far={400}
        shadow-camera-left={-130}
        shadow-camera-right={130}
        shadow-camera-top={130}
        shadow-camera-bottom={-130}
      />
      <directionalLight position={[-80, 60, -60]} intensity={0.35} color="#DBEAFE" />

      <PrintBedMesh width={bed.width} depth={bed.depth} height={bed.height} />

      {objects.map((obj) => (
        <SceneObjectMesh
          key={obj.id}
          obj={obj}
          isSelected={selectedIds.includes(obj.id)}
          isOutOfBounds={outOfBoundsIds.has(obj.id)}
          isFloating={floatingIds.has(obj.id)}
          onRef={(id, grp) => {
            objectRefs.current[id] = grp;
          }}
        />
      ))}

      {showGizmo && (
        <TransformControls
          object={objectRefs.current[primarySelectedId]!}
          mode={transformMode}
          translationSnap={snapGrid > 0 ? snapGrid : null}
          rotationSnap={snapGrid > 0 ? THREE.MathUtils.degToRad(15) : null}
          scaleSnap={snapGrid > 0 ? 0.1 : null}
          onMouseDown={() => {
            if (orbitRef.current) orbitRef.current.enabled = false;
            pushHistory();
          }}
          onMouseUp={() => {
            if (orbitRef.current) orbitRef.current.enabled = true;
            const grp = objectRefs.current[primarySelectedId];
            if (!grp) return;
            updateObject(
              primarySelectedId,
              {
                position: [
                  Number(grp.position.x.toFixed(2)),
                  Number(grp.position.y.toFixed(2)),
                  Number(grp.position.z.toFixed(2)),
                ],
                rotation: [
                  Number(grp.rotation.x.toFixed(4)),
                  Number(grp.rotation.y.toFixed(4)),
                  Number(grp.rotation.z.toFixed(4)),
                ],
                scale: [
                  Number(Math.max(0.1, grp.scale.x).toFixed(3)),
                  Number(Math.max(0.1, grp.scale.y).toFixed(3)),
                  Number(Math.max(0.1, grp.scale.z).toFixed(3)),
                ],
              },
              true
            );
          }}
        />
      )}

      <OrbitControls
        ref={orbitRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2 - 0.03}
        minDistance={25}
        maxDistance={420}
      />
    </>
  );
};

export const Viewport3D: React.FC = () => {
  const objectRefs = useRef<Record<string, THREE.Group | null>>({});
  const objects = useKidCadStore((s) => s.objects);
  const bedId = useKidCadStore((s) => s.bedId);
  const requestShrinkToFit = useKidCadStore((s) => s.requestShrinkToFit);
  const past = useKidCadStore((s) => s.past);
  const future = useKidCadStore((s) => s.future);
  const undo = useKidCadStore((s) => s.undo);
  const redo = useKidCadStore((s) => s.redo);
  const requestAutoDrop = useKidCadStore((s) => s.requestAutoDrop);
  const triggerCameraReset = useKidCadStore((s) => s.triggerCameraReset);
  const setClearConfirmOpen = useKidCadStore((s) => s.setClearConfirmOpen);

  const bed = BED_PRESETS.find((b) => b.id === bedId) ?? BED_PRESETS[1];

  const stats = useMemo(() => computePrintStats(objects, bed), [objects, bed]);
  const outOfBoundsIds = useMemo(
    () => new Set(stats.outOfBoundsIds),
    [stats.outOfBoundsIds]
  );

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#E8F3FF]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <Canvas
        shadows
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        camera={{ fov: 40, near: 0.5, far: 1200, position: [120, 100, 140] }}
      >
        <SceneController objectRefs={objectRefs} outOfBoundsIds={outOfBoundsIds} />
      </Canvas>

      {/* Floating Top-Left Utility Pill */}
      <div className="pointer-events-auto absolute left-2.5 top-2.5 z-20 flex items-center gap-0.5 rounded-2xl bg-white/92 p-1 shadow-md ring-1 ring-slate-900/10 backdrop-blur sm:left-3 sm:top-3 sm:gap-1">
        <button
          type="button"
          onClick={undo}
          disabled={past.length === 0}
          aria-label="Undo"
          title="Undo"
          className="flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100 disabled:opacity-35"
        >
          <Undo2 className="h-4 w-4" />
          <span className="hidden lg:inline">Undo</span>
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={future.length === 0}
          aria-label="Redo"
          title="Redo"
          className="flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100 disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <div className="mx-0.5 h-5 w-px bg-slate-200" />
        <button
          type="button"
          onClick={requestAutoDrop}
          aria-label="Auto-drop to bed"
          title="Auto-Drop to Bed (Y=0)"
          className="flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-extrabold text-sky-700 hover:bg-sky-50"
        >
          <ArrowDownToLine className="h-4 w-4" />
          <span className="hidden sm:inline">Drop</span>
        </button>
        <button
          type="button"
          onClick={triggerCameraReset}
          aria-label="Reset camera"
          title="Reset Camera"
          className="flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-extrabold text-slate-700 hover:bg-slate-100"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setClearConfirmOpen(true)}
          disabled={objects.length === 0}
          aria-label="Clear bed"
          title="Clear Bed"
          className="flex h-9 items-center gap-1 rounded-xl px-2 text-xs font-extrabold text-rose-600 hover:bg-rose-50 disabled:opacity-35"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Floating Top-Right Live Size Badge */}
      {objects.length > 0 && (
        <div className="pointer-events-none absolute right-2.5 top-2.5 z-10 flex items-center gap-1.5 rounded-xl bg-white/90 px-2.5 py-2 text-[11px] font-extrabold text-slate-700 shadow-md ring-1 ring-slate-900/10 backdrop-blur sm:right-3 sm:top-3 sm:text-xs">
          <span>
            {stats.widthMm}×{stats.depthMm}×{stats.heightMm}mm
          </span>
          <span className="hidden text-slate-300 sm:inline">|</span>
          <span className="hidden text-slate-500 sm:inline">~{stats.estimatedMinutes}m</span>
        </div>
      )}

      {/* Friendly Bounds Warning Banner (positioned below floating top row) */}
      {stats.outOfBounds && (
        <div className="pointer-events-auto absolute left-1/2 top-14 z-20 flex w-[calc(100%-24px)] max-w-md -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-red-300 bg-red-50/95 px-3.5 py-2 shadow-lg backdrop-blur">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-red-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Too big for {bed.name}!</span>
          </div>
          <button
            type="button"
            onClick={requestShrinkToFit}
            className="toy-btn flex h-8 items-center gap-1 rounded-xl bg-red-600 px-3 text-xs font-extrabold text-white shadow hover:bg-red-700"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Shrink to Fit
          </button>
        </div>
      )}

      {/* Floating Bottom-Center 9-Color Filament Dock */}
      <FloatingColorDock />
    </div>
  );
};
