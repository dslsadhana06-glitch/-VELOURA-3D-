import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AUDITORIUM_LAYOUT,
  getSelectionEyePosition,
  SeatSelection,
} from '../../data/auditorium';
import type { ViewMode } from '../BottomBar';

interface CameraDiveRigProps {
  mode: ViewMode;
  selection: SeatSelection;
  onUserLooked?: () => void;
}

const OVERVIEW_POS = new THREE.Vector3(0, 15.8, 4.6);
const OVERVIEW_LOOK = new THREE.Vector3(0, 1.4, -1.6);

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _eyePos = new THREE.Vector3();

const MIN_YAW = -1.18;
const MAX_YAW = 1.18;
const MIN_PITCH = -0.26;
const MAX_PITCH = 0.42;

export function CameraDiveRig({
  mode,
  selection,
  onUserLooked,
}: CameraDiveRigProps) {
  const { camera, gl } = useThree();

  const currentPosRef = useRef(new THREE.Vector3().copy(OVERVIEW_POS));
  const currentLookRef = useRef(new THREE.Vector3().copy(OVERVIEW_LOOK));

  // Target & damped look angles relative to straight ahead (-Z)
  const targetYawRef = useRef(0);
  const targetPitchRef = useRef(0.08);
  const dampedYawRef = useRef(0);
  const dampedPitchRef = useRef(0.08);

  const isDraggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const prevModeRef = useRef<ViewMode>(mode);
  const onUserLookedRef = useRef(onUserLooked);
  onUserLookedRef.current = onUserLooked;

  // Compute ideal yaw & pitch toward center of curved screen from current eye position
  const getScreenAimAngles = (eyeX: number, eyeY: number, eyeZ: number) => {
    const dx = 0 - eyeX;
    const dy = AUDITORIUM_LAYOUT.screenCenterY - 0.35 - eyeY;
    const dz = AUDITORIUM_LAYOUT.screenZ - eyeZ;
    const horizDist = Math.hypot(dx, dz);
    // Straight ahead (-Z) is yaw = 0; looking left (-X) is positive yaw
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, horizDist);
    return {
      yaw: THREE.MathUtils.clamp(yaw, MIN_YAW, MAX_YAW),
      pitch: THREE.MathUtils.clamp(pitch, MIN_PITCH, MAX_PITCH),
    };
  };

  // Re-aim gently toward the screen center when diving from Seats -> Preview
  useEffect(() => {
    const prevMode = prevModeRef.current;
    prevModeRef.current = mode;

    if (mode === 'preview' && prevMode === 'seats') {
      const [ex, ey, ez] = getSelectionEyePosition(
        selection.rowIndex,
        selection.seats,
      );
      const aim = getScreenAimAngles(ex, ey, ez);
      targetYawRef.current = aim.yaw;
      targetPitchRef.current = aim.pitch;
    }
  }, [mode, selection.rowIndex, selection.seats]);

  // Also gently re-center aim when sliding along mini-row bar if user hasn't dragged far away
  useEffect(() => {
    if (mode !== 'preview') return;
    const [ex, ey, ez] = getSelectionEyePosition(
      selection.rowIndex,
      selection.seats,
    );
    const aim = getScreenAimAngles(ex, ey, ez);
    targetYawRef.current = aim.yaw;
    targetPitchRef.current = aim.pitch;
  }, [mode, selection.rowIndex, selection.seats]);

  // Pointer & keyboard look controls (active only in Preview mode)
  useEffect(() => {
    const dom = gl.domElement;

    const handlePointerDown = (e: PointerEvent) => {
      if (mode !== 'preview') return;
      isDraggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      dom.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current || mode !== 'preview') return;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        onUserLookedRef.current?.();
      }

      const sensitivity = 0.0038;
      targetYawRef.current = THREE.MathUtils.clamp(
        targetYawRef.current + dx * sensitivity,
        MIN_YAW,
        MAX_YAW,
      );
      targetPitchRef.current = THREE.MathUtils.clamp(
        targetPitchRef.current + dy * sensitivity * 0.75,
        MIN_PITCH,
        MAX_PITCH,
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      isDraggingRef.current = false;
      if (dom.hasPointerCapture?.(e.pointerId)) {
        dom.releasePointerCapture(e.pointerId);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode !== 'preview') return;
      if (e.key === 'ArrowLeft') {
        targetYawRef.current = THREE.MathUtils.clamp(
          targetYawRef.current + 0.14,
          MIN_YAW,
          MAX_YAW,
        );
        onUserLookedRef.current?.();
      } else if (e.key === 'ArrowRight') {
        targetYawRef.current = THREE.MathUtils.clamp(
          targetYawRef.current - 0.14,
          MIN_YAW,
          MAX_YAW,
        );
        onUserLookedRef.current?.();
      }
    };

    dom.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      dom.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [gl.domElement, mode]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const persp = camera as THREE.PerspectiveCamera;

    // Smooth yaw & pitch damping
    dampedYawRef.current = THREE.MathUtils.damp(
      dampedYawRef.current,
      targetYawRef.current,
      7.5,
      delta,
    );
    dampedPitchRef.current = THREE.MathUtils.damp(
      dampedPitchRef.current,
      targetPitchRef.current,
      7.5,
      delta,
    );

    if (mode === 'seats') {
      _targetPos.copy(OVERVIEW_POS);
      _targetLook.copy(OVERVIEW_LOOK);

      if (Math.abs(persp.fov - 48) > 0.05) {
        persp.fov = THREE.MathUtils.damp(persp.fov, 48, 4.8, delta);
        persp.updateProjectionMatrix();
      }
    } else {
      const [ex, ey, ez] = getSelectionEyePosition(
        selection.rowIndex,
        selection.seats,
      );
      _eyePos.set(ex, ey, ez);
      _targetPos.copy(_eyePos);

      const yaw = dampedYawRef.current;
      const pitch = dampedPitchRef.current;
      const cosPitch = Math.cos(pitch);
      const dirX = -Math.sin(yaw) * cosPitch;
      const dirY = Math.sin(pitch);
      const dirZ = -Math.cos(yaw) * cosPitch;

      _targetLook.set(
        _eyePos.x + dirX * 12,
        _eyePos.y + dirY * 12,
        _eyePos.z + dirZ * 12,
      );

      if (Math.abs(persp.fov - 64) > 0.05) {
        persp.fov = THREE.MathUtils.damp(persp.fov, 64, 4.8, delta);
        persp.updateProjectionMatrix();
      }
    }

    const moveLambda = mode === 'preview' ? 4.6 : 4.2;
    const lookLambda = mode === 'preview' ? 5.8 : 4.4;

    currentPosRef.current.x = THREE.MathUtils.damp(
      currentPosRef.current.x,
      _targetPos.x,
      moveLambda,
      delta,
    );
    currentPosRef.current.y = THREE.MathUtils.damp(
      currentPosRef.current.y,
      _targetPos.y,
      moveLambda,
      delta,
    );
    currentPosRef.current.z = THREE.MathUtils.damp(
      currentPosRef.current.z,
      _targetPos.z,
      moveLambda,
      delta,
    );

    currentLookRef.current.x = THREE.MathUtils.damp(
      currentLookRef.current.x,
      _targetLook.x,
      lookLambda,
      delta,
    );
    currentLookRef.current.y = THREE.MathUtils.damp(
      currentLookRef.current.y,
      _targetLook.y,
      lookLambda,
      delta,
    );
    currentLookRef.current.z = THREE.MathUtils.damp(
      currentLookRef.current.z,
      _targetLook.z,
      lookLambda,
      delta,
    );

    camera.position.copy(currentPosRef.current);
    camera.lookAt(currentLookRef.current);
  });

  return null;
}
