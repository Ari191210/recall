import { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Edges } from '@react-three/drei'
import * as THREE from 'three'
import { Label, Vessel, Particles } from './explainers.jsx'

const UP = new THREE.Vector3(0, 1, 0)
const span = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = Math.max(d.length(), 1e-4); return { mid: A.clone().add(B).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), len } }
const Mat = ({ c, o }) => <meshStandardMaterial color={c} roughness={0.4} transparent={!!o} opacity={o || 1} depthWrite={!o} side={o ? THREE.DoubleSide : THREE.FrontSide} />
function Arrow({ a, b, c, l }) {
  const { mid, q, len } = span(a, b), head = Math.min(0.26, len * 0.5)
  return <><group position={mid} quaternion={q}><mesh position={[0, -head / 2, 0]} scale={[1, Math.max(len - head, 1e-3), 1]}><cylinderGeometry args={[0.04, 0.04, 1, 12]} /><Mat c={c} /></mesh><mesh position={[0, len / 2 - head / 2, 0]} scale={[1, head / 0.26, 1]}><coneGeometry args={[0.11, 0.26, 16]} /><Mat c={c} /></mesh></group>
    {l && <Label at={[b[0] + (b[0] - a[0]) / len * 0.28, b[1] + (b[1] - a[1]) / len * 0.28, b[2] + (b[2] - a[2]) / len * 0.28]}>{l}</Label>}</>
}
function Rod({ a, b, r, c, l, o }) { const { mid, q, len } = span(a, b); return <><mesh position={mid} quaternion={q} scale={[r, len, r]}><cylinderGeometry args={[1, 1, 1, 20]} /><Mat c={c} o={o} /></mesh>{l && <Label at={[mid.x, mid.y, mid.z + r]}>{l}</Label>}</> }
function Path({ pts, c, r }) {
  const key = pts.map(p => p.map(n => n.toFixed(3)).join()).join(';')
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.1), Math.min(400, Math.max(8, pts.length * 2)), r, 6), [key, r])
  return <mesh geometry={geo}><Mat c={c} /></mesh>
}
function Surface({ fn, w, d, c, id }) {
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(w, d, 60, 40); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, fn(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return g }, [id, w, d])
  return <mesh geometry={geo}><meshStandardMaterial color={c} side={THREE.DoubleSide} roughness={0.5} /></mesh>
}
function Item({ i }) {
  switch (i.k) {
    case 'ball': return <group position={i.at}><mesh scale={i.r}><sphereGeometry args={[1, 28, 20]} /><Mat c={i.c} /></mesh>{i.l != null && <Label at={[0, 0, i.r]}>{i.l}</Label>}</group>
    case 'box': return <group position={i.at} rotation={i.rot || [0, 0, 0]}><mesh scale={i.size.map(s => Math.max(s, 1e-3))}><boxGeometry /><Mat c={i.c} o={i.soft ? 0.55 : i.o} /></mesh>{i.l != null && i.l !== '' && <Label at={[0, 0, i.size[2] / 2]}>{i.l}</Label>}{i.cap != null && <Label at={[0, i.size[1] / 2 + 0.25, 0]}>{i.cap}</Label>}{i.foot != null && <Label at={[0, -i.size[1] / 2 - 0.25, 0]}>{i.foot}</Label>}</group>
    case 'disc': return <group position={i.at} rotation={i.rot || [0, 0, 0]}><mesh scale={[1, i.h, 1]}><cylinderGeometry args={[i.r2 ?? i.r, i.r, 1, 48]} /><Mat c={i.c} o={i.o} /></mesh>{i.l != null && <Label at={[0, 0, i.r]}>{i.l}</Label>}</group>
    case 'arrow': return <Arrow {...i} />
    case 'rod': return <Rod {...i} />
    case 'path': return <Path {...i} />
    case 'label': return <Label at={i.at} big={i.big}>{i.l}</Label>
    case 'vessel': return <group position={i.at}><Vessel size={i.size} /></group>
    case 'gas': return <Particles groups={i.groups.map(([n, color, r]) => ({ n: Math.max(0, Math.round(n)), color, r }))} size={i.size} speed={i.speed} y={i.y} />
    case 'surface': return <Surface {...i} />
  }
}
export function Drawn({ e, v }) {
  const [t, setT] = useState(0), last = useRef(0)
  useFrame((_, dt) => { if (e.anim) { last.current += Math.min(dt, 0.05); setT(last.current) } })
  return e.draw(v, t).flat(3).filter(Boolean).map((i, k) => <Item key={k + i.k} i={i} />)
}
