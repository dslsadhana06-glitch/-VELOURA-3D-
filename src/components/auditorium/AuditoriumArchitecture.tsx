import { useEffect, useMemo, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AUDITORIUM_LAYOUT,
  getRowFloorY,
  getRowZ,
  MOVIE_INFO,
  ROWS,
} from '../../data/auditorium';
import {
  createAcousticWallTexture,
  createCarpetTexture,
  createFallbackScreenTexture,
} from './proceduralTextures';

const WALL_X = 6.25;
const LED_STRIP_Z_POSITIONS = [-7.0, -4.4, -1.8, 0.8, 3.4, 6.0];
const CEILING_RIB_Z_POSITIONS = [-8.2, -5.8, -3.4, -1.0, 1.4, 3.8, 6.2, 8.6];

function createCurvedScreenGeometry(
  width: number,
  height: number,
  radius: number,
  widthSegments = 48,
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, widthSegments, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const theta = x / radius;
    const curvedX = Math.sin(theta) * radius;
    const curvedZ = radius - Math.cos(theta) * radius;
    pos.setX(i, curvedX);
    pos.setZ(i, curvedZ);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function EnvironmentSetup() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const renderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = renderTarget.texture;
    scene.environmentIntensity = 0.28;

    return () => {
      scene.environment = null;
      renderTarget.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
    };
  }, [gl, scene]);

  return null;
}

