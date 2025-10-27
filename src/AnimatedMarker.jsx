import React, { useEffect, useRef } from 'react'
import { Marker, useMap } from 'react-leaflet'
import L from 'leaflet'

export default function AnimatedMarker({ position, icon, duration = 1200 }) {
  const markerRef = useRef(null)
  const map = useMap()

  useEffect(() => {
    if (!markerRef.current || !position) return
    const marker = markerRef.current
    try {
      const start = marker.getLatLng()
      const end = L.latLng(position)
      // If marker has no position yet, set immediately
      if (!start || isNaN(start.lat) || isNaN(start.lng)) {
        marker.setLatLng(end)
        return
      }
      const startTime = performance.now()
      const animate = (now) => {
        const elapsed = now - startTime
        const t = Math.min(1, elapsed / duration)
        const lat = start.lat + (end.lat - start.lat) * t
        const lng = start.lng + (end.lng - start.lng) * t
        marker.setLatLng([lat, lng])
        if (t < 1) requestAnimationFrame(animate)
        else marker.setLatLng(end)
      }
      requestAnimationFrame(animate)
      // keep in view (optional)
      map.panTo(end, { animate: true, duration: 0.5 })
    } catch (e) {
      // fallback: set directly
      markerRef.current.setLatLng(L.latLng(position))
    }
  }, [position, duration, map])

  return <Marker ref={markerRef} position={position} icon={icon} />
}
