'use client'

import {
  Canvas,
  useFrame,
  useThree,
  type ThreeEvent,
} from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import type { Move, Square } from 'chess.js'
import { PieceModel } from './pieces'
import type { GameStatus, PieceEntry } from '@/hooks/use-chess-game'

const FILES = 'abcdefgh'
const LIGHT_SQUARE = '#d3a35f'
const DARK_SQUARE = '#6f3d1d'

function sqToWorld(square: Square): THREE.Vector3 {
  const file = FILES.indexOf(square[0])
  const rank = Number(square[1])
  return new THREE.Vector3(file - 3.5, 0, 3.5 - (rank - 1))
}

function isDarkSquare(square: Square): boolean {
  const file = FILES.indexOf(square[0])
  const rank = Number(square[1])
  return (file + rank - 1) % 2 === 0
}

const ALL_SQUARES: Square[] = FILES.split('').flatMap((f) =>
  [1, 2, 3, 4, 5, 6, 7, 8].map((r) => (f + r) as Square),
)

type PointerDownRef = React.RefObject<{ x: number; y: number } | null>

function clickGuard(
  e: ThreeEvent<MouseEvent>,
  pointerDownRef: PointerDownRef,
): boolean {
  const down = pointerDownRef.current
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
    return false
  }
  return true
}

