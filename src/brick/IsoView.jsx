import { useEffect, useRef } from 'react'
import { drawModel } from './iso.js'

// Affiche `full` en 3D isométrique ; `count` pièces posées, étape courante en surbrillance.
export default function IsoView({ full, count, hlFrom = 0, hlTo = 0, rot = 2, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const draw = () => drawModel(c, full, { count: count ?? full.length, rot, hlFrom, hlTo })
    draw()
    const ro = new ResizeObserver(draw)
    ro.observe(c)
    return () => ro.disconnect()
  }, [full, count, hlFrom, hlTo, rot])
  return <canvas ref={ref} className={`block w-full h-full ${className}`} />
}
