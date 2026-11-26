'use client'

import * as THREE from 'three'
import type { Color, PieceSymbol } from 'chess.js'

const whiteMat = new THREE.MeshStandardMaterial({
  color: '#e9dcc3',
  roughness: 0.35,
  metalness: 0.06,
})
const blackMat = new THREE.MeshStandardMaterial({
  color: '#2b241d',
  roughness: 0.42,
  metalness: 0.12,
})

// Lathe profiles: [radius, height] pairs traced from base to top (closed at axis).
const PROFILES: Record<string, [number, number][]> = {
  pawn: [
    [0, 0],
    [0.28, 0],
    [0.28, 0.07],
    [0.2, 0.13],
    [0.115, 0.18],
    [0.1, 0.3],
    [0.19, 0.36],
    [0.19, 0.41],
    [0.1, 0.47],
    [0.15, 0.55],
    [0.165, 0.62],
    [0.11, 0.68],
    [0, 0.7],
  ],
  rook: [
    [0, 0],
    [0.3, 0],
    [0.3, 0.08],
    [0.21, 0.15],
    [0.185, 0.24],
    [0.185, 0.56],
    [0.27, 0.62],
    [0.27, 0.74],
    [0.2, 0.74],
    [0.2, 0.66],
    [0, 0.66],
  ],
  bishop: [
    [0, 0],
    [0.29, 0],
    [0.29, 0.07],
    [0.2, 0.14],
    [0.12, 0.22],
    [0.105, 0.36],
    [0.19, 0.44],
    [0.19, 0.49],
    [0.115, 0.55],
    [0.16, 0.68],
    [0.145, 0.8],
    [0.055, 0.865],
    [0, 0.88],
  ],
  queen: [
    [0, 0],
    [0.32, 0],
    [0.32, 0.08],
    [0.22, 0.15],
    [0.13, 0.24],
    [0.11, 0.42],
    [0.2, 0.5],
    [0.2, 0.55],
    [0.12, 0.62],
    [0.17, 0.74],
    [0.225, 0.86],
    [0.235, 0.94],
    [0.18, 0.97],
    [0, 0.98],
  ],
  king: [
    [0, 0],
    [0.32, 0],
    [0.32, 0.08],
    [0.22, 0.15],
    [0.13, 0.24],
    [0.115, 0.44],
    [0.21, 0.52],
    [0.21, 0.57],
    [0.13, 0.64],
    [0.18, 0.76],
    [0.23, 0.9],
    [0.24, 0.99],
    [0.19, 1.03],
    [0.1, 1.07],
    [0, 1.08],
  ],
  knightBase: [
    [0, 0],
    [0.3, 0],
    [0.3, 0.08],
    [0.21, 0.15],
    [0.155, 0.24],
    [0.15, 0.34],
    [0.19, 0.41],
    [0.19, 0.46],
    [0, 0.46],
  ],
}

const latheCache = new Map<string, THREE.LatheGeometry>()

function latheGeo(key: string): THREE.LatheGeometry {
  let geo = latheCache.get(key)
  if (!geo) {
    const points = PROFILES[key].map(([x, y]) => new THREE.Vector2(x, y))
    geo = new THREE.LatheGeometry(points, 48)
    latheCache.set(key, geo)
  }
  return geo
}

// Horse-head silhouette drawn in the (x = front/back, y = up) plane,
// extruded along z to give the knight its width. Muzzle points toward -x,
// which maps to the piece's forward direction after rotation.
const KNIGHT_SHAPE: [number, number][] = [
  [-0.3, 0.1],
  [-0.32, 0.16],
  [-0.24, 0.2],
  [-0.12, 0.26],
  [-0.1, 0.36],
  [-0.06, 0.42],
  [-0.02, 0.34],
  [0.03, 0.4],
  [0.07, 0.3],
  [0.12, 0.2],
  [0.15, 0.06],
  [0.15, 0.0],
  [0.02, 0.0],
  [-0.18, 0.06],
  [-0.26, 0.07],
]