export function AuditoriumArchitecture() {
  const { gl } = useThree();
  const fallbackTexture = useMemo(() => createFallbackScreenTexture(), []);
  const [screenTexture, setScreenTexture] =
    useState<THREE.Texture>(fallbackTexture);

  const carpetTexture = useMemo(() => {
    const t = createCarpetTexture();
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return t;
  }, [gl]);

  const wallTexture = useMemo(() => {
    const t = createAcousticWallTexture();
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return t;
  }, [gl]);

  const curvedScreenGeo = useMemo(
    () =>
      createCurvedScreenGeometry(
        AUDITORIUM_LAYOUT.screenWidth,
        AUDITORIUM_LAYOUT.screenHeight,
        AUDITORIUM_LAYOUT.screenCurveRadius,
        48,
      ),
    [],
  );

  const curvedBezelGeo = useMemo(
    () =>
      createCurvedScreenGeometry(
        AUDITORIUM_LAYOUT.screenWidth + 0.48,
        AUDITORIUM_LAYOUT.screenHeight + 0.44,
        AUDITORIUM_LAYOUT.screenCurveRadius + 0.05,
        48,
      ),
    [],
  );

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load(
      MOVIE_INFO.screenTextureUrl,
      (loaded) => {
        if (!active) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
        loaded.needsUpdate = true;
        setScreenTexture(loaded);
      },
      undefined,
      () => {
        // Keep fallbackTexture on load failure
      },
    );

    return () => {
      active = false;
    };
  }, [gl]);

  useEffect(() => {
    return () => {
      fallbackTexture.dispose();
      carpetTexture.dispose();
      wallTexture.dispose();
      curvedScreenGeo.dispose();
      curvedBezelGeo.dispose();
    };
  }, [
    fallbackTexture,
    carpetTexture,
    wallTexture,
    curvedScreenGeo,
    curvedBezelGeo,
  ]);

  useEffect(() => {
    return () => {
      if (screenTexture !== fallbackTexture) {
        screenTexture.dispose();
      }
    };
  }, [screenTexture, fallbackTexture]);

  return (
    <group>
      {/* Atmosphere & Balanced Cinema Lighting */}
      <color attach="background" args={['#070709']} />
      <fogExp2 attach="fog" args={['#070709', 0.022]} />

      <hemisphereLight args={['#1e293b', '#09090b', 0.45]} />

      {/* Soft ambient glow cast from the 16:9 movie screen */}
      <pointLight
        position={[0, 4.4, -7.2]}
        color="#f5b041"
        intensity={16}
        distance={28}
        decay={1.5}
      />
      <pointLight
        position={[-3.5, 4.0, -7.4]}
        color="#3b82f6"
        intensity={4.5}
        distance={22}
        decay={1.7}
      />
      {/* Gentle overhead auditorium reading/architectural fill */}
      <directionalLight
        position={[0, 12, 3]}
        color="#d4d4d8"
        intensity={0.55}
      />

      {/* Warm gold wall bounce lights */}
      <pointLight
        position={[-5.4, 3.6, -1.8]}
        color="#f59e0b"
        intensity={4.2}
        distance={13}
        decay={2}
      />
      <pointLight
        position={[5.4, 3.6, -1.8]}
        color="#f59e0b"
        intensity={4.2}
        distance={13}
        decay={2}
      />
      <pointLight
        position={[-5.4, 4.6, 3.4]}
        color="#f59e0b"
        intensity={3.6}
        distance={13}
        decay={2}
      />
      <pointLight
        position={[5.4, 4.6, 3.4]}
        color="#f59e0b"
        intensity={3.6}
        distance={13}
        decay={2}
      />

      {/* 16:9 Curved Cinema Screen + Matte Acoustic Proscenium Bezel */}
      <group
        position={[
          0,
          AUDITORIUM_LAYOUT.screenCenterY,
          AUDITORIUM_LAYOUT.screenZ,
        ]}
      >
        <mesh geometry={curvedScreenGeo}>
          <meshStandardMaterial
            map={screenTexture}
            emissiveMap={screenTexture}
            emissive="#ffffff"
            emissiveIntensity={1.18}
            roughness={0.42}
            metalness={0.04}
          />
        </mesh>

        {/* Matte black framing bezel recessed slightly behind */}
        <mesh geometry={curvedBezelGeo} position={[0, 0, -0.08]}>
          <meshStandardMaterial
            color="#050507"
            roughness={0.95}
            metalness={0.05}
          />
        </mesh>

        {/* Proscenium Stage Apron */}
        <mesh position={[0, -AUDITORIUM_LAYOUT.screenCenterY + 0.2, 0.35]}>
          <boxGeometry args={[14.8, 0.4, 1.4]} />
          <meshStandardMaterial color="#0b0b0e" roughness={0.9} />
        </mesh>
      </group>

      {/* Main Front Floor */}
      <mesh position={[0, 0, -6.8]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[13.2, 7.6]} />
        <meshStandardMaterial
          map={carpetTexture}
          roughness={0.92}
          metalness={0.05}
        />
      </mesh>

      {/* 8 Stadium-Stepped Tiers + Warm Gold Aisle Step LEDs */}
      {ROWS.map((rowLabel, r) => {
        const y = getRowFloorY(r);
        const z = getRowZ(r);
        const tierHeight = y + 0.15;
        return (
          <group key={`tier-${rowLabel}`}>
            {/* Tier platform */}
            <mesh position={[0, tierHeight / 2 - 0.15, z + 0.05]} receiveShadow>
              <boxGeometry args={[12.5, tierHeight, AUDITORIUM_LAYOUT.rowStepZ]} />
              <meshStandardMaterial
                map={carpetTexture}
                roughness={0.92}
                metalness={0.04}
              />
            </mesh>

            {/* Warm-gold LED step strips flanking the center aisle */}
            {[-0.52, 0.52].map((aisleX, idx) => (
              <mesh
                key={`step-led-${r}-${idx}`}
                position={[
                  aisleX,
                  y + 0.012,
                  z - AUDITORIUM_LAYOUT.rowStepZ / 2 + 0.08,
                ]}
              >
                <boxGeometry args={[0.04, 0.02, AUDITORIUM_LAYOUT.rowStepZ * 0.72]} />
                <meshStandardMaterial
                  color="#fbbf24"
                  emissive="#f59e0b"
                  emissiveIntensity={2.0}
                  roughness={0.25}
                />
              </mesh>
            ))}

            {/* Horizontal riser nose glow strip across aisle */}
            <mesh
              position={[
                0,
                y + 0.008,
                z - AUDITORIUM_LAYOUT.rowStepZ / 2 + 0.04,
              ]}
            >
              <boxGeometry args={[1.06, 0.015, 0.025]} />
              <meshStandardMaterial
                color="#fbbf24"
                emissive="#d97706"
                emissiveIntensity={1.6}
                roughness={0.3}
              />
            </mesh>
          </group>
        );
      })}

      {/* Rear Auditorium Wall & Projection Booth Window */}
      <group position={[0, 4.8, 9.2]}>
        <mesh>
          <boxGeometry args={[13.2, 10.6, 0.4]} />
          <meshStandardMaterial
            map={wallTexture}
            roughness={0.88}
            metalness={0.08}
          />
        </mesh>
        {/* Projection booth glass aperture */}
        <mesh position={[0, 2.2, -0.22]}>
          <boxGeometry args={[2.2, 0.75, 0.06]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive="#f59e0b"
            emissiveIntensity={0.35}
            roughness={0.15}
            metalness={0.7}
          />
        </mesh>
      </group>

      {/* Left & Right Dark Acoustic Walls + Vertical Warm-Gold LED Strips */}
      {[-1, 1].map((side) => {
        const wallX = side * WALL_X;
        return (
          <group key={`wall-${side}`}>
            {/* Main side acoustic wall */}
            <mesh position={[wallX, 4.8, -0.4]}>
              <boxGeometry args={[0.35, 10.6, 20.4]} />
              <meshStandardMaterial
                map={wallTexture}
                roughness={0.88}
                metalness={0.06}
              />
            </mesh>

            {/* Architectural pilasters & recessed vertical warm-gold LED strips */}
            {LED_STRIP_Z_POSITIONS.map((stripZ, idx) => (
              <group
                key={`led-pilaster-${side}-${idx}`}
                position={[wallX - side * 0.2, 4.6, stripZ]}
              >
                {/* Dark matte architectural rib */}
                <mesh position={[0, 0, side * 0.02]}>
                  <boxGeometry args={[0.18, 9.2, 0.26]} />
                  <meshStandardMaterial
                    color="#111116"
                    roughness={0.65}
                    metalness={0.25}
                  />
                </mesh>
                {/* Vertical warm-gold LED light strip */}
                <mesh position={[-side * 0.095, 0.1, 0]}>
                  <boxGeometry args={[0.022, 6.8, 0.055]} />
                  <meshStandardMaterial
                    color="#fde68a"
                    emissive="#f59e0b"
                    emissiveIntensity={2.6}
                    roughness={0.2}
                  />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* Acoustic Ceiling & Transverse Baffle Ribs */}
      <mesh position={[0, 9.8, -0.4]}>
        <boxGeometry args={[13.2, 0.35, 20.4]} />
        <meshStandardMaterial color="#070709" roughness={0.95} />
      </mesh>
      {CEILING_RIB_Z_POSITIONS.map((ribZ, idx) => (
        <mesh key={`ceiling-rib-${idx}`} position={[0, 9.35, ribZ]}>
          <boxGeometry args={[12.2, 0.42, 0.22]} />
          <meshStandardMaterial color="#0d0d12" roughness={0.86} />
        </mesh>
      ))}
    </group>
  );
}
