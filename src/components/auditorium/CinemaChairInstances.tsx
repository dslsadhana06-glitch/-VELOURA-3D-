import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  getSeatWorldPosition,
  isSeatTaken,
  ROWS,
  SEATS_PER_ROW,
  SeatSelection,
} from '../../data/auditorium';

interface CinemaChairInstancesProps {
  selection: SeatSelection;
}

const TOTAL_SEATS = ROWS.length * SEATS_PER_ROW;
const TOTAL_ARMRESTS = TOTAL_SEATS * 2;

const COLOR_FREE = new THREE.Color('#181820');
const COLOR_TAKEN = new THREE.Color('#2c2c35');
const COLOR_SELECTED = new THREE.Color('#2563EB');

const _dummy = new THREE.Object3D();

function createBeveledShapeGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
): THREE.ExtrudeGeometry {
  const hw = width / 2 - radius;
  const hh = height / 2 - radius;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - radius);
  shape.lineTo(hw, -hh - radius);
  shape.quadraticCurveTo(hw + radius, -hh - radius, hw + radius, -hh);
  shape.lineTo(hw + radius, hh);
  shape.quadraticCurveTo(hw + radius, hh + radius, hw, hh + radius);
  shape.lineTo(-hw, hh + radius);
  shape.quadraticCurveTo(-hw - radius, hh + radius, -hw - radius, hh);
  shape.lineTo(-hw - radius, -hh);
  shape.quadraticCurveTo(-hw - radius, -hh - radius, -hw, -hh - radius);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.025,
  });
  geo.center();
  return geo;
}