let knightHeadGeo: THREE.ExtrudeGeometry | null = null

function getKnightHead(): THREE.ExtrudeGeometry {
  if (!knightHeadGeo) {
    const shape = new THREE.Shape()
    shape.moveTo(KNIGHT_SHAPE[0][0], KNIGHT_SHAPE[0][1])
    for (let i = 1; i < KNIGHT_SHAPE.length; i++) {
      shape.lineTo(KNIGHT_SHAPE[i][0], KNIGHT_SHAPE[i][1])
    }
    shape.closePath()
    knightHeadGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.028,
      bevelSegments: 4,
      curveSegments: 8,
    })
  }
  return knightHeadGeo
}

function CrownSpheres({ mat }: { mat: THREE.Material }) {
  const items: React.ReactElement[] = []
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    items.push(
      <mesh
        key={i}
        position={[Math.sin(a) * 0.205, 0.985, Math.cos(a) * 0.205]}
        material={mat}
        castShadow
      >
        <sphereGeometry args={[0.038, 16, 16]} />
      </mesh>,
    )
  }
  return <group>{items}</group>
}

export function PieceModel({
  type,
  color,
}: {
  type: PieceSymbol
  color: Color
}) {
  const mat = color === 'w' ? whiteMat : blackMat
  // Black pieces face the opposite direction so knights meet head-on.
  const face = color === 'b' ? Math.PI : 0

  switch (type) {
    case 'p':
      return (
        <group rotation-y={face}>
          <mesh geometry={latheGeo('pawn')} material={mat} castShadow />
        </group>
      )
    case 'r':
      return (
        <group rotation-y={face}>
          <mesh geometry={latheGeo('rook')} material={mat} castShadow />
          {[0, 1, 2, 3].map((i) => {
            const a = (i * Math.PI) / 2
            return (
              <mesh
                key={i}
                position={[Math.sin(a) * 0.235, 0.76, Math.cos(a) * 0.235]}
                rotation-y={a}
                material={mat}
                castShadow
              >
                <boxGeometry args={[0.115, 0.11, 0.09]} />
              </mesh>
            )
          })}
        </group>
      )
    case 'n':
      return (
        <group rotation-y={face}>
          <mesh geometry={latheGeo('knightBase')} material={mat} castShadow />
          <mesh
            position={[0, 0.24, -0.02]}
            rotation-x={-0.25}
            material={mat}
            castShadow
          >
            <cylinderGeometry args={[0.095, 0.16, 0.4, 24]} />
          </mesh>
          <mesh
            geometry={getKnightHead()}
            material={mat}
            castShadow
            position={[0.07, 0.43, 0]}
            rotation-y={-Math.PI / 2}
          />
        </group>
      )
    case 'b':
      return (
        <group rotation-y={face}>
          <mesh geometry={latheGeo('bishop')} material={mat} castShadow />
          <mesh position={[0, 0.92, 0]} material={mat} castShadow>
            <sphereGeometry args={[0.048, 20, 20]} />
          </mesh>
        </group>
      )
    case 'q':
      return (
        <group rotation-y={face}>
          <mesh geometry={latheGeo('queen')} material={mat} castShadow />
          <CrownSpheres mat={mat} />
          <mesh position={[0, 1.05, 0]} material={mat} castShadow>
            <sphereGeometry args={[0.06, 20, 20]} />
          </mesh>
        </group>
      )
    case 'k':
      return (
        <group rotation-y={face}>
          <mesh geometry={latheGeo('king')} material={mat} castShadow />
          <mesh position={[0, 1.185, 0]} material={mat} castShadow>
            <boxGeometry args={[0.055, 0.2, 0.055]} />
          </mesh>
          <mesh position={[0, 1.215, 0]} material={mat} castShadow>
            <boxGeometry args={[0.16, 0.055, 0.055]} />
          </mesh>
        </group>
      )
    default:
      return null
  }
}