function SquareTile({
  square,
  pointerDownRef,
  onSelect,
  hoverable,
}: {
  square: Square
  pointerDownRef: PointerDownRef
  onSelect: (square: Square) => void
  hoverable: boolean
}) {
  const pos = sqToWorld(square)
  return (
    <mesh
      position={[pos.x, -0.06, pos.z]}
      receiveShadow
      onPointerDown={(e) => {
        pointerDownRef.current = { x: e.clientX, y: e.clientY }
      }}
      onClick={(e) => {
        if (!clickGuard(e, pointerDownRef)) return
        e.stopPropagation()
        onSelect(square)
      }}
      onPointerOver={(e) => {
        if (hoverable) {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <boxGeometry args={[1, 0.12, 1]} />
      <meshStandardMaterial
        color={isDarkSquare(square) ? DARK_SQUARE : LIGHT_SQUARE}
        roughness={0.55}
        metalness={0.05}
      />
    </mesh>
  )
}

function TintSquare({
  square,
  color,
  opacity,
  y = 0.006,
}: {
  square: Square
  color: string
  opacity: number
  y?: number
}) {
  const pos = sqToWorld(square)
  return (
    <mesh position={[pos.x, y, pos.z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[0.96, 0.96]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  )
}

function MoveDot({ square }: { square: Square }) {
  const pos = sqToWorld(square)
  return (
    <mesh position={[pos.x, 0.01, pos.z]} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[0.16, 32]} />
      <meshBasicMaterial
        color="#22c55e"
        transparent
        opacity={0.65}
        depthWrite={false}
      />
    </mesh>
  )
}

function CaptureRing({ square }: { square: Square }) {
  const pos = sqToWorld(square)
  return (
    <mesh position={[pos.x, 0.01, pos.z]} rotation-x={-Math.PI / 2}>
      <ringGeometry args={[0.3, 0.42, 40]} />
      <meshBasicMaterial
        color="#ef4444"
        transparent
        opacity={0.8}
        depthWrite={false}
      />
    </mesh>
  )
}

function CheckGlow({ square }: { square: Square }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(({ clock }) => {
    if (mat.current) {
      mat.current.opacity = 0.28 + 0.16 * Math.sin(clock.elapsedTime * 5)
    }
  })
  const pos = sqToWorld(square)
  return (
    <mesh position={[pos.x, 0.012, pos.z]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[0.98, 0.98]} />
      <meshBasicMaterial
        ref={mat}
        color="#ef4444"
        transparent
        opacity={0.3}
        depthWrite={false}
      />
    </mesh>
  )
}

function AnimatedPiece({
  piece,
  selected,
  hoverable,
  pointerDownRef,
  onSelect,
}: {
  piece: PieceEntry
  selected: boolean
  hoverable: boolean
  pointerDownRef: PointerDownRef
  onSelect: (square: Square) => void
}) {
  const group = useRef<THREE.Group>(null)
  const target = useMemo(() => sqToWorld(piece.square), [piece.square])
  const hop = useRef(0)
  const scale = useRef(1)

  useEffect(() => {
    if (group.current) {
      hop.current = group.current.position.distanceTo(target)
    }
  }, [target])

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const remaining = g.position.distanceTo(target)
    const k = 1 - Math.exp(-12 * dt)
    g.position.lerp(target, k)
    if (hop.current > 0.3 && remaining > 0.02) {
      const p = THREE.MathUtils.clamp(1 - remaining / hop.current, 0, 1)
      g.position.y = 0.35 * Math.sin(p * Math.PI)
    } else if (remaining <= 0.02) {
      g.position.set(target.x, 0, target.z)
    }
    const targetScale = selected ? 1.07 : 1
    scale.current += (targetScale - scale.current) * k
    g.scale.setScalar(scale.current)
  })

  return (
    <group
      ref={group}
      position={[target.x, 0, target.z]}
      onPointerDown={(e) => {
        pointerDownRef.current = { x: e.clientX, y: e.clientY }
      }}
      onClick={(e) => {
        if (!clickGuard(e, pointerDownRef)) return
        e.stopPropagation()
        onSelect(piece.square)
      }}
      onPointerOver={(e) => {
        if (hoverable) {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
        }
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <PieceModel type={piece.type} color={piece.color} />
      {selected && (
        <mesh position={[0, 0.012, 0]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.36, 0.46, 40]} />
          <meshBasicMaterial
            color="#fbbf24"
            transparent
            opacity={0.9}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  )
}

// Pull the camera back on narrow screens so the full board stays in frame.
function CameraRig() {
  const camera = useThree((s) => s.camera)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  useEffect(() => {
    const aspect = width / height
    const factor = THREE.MathUtils.clamp(1.35 / aspect, 1, 1.9)
    const dir = new THREE.Vector3(0, 7.6, 10.8)
    const dist = dir.length() * factor
    dir.normalize().multiplyScalar(dist)
    camera.position.copy(dir)
    camera.updateProjectionMatrix()
  }, [camera, width, height])
  return null
}

function RotatingBoard({
  flipped,
  children,
}: {
  flipped: boolean
  children: React.ReactNode
}) {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    const g = ref.current
    if (!g) return
    const targetRot = flipped ? Math.PI : 0
    const k = 1 - Math.exp(-7 * dt)
    g.rotation.y += (targetRot - g.rotation.y) * k
  })
  return <group ref={ref}>{children}</group>
}

export default function Scene3D({
  pieces,
  selected,
  targets,
  lastMove,
  status,
  flipped,
  onSelectSquare,
}: {
  pieces: PieceEntry[]
  selected: Square | null
  targets: Map<Square, Move[]>
  lastMove: { from: Square; to: Square } | null
  status: GameStatus
  flipped: boolean
  onSelectSquare: (square: Square) => void
}) {
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null)

  const kingSquare = useMemo(() => {
    if (!status.inCheck) return null
    const king = pieces.find(
      (p) => p.type === 'k' && p.color === status.turn,
    )
    return king?.square ?? null
  }, [pieces, status])

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0, 7.6, 10.8], fov: 42 }}
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#1d1712']} />
      <fog attach="fog" args={['#1d1712', 26, 46]} />
      <CameraRig />
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[6, 10, 5]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 6, -6]} intensity={0.35} />

      <mesh position={[0, -0.6, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[18, 48]} />
        <meshStandardMaterial color="#14100b" roughness={1} />
      </mesh>

      <RotatingBoard flipped={flipped}>
        {/* Board frame */}
        <mesh position={[0, -0.05, 4.35]} receiveShadow castShadow>
          <boxGeometry args={[9.4, 0.18, 0.7]} />
          <meshStandardMaterial color="#3b2211" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.05, -4.35]} receiveShadow castShadow>
          <boxGeometry args={[9.4, 0.18, 0.7]} />
          <meshStandardMaterial color="#3b2211" roughness={0.6} />
        </mesh>
        <mesh position={[4.35, -0.05, 0]} receiveShadow castShadow>
          <boxGeometry args={[0.7, 0.18, 8]} />
          <meshStandardMaterial color="#3b2211" roughness={0.6} />
        </mesh>
        <mesh position={[-4.35, -0.05, 0]} receiveShadow castShadow>
          <boxGeometry args={[0.7, 0.18, 8]} />
          <meshStandardMaterial color="#3b2211" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.33, 0]} receiveShadow>
          <boxGeometry args={[9.4, 0.5, 9.4]} />
          <meshStandardMaterial color="#2a1709" roughness={0.7} />
        </mesh>

        {/* Squares */}
        {ALL_SQUARES.map((sq) => (
          <SquareTile
            key={sq}
            square={sq}
            pointerDownRef={pointerDownRef}
            onSelect={onSelectSquare}
            hoverable={Boolean(selected && targets.has(sq))}
          />
        ))}

        {/* Highlights */}
        {lastMove && (
          <>
            <TintSquare square={lastMove.from} color="#fbbf24" opacity={0.22} />
            <TintSquare square={lastMove.to} color="#fbbf24" opacity={0.22} />
          </>
        )}
        {selected && (
          <TintSquare square={selected} color="#f59e0b" opacity={0.45} />
        )}
        {[...targets.entries()].map(([sq, moves]) =>
          moves.some((m) => m.captured) ? (
            <CaptureRing key={`cap-${sq}`} square={sq} />
          ) : (
            <MoveDot key={`dot-${sq}`} square={sq} />
          ),
        )}
        {kingSquare && <CheckGlow square={kingSquare} />}

        {/* Pieces */}
        {pieces.map((p) => (
          <AnimatedPiece
            key={p.id}
            piece={p}
            selected={selected === p.square}
            hoverable={p.color === status.turn && !status.gameOver}
            pointerDownRef={pointerDownRef}
            onSelect={onSelectSquare}
          />
        ))}
      </RotatingBoard>

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={4.5}
        maxDistance={26}
        minPolarAngle={0.15}
        maxPolarAngle={1.45}
        enableDamping
        dampingFactor={0.08}
        target={[0, 0.1, 0]}
      />
    </Canvas>
  )
}
