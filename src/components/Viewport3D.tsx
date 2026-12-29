import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, TransformControls, Text, Grid } from '@react-three/drei';
import * as THREE from 'three';
import {
  AlertTriangle,
  ArrowDownToLine,
  Layers,
  Maximize2,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import { FloatingColorDock } from './FloatingColorDock';
import { computeLayerPlan } from '../utils/layerPlan';
import { analyzePrintability } from '../utils/printabilityCheck';
import {
  buildSupportsGeometry,
  generateAutoSupportPoints,
  SUPPORT_COLOR_HEX,
} from '../utils/supportGenerator';
import { buildBeadColoredParts } from '../utils/beadBuilder';
import { buildPalColoredParts } from '../utils/palBuilder';
import { buildAnimalColoredParts } from '../utils/animalBuilder';
import { buildFlexiSegments, FlexiSegmentRender } from '../utils/flexiBuilder';
import { getImportedGeometry } from '../utils/cadImport';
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

const FlexiAnimatedGroup: React.FC<{
  segments: FlexiSegmentRender[];
  wiggle: boolean;
  emissiveColor: string;
  emissiveIntensity: number;
  clippingPlanes: THREE.Plane[] | undefined;
  viewMode: '3d' | '2d';
  singleColor?: string;
}> = ({ segments, wiggle, emissiveColor, emissiveIntensity, clippingPlanes, viewMode, singleColor }) => {
  const segRefs = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    for (let i = 0; i < segments.length; i++) {
      const grp = segRefs.current[i];
      if (!grp) continue;
      if (wiggle) {
        const wave = Math.sin(t * 4.2 - i * 0.65);
        grp.rotation.x = wave * 0.08;
        grp.position.y = Math.max(0, wave * 0.9 + 0.5) * (i === 0 ? 0.4 : 1);
      } else {
        grp.rotation.x = 0;
        grp.position.y = 0;
      }
    }
  });

  return (
    <group>
      {segments.map((seg, i) => (
        <group
          key={seg.index}
          ref={(el) => {
            segRefs.current[i] = el;
          }}
          position={[0, 0, seg.zCenter]}
        >
          <mesh geometry={seg.bodyGeo} castShadow receiveShadow>
            <meshStandardMaterial
              color={singleColor ?? seg.bodyColor}
              roughness={singleColor ? 0.56 : 0.38}
              metalness={0.05}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
              clippingPlanes={clippingPlanes}
              clipShadows
              side={clippingPlanes ? THREE.DoubleSide : THREE.FrontSide}
            />
          </mesh>
          {seg.accentGeo && (
            <mesh geometry={seg.accentGeo} castShadow receiveShadow>
              <meshStandardMaterial
                color={singleColor ?? seg.accentColor}
                roughness={singleColor ? 0.68 : 0.36}
                metalness={0.05}
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
                clippingPlanes={clippingPlanes}
                clipShadows
                side={clippingPlanes ? THREE.DoubleSide : THREE.FrontSide}
              />
            </mesh>
          )}
          {viewMode === '2d' && (
            <lineSegments>
              <edgesGeometry args={[seg.bodyGeo, 24]} />
              <lineBasicMaterial color="#0F172A" transparent opacity={0.55} />
            </lineSegments>
          )}
        </group>
      ))}
    </group>
  );
};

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
  const setPalPartColor = useKidCadStore((s) => s.setPalPartColor);
  const setAnimalPartColor = useKidCadStore((s) => s.setAnimalPartColor);
  const flexiWiggle = useKidCadStore((s) => s.flexiWiggle);
  const activeColor = useKidCadStore((s) => s.activeColor);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const colorMode = useKidCadStore((s) => s.colorMode);
  const singleColorPet = nozzleLimit === 1 && colorMode === 'single';

  const groupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    onRef?.(obj.id, groupRef.current);
    return () => onRef?.(obj.id, null);
  }, [obj.id, onRef]);

  // Build geometries memoized cleanly
  const singleGeo = useMemo(() => {
    if (obj.kind === 'primitive')
      return buildPrimitiveGeometry(obj.primitiveType, obj.text, obj.bevelMm);
    if (obj.kind === 'imported') return getImportedGeometry(obj.meshId)?.clone() ?? null;
    if (obj.kind === 'voxel') return buildVoxelGeometry(obj.voxelKind, obj.voxelSize);
    if (obj.kind === 'toy_part') return buildToyPartGeometry(obj.partKind);
    if (obj.kind === 'csg_group') return buildCsgGroupGeometry(obj);
    return null;
  }, [
    obj.kind,
    obj.kind === 'primitive' ? obj.primitiveType : null,
    obj.kind === 'primitive' ? obj.text : null,
    obj.kind === 'primitive' ? obj.bevelMm ?? 0 : null,
    obj.kind === 'imported' ? obj.meshId : null,
    obj.kind === 'voxel' ? obj.voxelKind : null,
    obj.kind === 'voxel' ? obj.voxelSize : null,
    obj.kind === 'toy_part' ? obj.partKind : null,
    obj.kind === 'csg_group' ? JSON.stringify(obj.children) : null,
  ]);

  const sketchParts = useMemo(() => {
    if (obj.kind !== 'sketch') return [];
    return buildSketchColoredParts(obj.sketch);
  }, [obj.kind, obj.kind === 'sketch' ? obj.sketch : null]);

  const beadParts = useMemo(() => {
    if (obj.kind !== 'bead') return [];
    return buildBeadColoredParts(obj.bead);
  }, [obj.kind, obj.kind === 'bead' ? JSON.stringify(obj.bead) : null]);

  const palParts = useMemo(() => {
    if (obj.kind !== 'pal') return [];
    return buildPalColoredParts(obj.pal);
  }, [obj.kind, obj.kind === 'pal' ? JSON.stringify(obj.pal) : null]);

  const animalParts = useMemo(() => {
    if (obj.kind !== 'animal') return [];
    return buildAnimalColoredParts(obj.animal);
  }, [obj.kind, obj.kind === 'animal' ? JSON.stringify(obj.animal) : null]);

  const flexiSegments = useMemo(() => {
    if (obj.kind !== 'flexi') return [];
    return buildFlexiSegments(obj.flexi, false);
  }, [obj.kind, obj.kind === 'flexi' ? JSON.stringify(obj.flexi) : null]);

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

  useEffect(() => {
    return () => {
      beadParts.forEach((p) => p.geometry.dispose());
    };
  }, [beadParts]);

  useEffect(() => {
    return () => {
      palParts.forEach((p) => p.geometry.dispose());
    };
  }, [palParts]);

  useEffect(() => {
    return () => {
      animalParts.forEach((p) => p.geometry.dispose());
    };
  }, [animalParts]);

  useEffect(() => {
    return () => {
      flexiSegments.forEach((s) => {
        s.bodyGeo.dispose();
        s.accentGeo?.dispose();
      });
    };
  }, [flexiSegments]);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();

    const store = useKidCadStore.getState();
    if (store.supportPlacementMode && e.point) {
      store.addManualSupport(e.point.x, e.point.y, e.point.z);
      return;
    }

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

  const viewMode = useKidCadStore((s) => s.viewMode);
  const sliceHeightMm = useKidCadStore((s) => s.sliceHeightMm);
  const clippingPlanes = useMemo(() => {
    if (sliceHeightMm === null) return undefined;
    return [new THREE.Plane(new THREE.Vector3(0, -1, 0), sliceHeightMm)];
  }, [sliceHeightMm]);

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
      {obj.kind === 'flexi' ? (
        <FlexiAnimatedGroup
          segments={flexiSegments}
          wiggle={flexiWiggle}
          emissiveColor={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          clippingPlanes={clippingPlanes}
          viewMode={viewMode}
          singleColor={singleColorPet ? obj.flexi.bodyColor : undefined}
        />
      ) : obj.kind === 'pal' ? (
        palParts.map((part, idx) => (
          <React.Fragment key={idx}>
            <mesh
              geometry={part.geometry}
              castShadow
              receiveShadow
              onPointerDown={(e) => {
                const st = useKidCadStore.getState();
                if (st.supportPlacementMode && e.point) {
                  e.stopPropagation();
                  st.addManualSupport(e.point.x, e.point.y, e.point.z);
                  return;
                }
                if (mode === 'pal') {
                  e.stopPropagation();
                  setPalPartColor(singleColorPet ? 'body' : part.slot, activeColor);
                }
              }}
            >
              <meshStandardMaterial
                color={singleColorPet ? obj.pal.colors.body : part.color}
                roughness={singleColorPet ? (part.slot === 'face' ? 0.72 : 0.56) : 0.38}
                metalness={0.05}
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
                clippingPlanes={clippingPlanes}
                clipShadows
                side={clippingPlanes ? THREE.DoubleSide : THREE.FrontSide}
              />
            </mesh>
            {viewMode === '2d' && (
              <lineSegments>
                <edgesGeometry args={[part.geometry, 24]} />
                <lineBasicMaterial color="#0F172A" transparent opacity={0.55} />
              </lineSegments>
            )}
          </React.Fragment>
        ))
      ) : obj.kind === 'animal' ? (
        animalParts.map((part, idx) => {
          const displayColor = singleColorPet
            ? obj.animal.colors.body
            : part.color;
          const isFaceDetail = part.slot === 'eyes';
          return (
          <React.Fragment key={idx}>
            <mesh
              geometry={part.geometry}
              castShadow
              receiveShadow
              onPointerDown={(e) => {
                const st = useKidCadStore.getState();
                if (st.supportPlacementMode && e.point) {
                  e.stopPropagation();
                  st.addManualSupport(e.point.x, e.point.y, e.point.z);
                  return;
                }
                if (mode === 'animal') {
                  e.stopPropagation();
                  setAnimalPartColor(singleColorPet ? 'body' : part.slot, activeColor);
                }
              }}
            >
              <meshStandardMaterial
                color={displayColor}
                roughness={singleColorPet ? (isFaceDetail ? 0.72 : 0.56) : 0.38}
                metalness={0.03}
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
                clippingPlanes={clippingPlanes}
                clipShadows
                side={clippingPlanes ? THREE.DoubleSide : THREE.FrontSide}
              />
            </mesh>
            {viewMode === '2d' && (
              <lineSegments>
                <edgesGeometry args={[part.geometry, 24]} />
                <lineBasicMaterial color="#0F172A" transparent opacity={0.55} />
              </lineSegments>
            )}
          </React.Fragment>
          );
        })
      ) : obj.kind === 'sketch' || obj.kind === 'bead' ? (
        (obj.kind === 'bead' ? beadParts : sketchParts).map((part, idx) => {
          const singleHex =
            obj.kind === 'bead' ? obj.bead.primaryColor : obj.sketch.baseColor;
          return (
          <React.Fragment key={idx}>
            <mesh geometry={part.geometry} castShadow receiveShadow>
              <meshStandardMaterial
                color={singleColorPet ? singleHex : part.color}
                roughness={singleColorPet ? (idx === 0 ? 0.56 : 0.68) : 0.38}
                metalness={0.05}
                emissive={emissiveColor}
                emissiveIntensity={emissiveIntensity}
                clippingPlanes={clippingPlanes}
                clipShadows
                side={clippingPlanes ? THREE.DoubleSide : THREE.FrontSide}
              />
            </mesh>
            {viewMode === '2d' && (
              <lineSegments>
                <edgesGeometry args={[part.geometry, 24]} />
                <lineBasicMaterial color="#0F172A" transparent opacity={0.55} />
              </lineSegments>
            )}
          </React.Fragment>
          );
        })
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
              clippingPlanes={clippingPlanes}
            />
          ) : (
            <meshStandardMaterial
              color={obj.color}
              roughness={0.36}
              metalness={0.06}
              emissive={emissiveColor}
              emissiveIntensity={emissiveIntensity}
              clippingPlanes={clippingPlanes}
              clipShadows
              side={clippingPlanes ? THREE.DoubleSide : THREE.FrontSide}
            />
          )}
        </mesh>
      ) : null}

      {/* Crisp selection outline OR dark 2D contour outline so single-color layers pop! */}
      {singleGeo && !obj.isHole && (isSelected || viewMode === '2d') && (
        <lineSegments>
          <edgesGeometry args={[singleGeo, 26]} />
          <lineBasicMaterial
            color={isSelected ? '#0EA5E9' : '#0F172A'}
            transparent
            opacity={isSelected ? 0.9 : 0.55}
          />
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

  const viewMode = useKidCadStore((s) => s.viewMode);

  // Aspect-aware camera reset, view mode switch, or bed size change
  useEffect(() => {
    const aspect = Math.max(0.45, size.width / Math.max(1, size.height));
    const isPortrait = aspect < 0.95;
    const portraitBoost = isPortrait ? Math.min(2.15, 1.32 / aspect) : 1;
    const dist = Math.max(bed.width, bed.depth) * 1.32 * portraitBoost;
    if (viewMode === '2d') {
      camera.position.set(0, dist * 1.25, 0.01);
      if (orbitRef.current) {
        orbitRef.current.target.set(0, 0, 0);
        orbitRef.current.update();
      }
    } else {
      camera.position.set(dist * 0.78, dist * (isPortrait ? 0.78 : 0.68), dist * 0.92);
      if (orbitRef.current) {
        orbitRef.current.target.set(0, Math.min(bed.height * 0.06, 8), 0);
        orbitRef.current.update();
      }
    }
  }, [cameraResetTrigger, bed.width, bed.depth, bed.height, camera, size.width, size.height, viewMode]);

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

      <OverhangOverlay />
      <SupportsOverlay />

      <OrbitControls
        ref={orbitRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        enableRotate={viewMode !== '2d'}
        maxPolarAngle={Math.PI / 2 - 0.03}
        minDistance={25}
        maxDistance={460}
      />
    </>
  );
};

const OverhangOverlay: React.FC = () => {
  const showPrintCheck = useKidCadStore((s) => s.showPrintCheck);
  const objects = useKidCadStore((s) => s.objects);
  const bedId = useKidCadStore((s) => s.bedId);
  const bed = BED_PRESETS.find((b) => b.id === bedId) ?? BED_PRESETS[1];

  const overlayGeo = useMemo(() => {
    if (!showPrintCheck || objects.length === 0) return null;
    return analyzePrintability(objects, bed, true).overhangGeometry;
  }, [showPrintCheck, objects, bed]);

  useEffect(() => {
    return () => {
      overlayGeo?.dispose();
    };
  }, [overlayGeo]);

  if (!showPrintCheck || !overlayGeo) return null;

  return (
    <mesh geometry={overlayGeo} renderOrder={20}>
      <meshBasicMaterial
        color="#FF4D00"
        transparent
        opacity={0.72}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
};

const SupportsOverlay: React.FC = () => {
  const supportsEnabled = useKidCadStore((s) => s.supportsEnabled);
  const showSupports = useKidCadStore((s) => s.showSupports);
  const supportStyle = useKidCadStore((s) => s.supportStyle);
  const manualSupports = useKidCadStore((s) => s.manualSupports);
  const objects = useKidCadStore((s) => s.objects);
  const bedId = useKidCadStore((s) => s.bedId);
  const bed = BED_PRESETS.find((b) => b.id === bedId) ?? BED_PRESETS[1];

  const supportGeo = useMemo(() => {
    if (!showSupports || (!supportsEnabled && manualSupports.length === 0) || objects.length === 0) {
      return null;
    }
    const autoPts = supportsEnabled ? generateAutoSupportPoints(objects, bed) : [];
    return buildSupportsGeometry([...autoPts, ...manualSupports], supportStyle);
  }, [showSupports, supportsEnabled, supportStyle, manualSupports, objects, bed]);

  useEffect(() => {
    return () => {
      supportGeo?.dispose();
    };
  }, [supportGeo]);

  if (!showSupports || !supportGeo) return null;

  return (
    <mesh geometry={supportGeo} castShadow receiveShadow renderOrder={15}>
      <meshStandardMaterial
        color={SUPPORT_COLOR_HEX}
        roughness={0.42}
        metalness={0.08}
        transparent
        opacity={0.88}
      />
    </mesh>
  );
};

export const Viewport3D: React.FC = () => {
  const objectRefs = useRef<Record<string, THREE.Group | null>>({});
  const objects = useKidCadStore((s) => s.objects);
  const bedId = useKidCadStore((s) => s.bedId);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const viewMode = useKidCadStore((s) => s.viewMode);
  const setViewMode = useKidCadStore((s) => s.setViewMode);
  const sliceHeightMm = useKidCadStore((s) => s.sliceHeightMm);
  const setSliceHeightMm = useKidCadStore((s) => s.setSliceHeightMm);
  const showPrintCheck = useKidCadStore((s) => s.showPrintCheck);
  const togglePrintCheck = useKidCadStore((s) => s.togglePrintCheck);
  const supportsEnabled = useKidCadStore((s) => s.supportsEnabled);
  const showSupports = useKidCadStore((s) => s.showSupports);
  const supportStyle = useKidCadStore((s) => s.supportStyle);
  const setSupportStyle = useKidCadStore((s) => s.setSupportStyle);
  const supportPlacementMode = useKidCadStore((s) => s.supportPlacementMode);
  const manualSupports = useKidCadStore((s) => s.manualSupports);
  const toggleSupportsEnabled = useKidCadStore((s) => s.toggleSupportsEnabled);
  const toggleSupportsVisible = useKidCadStore((s) => s.toggleSupportsVisible);
  const toggleSupportPlacementMode = useKidCadStore((s) => s.toggleSupportPlacementMode);
  const clearManualSupports = useKidCadStore((s) => s.clearManualSupports);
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
  const printReport = useMemo(() => {
    if (objects.length === 0) return null;
    return analyzePrintability(objects, bed, false).report;
  }, [objects, bed]);
  const hasOverhangWarning = Boolean(
    printReport && (printReport.isFloating || printReport.supportLevel !== 'none')
  );
  const layerPlan = useMemo(
    () => computeLayerPlan(objects, nozzleLimit),
    [objects, nozzleLimit]
  );
  const outOfBoundsIds = useMemo(
    () => new Set(stats.outOfBoundsIds),
    [stats.outOfBoundsIds]
  );

  const effectiveSlice =
    sliceHeightMm === null
      ? Math.max(0.2, layerPlan.maxHeightMm)
      : Math.min(sliceHeightMm, Math.max(0.2, layerPlan.maxHeightMm));
  const currentLayer = Math.max(1, Math.round(effectiveSlice / layerPlan.layerHeightMm));

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#E8F3FF]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <Canvas
        shadows
        gl={{ preserveDrawingBuffer: true, antialias: true, localClippingEnabled: true }}
        camera={{ fov: 40, near: 0.5, far: 1400, position: [120, 100, 140] }}
      >
        <SceneController objectRefs={objectRefs} outOfBoundsIds={outOfBoundsIds} />
      </Canvas>

      {/* Minimal Floating Top-Left Utility Pill */}
      <div className="pointer-events-auto absolute left-2.5 top-2.5 z-20 flex items-center gap-0.5 rounded-2xl bg-white/92 p-1 shadow-md ring-1 ring-slate-900/10 backdrop-blur sm:left-3 sm:top-3 sm:gap-1">
        <button
          type="button"
          onClick={redo}
          disabled={future.length === 0}
          aria-label="Redo"
          title="Redo"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={requestAutoDrop}
          aria-label="Auto-drop to bed"
          title="Auto-Drop to Bed (Y=0)"
          className="flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-extrabold text-sky-700 hover:bg-sky-50"
        >
          <ArrowDownToLine className="h-4 w-4" />
          <span className="hidden sm:inline">Drop</span>
        </button>
        <button
          type="button"
          onClick={triggerCameraReset}
          aria-label="Reset camera"
          title="Reset Camera"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setClearConfirmOpen(true)}
          disabled={objects.length === 0}
          aria-label="Clear bed"
          title="Clear Bed"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 disabled:opacity-35"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Subtle Bottom-Left Size Badge */}
      {objects.length > 0 && viewMode === '3d' && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex items-center gap-1.5 rounded-xl bg-white/85 px-2.5 py-1 text-[10px] font-extrabold text-slate-600 shadow-sm ring-1 ring-slate-900/10 backdrop-blur sm:bottom-3 sm:left-3 sm:text-xs">
          <span>
            {stats.widthMm}×{stats.depthMm}×{stats.heightMm}mm
          </span>
          <span className="text-slate-300">|</span>
          <span>~{stats.estimatedMinutes}m</span>
        </div>
      )}

      {/* Floating Right Vertical FAB Stack: Color Dot Popover + 3D/2D + Undo */}
      <div className="pointer-events-auto absolute right-2.5 top-2.5 z-20 flex flex-col items-center gap-2 sm:right-3 sm:top-3">
        <FloatingColorDock />

        <button
          type="button"
          onClick={() => {
            const next = viewMode === '3d' ? '2d' : '3d';
            setViewMode(next);
            if (next === '3d') setSliceHeightMm(null);
          }}
          aria-label="Toggle 2D layers and 3D view"
          title={viewMode === '3d' ? 'Switch to 2D Layers' : 'Switch to 3D View'}
          className={`toy-btn flex h-[42px] w-[42px] items-center justify-center rounded-2xl text-xs font-black shadow-lg ring-1 ring-slate-900/10 backdrop-blur ${
            viewMode === '2d'
              ? 'bg-slate-900 text-white'
              : 'bg-white/95 text-slate-800'
          }`}
        >
          {viewMode === '2d' ? '2D' : '3D'}
        </button>

        <button
          type="button"
          onClick={togglePrintCheck}
          aria-label="Toggle 45 degree overhang print check and supports"
          title="Overhang warning (>45°) & breakaway supports"
          className={`toy-btn relative flex h-[42px] w-[42px] items-center justify-center rounded-2xl text-[11px] font-black shadow-lg ring-1 ring-slate-900/10 backdrop-blur ${
            showPrintCheck
              ? 'bg-[#FF4D00] text-white'
              : supportsEnabled || manualSupports.length > 0
              ? 'bg-cyan-600 text-white'
              : 'bg-white/95 text-slate-800'
          }`}
        >
          45°
          {hasOverhangWarning && !showPrintCheck && (
            <span
              className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#FF4D00] text-[9px] font-black text-white shadow ring-2 ring-white"
              aria-hidden="true"
            >
              !
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={undo}
          disabled={past.length === 0}
          aria-label="Undo"
          title="Undo"
          className="toy-btn flex h-[42px] w-[42px] items-center justify-center rounded-2xl bg-white/95 text-slate-700 shadow-lg ring-1 ring-slate-900/10 backdrop-blur disabled:opacity-40"
        >
          <Undo2 className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* Live Print Check & Breakaway Supports Bar */}
      {(showPrintCheck || supportsEnabled || manualSupports.length > 0 || supportPlacementMode) &&
        printReport &&
        viewMode === '3d' && (
          <div className="pointer-events-auto absolute bottom-10 left-1/2 z-20 flex max-w-[calc(100%-20px)] -translate-x-1/2 flex-col items-center gap-1.5 sm:bottom-3">
            {/* Compact Status Readout */}
            <div
              className={`flex items-center gap-2 rounded-2xl px-3 py-1 text-[10.5px] font-extrabold shadow-lg ring-1 backdrop-blur ${
                printReport.isFloating || printReport.supportLevel === 'recommended'
                  ? 'bg-orange-50/95 text-orange-950 ring-orange-300'
                  : printReport.supportLevel === 'light'
                  ? 'bg-amber-50/95 text-amber-950 ring-amber-300'
                  : 'bg-emerald-50/95 text-emerald-950 ring-emerald-300'
              }`}
            >
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  printReport.isFloating || printReport.supportLevel === 'recommended'
                    ? 'bg-[#FF4D00]'
                    : printReport.supportLevel === 'light'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
              <span className="truncate">
                {supportPlacementMode
                  ? 'Tap overhang to drop cyan support!'
                  : printReport.isFloating
                  ? `Floating ${printReport.minY}mm above bed`
                  : printReport.supportLevel === 'none'
                  ? 'Support-Free! Ready to print'
                  : printReport.supportLevel === 'light'
                  ? `${printReport.overhangPct}% minor overhang • Supports Optional`
                  : `${printReport.overhangPct}% overhang >45° • ${
                      printReport.needsBrim ? 'Supports + Brim' : 'Needs Supports'
                    }`}
              </span>
              {printReport.isFloating && (
                <button
                  type="button"
                  onClick={requestAutoDrop}
                  className="shrink-0 rounded-lg bg-orange-600 px-2 py-0.5 text-[10px] font-black text-white"
                >
                  Drop
                </button>
              )}
            </div>

            {/* Interactive Breakaway Support Controls (distinct Cyan color!) */}
            <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl bg-white/95 p-1 shadow-lg ring-1 ring-slate-900/10 backdrop-blur">
              <button
                type="button"
                onClick={toggleSupportsEnabled}
                className={`rounded-xl px-2.5 py-1 text-[10px] font-extrabold transition ${
                  supportsEnabled
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'bg-cyan-50 text-cyan-900 hover:bg-cyan-100'
                }`}
              >
                {supportsEnabled ? 'Auto Supports ON' : '+ Auto Supports'}
              </button>
              {(supportsEnabled || manualSupports.length > 0) && (
                <>
                  <div className="flex items-center rounded-xl bg-slate-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setSupportStyle('pillar')}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                        supportStyle === 'pillar'
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      Pillar
                    </button>
                    <button
                      type="button"
                      onClick={() => setSupportStyle('tree')}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold transition ${
                        supportStyle === 'tree'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white'
                      }`}
                    >
                      Tree
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={toggleSupportsVisible}
                    className={`rounded-xl px-2 py-1 text-[10px] font-extrabold transition ${
                      showSupports
                        ? 'bg-slate-800 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {showSupports ? 'Hide' : 'Show'}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={toggleSupportPlacementMode}
                className={`rounded-xl px-2 py-1 text-[10px] font-extrabold transition ${
                  supportPlacementMode
                    ? 'bg-amber-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {supportPlacementMode ? 'Done' : `+ Tap (${manualSupports.length})`}
              </button>
              {manualSupports.length > 0 && (
                <button
                  type="button"
                  onClick={clearManualSupports}
                  className="rounded-xl bg-rose-50 px-2 py-1 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}

      {/* Live Layer Slice Slider (shown in 2D Layers mode whenever objects exist) */}
      {viewMode === '2d' && layerPlan.maxHeightMm > 0 && (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex w-[calc(100%-24px)] max-w-md -translate-x-1/2 flex-col gap-1.5 rounded-2xl bg-white/95 px-3.5 py-2.5 shadow-xl ring-1 ring-slate-900/10 backdrop-blur">
          <div className="flex items-center justify-between text-[11px] font-extrabold">
            <span className="flex items-center gap-1.5 text-slate-800">
              <Layers className="h-3.5 w-3.5 text-sky-600" />
              Layer {currentLayer} / {layerPlan.totalLayers} ({effectiveSlice.toFixed(1)} mm)
            </span>
            {sliceHeightMm !== null && (
              <button
                type="button"
                onClick={() => setSliceHeightMm(null)}
                className="text-[10px] font-black text-sky-600 hover:underline"
              >
                Show Full
              </button>
            )}
          </div>
          <input
            type="range"
            min={layerPlan.layerHeightMm}
            max={layerPlan.maxHeightMm}
            step={layerPlan.layerHeightMm}
            value={effectiveSlice}
            onChange={(e) => setSliceHeightMm(Number(e.target.value))}
            aria-label="Layer slice height in millimeters"
            className="kid-slider w-full"
          />
          {layerPlan.pauseHeightsMm.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-amber-800">
              <span>Pause & Swap at:</span>
              {layerPlan.pauseHeightsMm.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setSliceHeightMm(h)}
                  className="rounded-full bg-amber-100 px-2 py-0.5 font-black text-amber-900 ring-1 ring-amber-300 hover:bg-amber-200"
                >
                  {h.toFixed(1)}mm
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Friendly Bounds Warning Banner (keeps clear of right FAB stack on mobile!) */}
      {stats.outOfBounds && (
        <div className="pointer-events-auto absolute left-3 right-[60px] top-[58px] z-20 flex max-w-md flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-red-300 bg-red-50/95 px-3 py-1.5 shadow-lg backdrop-blur md:left-1/2 md:right-auto md:top-14 md:w-auto md:-translate-x-1/2 md:gap-2 md:px-3.5 md:py-2">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-red-700 md:text-xs">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 md:h-4 md:w-4" />
            <span>Too big for {bed.shortName}!</span>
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
    </div>
  );
};