export function CinemaChairInstances({ selection }: CinemaChairInstancesProps) {
  const cushionRef = useRef<THREE.InstancedMesh>(null);
  const backrestRef = useRef<THREE.InstancedMesh>(null);
  const headrestRef = useRef<THREE.InstancedMesh>(null);
  const pedestalRef = useRef<THREE.InstancedMesh>(null);
  const armrestRef = useRef<THREE.InstancedMesh>(null);

  const geometries = useMemo(() => {
    const cushion = createBeveledShapeGeometry(0.54, 0.11, 0.5, 0.06);
    const backrest = createBeveledShapeGeometry(0.54, 0.66, 0.11, 0.07);
    const headrest = createBeveledShapeGeometry(0.42, 0.19, 0.12, 0.06);
    const pedestal = new THREE.CylinderGeometry(0.06, 0.14, 0.36, 12);
    const armrest = createBeveledShapeGeometry(0.075, 0.06, 0.44, 0.02);

    return { cushion, backrest, headrest, pedestal, armrest };
  }, []);

  const materials = useMemo(() => {
    const velvet = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.86,
      metalness: 0.04,
      sheen: 0.65,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color('#64748b'),
    });

    const gunmetal = new THREE.MeshStandardMaterial({
      color: '#1f2028',
      roughness: 0.32,
      metalness: 0.85,
    });

    const armrestMat = new THREE.MeshStandardMaterial({
      color: '#141419',
      roughness: 0.48,
      metalness: 0.35,
    });

    return { velvet, gunmetal, armrestMat };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  // Populate static instance transforms once
  useEffect(() => {
    const cushionMesh = cushionRef.current;
    const backrestMesh = backrestRef.current;
    const headrestMesh = headrestRef.current;
    const pedestalMesh = pedestalRef.current;
    const armrestMesh = armrestRef.current;
    if (
      !cushionMesh ||
      !backrestMesh ||
      !headrestMesh ||
      !pedestalMesh ||
      !armrestMesh
    ) {
      return;
    }

    let chairIdx = 0;
    let armIdx = 0;

    for (let r = 0; r < ROWS.length; r++) {
      for (let s = 1; s <= SEATS_PER_ROW; s++) {
        const [wx, wy, wz] = getSeatWorldPosition(r, s);

        // Slight inward toe-in toward screen center for outer seats
        const toeYaw = -wx * 0.018;

        // 1. Pedestal base
        _dummy.position.set(wx, wy + 0.18, wz + 0.02);
        _dummy.rotation.set(0, toeYaw, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        pedestalMesh.setMatrixAt(chairIdx, _dummy.matrix);

        // 2. Seat cushion
        _dummy.position.set(wx, wy + 0.4, wz - 0.03);
        _dummy.rotation.set(-0.06, toeYaw, 0);
        _dummy.updateMatrix();
        cushionMesh.setMatrixAt(chairIdx, _dummy.matrix);

        // 3. Reclined tall backrest
        _dummy.position.set(wx, wy + 0.74, wz + 0.24);
        _dummy.rotation.set(-0.16, toeYaw, 0);
        _dummy.updateMatrix();
        backrestMesh.setMatrixAt(chairIdx, _dummy.matrix);

        // 4. Plush headrest bolster
        _dummy.position.set(wx, wy + 1.07, wz + 0.27);
        _dummy.rotation.set(-0.08, toeYaw, 0);
        _dummy.updateMatrix();
        headrestMesh.setMatrixAt(chairIdx, _dummy.matrix);

        // 5. Left & right armrests
        const cosY = Math.cos(toeYaw);
        const sinY = Math.sin(toeYaw);
        for (const side of [-1, 1]) {
          const lx = side * 0.31;
          const lz = 0.02;
          const ax = wx + lx * cosY + lz * sinY;
          const az = wz - lx * sinY + lz * cosY;
          _dummy.position.set(ax, wy + 0.56, az);
          _dummy.rotation.set(0, toeYaw, 0);
          _dummy.updateMatrix();
          armrestMesh.setMatrixAt(armIdx, _dummy.matrix);
          armIdx++;
        }

        chairIdx++;
      }
    }

    [
      cushionMesh,
      backrestMesh,
      headrestMesh,
      pedestalMesh,
      armrestMesh,
    ].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    });
  }, []);

  // Update per-seat colors whenever selection changes
  useEffect(() => {
    const cushionMesh = cushionRef.current;
    const backrestMesh = backrestRef.current;
    const headrestMesh = headrestRef.current;
    if (!cushionMesh || !backrestMesh || !headrestMesh) return;

    let chairIdx = 0;
    for (let r = 0; r < ROWS.length; r++) {
      for (let s = 1; s <= SEATS_PER_ROW; s++) {
        const isSelected =
          selection.rowIndex === r && selection.seats.includes(s);
        const taken = isSeatTaken(r, s);
        const color = isSelected
          ? COLOR_SELECTED
          : taken
            ? COLOR_TAKEN
            : COLOR_FREE;

        cushionMesh.setColorAt(chairIdx, color);
        backrestMesh.setColorAt(chairIdx, color);
        headrestMesh.setColorAt(chairIdx, color);
        chairIdx++;
      }
    }

    if (cushionMesh.instanceColor) cushionMesh.instanceColor.needsUpdate = true;
    if (backrestMesh.instanceColor) backrestMesh.instanceColor.needsUpdate = true;
    if (headrestMesh.instanceColor) headrestMesh.instanceColor.needsUpdate = true;
  }, [selection.rowIndex, selection.seats]);

  return (
    <group>
      <instancedMesh
        ref={cushionRef}
        args={[geometries.cushion, materials.velvet, TOTAL_SEATS]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={backrestRef}
        args={[geometries.backrest, materials.velvet, TOTAL_SEATS]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={headrestRef}
        args={[geometries.headrest, materials.velvet, TOTAL_SEATS]}
        frustumCulled={false}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={pedestalRef}
        args={[geometries.pedestal, materials.gunmetal, TOTAL_SEATS]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={armrestRef}
        args={[geometries.armrest, materials.armrestMat, TOTAL_ARMRESTS]}
        frustumCulled={false}
      />

      {/* Subtle electric-blue rim glow strips on the selected chairs */}
      {selection.seats.map((seatNum) => {
        const [wx, wy, wz] = getSeatWorldPosition(selection.rowIndex, seatNum);
        const toeYaw = -wx * 0.018;
        return (
          <group key={`glow-${selection.rowIndex}-${seatNum}`} position={[wx, wy, wz]} rotation={[0, toeYaw, 0]}>
            <mesh position={[0, 1.16, 0.25]}>
              <boxGeometry args={[0.38, 0.02, 0.03]} />
              <meshStandardMaterial
                color="#60A5FA"
                emissive="#3B82F6"
                emissiveIntensity={2.2}
                roughness={0.2}
              />
            </mesh>
            <mesh position={[0, 0.02, -0.24]}>
              <boxGeometry args={[0.46, 0.015, 0.02]} />
              <meshStandardMaterial
                color="#60A5FA"
                emissive="#2563EB"
                emissiveIntensity={1.6}
                roughness={0.3}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
