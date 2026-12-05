import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { MOVIE_INFO, SeatSelection } from '../data/auditorium';
import type { ViewMode } from './BottomBar';
import {
  AuditoriumArchitecture,
  EnvironmentSetup,
} from './auditorium/AuditoriumArchitecture';
import { CameraDiveRig } from './auditorium/CameraDiveRig';
import { CinemaChairInstances } from './auditorium/CinemaChairInstances';
import { detectSoftwareWebGL } from './auditorium/proceduralTextures';

interface Auditorium3DProps {
  mode: ViewMode;
  selection: SeatSelection;
  onUserLooked?: () => void;
}

export function Auditorium3D({
  mode,
  selection,
  onUserLooked,
}: Auditorium3DProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return (
      <div
        onContextMenu={(e) => e.preventDefault()}
        className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090B] p-6 text-center"
      >
        <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-white/10 bg-zinc-950 shadow-2xl">
          <img
            src={MOVIE_INFO.screenTextureUrl}
            alt="ECLIPSE: HORIZON theater screen preview"
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            className="aspect-video w-full object-cover"
          />
          <div className="px-4 py-3 text-xs text-zinc-400">
            3D auditorium preview paused. Switch back to Seats or refresh to restore WebGL.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={`absolute inset-0 ${
        mode === 'preview'
          ? 'cursor-grab active:cursor-grabbing'
          : 'pointer-events-none'
      }`}
    >
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ fov: 48, near: 0.1, far: 100, position: [0, 15.8, 4.6] }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault();
              setContextLost(true);
            },
            false,
          );
          canvas.addEventListener(
            'webglcontextrestored',
            () => {
              setContextLost(false);
            },
            false,
          );
        }}
      >
        <EnvironmentSetup />
        <AuditoriumArchitecture />
        <CinemaChairInstances selection={selection} />
        <CameraDiveRig
          mode={mode}
          selection={selection}
          onUserLooked={onUserLooked}
        />
      </Canvas>
    </div>
  );
}
