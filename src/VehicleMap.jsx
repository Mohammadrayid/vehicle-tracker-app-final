import React, { useEffect, useState, useRef, useMemo } from 'react'
import { MapContainer, TileLayer, Polyline } from 'react-leaflet'
import L from 'leaflet'
import AnimatedMarker from './AnimatedMarker'
import { calculateSpeedKmH } from './utils'

const INITIAL_CENTER = [17.385044, 78.486671]

const vehicleIcon = L.divIcon({
  className: 'vehicle-emoji',
  html: '<span style="font-size:20px">🚗</span>',
  iconSize: [24,24],
  iconAnchor: [12,12]
})

export default function VehicleMap(){
  const [routeData, setRouteData] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const intervalRef = useRef(null)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const res = await fetch('/dummy-route.json')
        const data = await res.json()
        if (!mounted) return
        const clean = data.map(p => ({ lat: p.latitude, lng: p.longitude, timestamp: p.timestamp }))
        setRouteData(clean)
      } catch (e) {
        console.error('Failed to load route file', e)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  // play/pause interval
  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (isPlaying && routeData.length > 0) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex(prev => {
          if (prev >= routeData.length - 1) {
            clearInterval(intervalRef.current)
            return prev
          }
          return prev + 1
        })
      }, 1200)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [isPlaying, routeData])

  const fullCoords = useMemo(() => routeData.map(p => [p.lat, p.lng]), [routeData])
  const traveled = useMemo(() => routeData.slice(0, currentIndex + 1).map(p => [p.lat, p.lng]), [routeData, currentIndex])
  const currentPosition = routeData[currentIndex] || routeData[0] || { lat: INITIAL_CENTER[0], lng: INITIAL_CENTER[1], timestamp: null }

  const togglePlay = () => {
    // if finished, reset to 0 when starting again
    if (currentIndex >= routeData.length - 1) setCurrentIndex(0)
    setIsPlaying(p => !p)
  }
  const resetSim = () => { setIsPlaying(false); setCurrentIndex(0) }

  return (
    <div className="h-screen w-full relative">
      <MapContainer center={INITIAL_CENTER} zoom={16} scrollWheelZoom className="h-full w-full">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
        { fullCoords.length > 0 && <Polyline pathOptions={{ color: 'gray', weight: 3, opacity: 0.6 }} positions={fullCoords} /> }
        { traveled.length > 0 && <Polyline pathOptions={{ color: 'red', weight: 5, opacity: 0.9 }} positions={traveled} /> }
        { currentPosition && <AnimatedMarker position={[currentPosition.lat, currentPosition.lng]} icon={vehicleIcon} duration={1000} /> }
      </MapContainer>

      <div className="absolute top-4 right-4 z-[1000] p-4 bg-white rounded-lg shadow-md w-full max-w-xs">
        <h3 className="font-bold mb-2">Vehicle Status</h3>
        <div className="text-sm space-y-1">
          <div>Coordinate: <span className="font-mono text-blue-600">{currentPosition.lat?.toFixed(6)}, {currentPosition.lng?.toFixed(6)}</span></div>
          <div>Timestamp: <span className="text-gray-700">{currentPosition.timestamp ? new Date(currentPosition.timestamp).toLocaleString() : 'N/A'}</span></div>
          <div>Speed: <span className="text-gray-700">{calculateSpeedKmH(currentIndex, routeData)} km/h</span></div>
          <div>Point: <span className="font-mono">{currentIndex + 1} / {routeData.length}</span></div>
        </div>

        <div className="mt-3 flex gap-2">
          <button onClick={togglePlay} className="flex-1 px-3 py-2 rounded text-white" style={{ backgroundColor: isPlaying ? '#ef4444' : '#16a34a' }}>{isPlaying ? 'Pause' : 'Play'}</button>
          <button onClick={resetSim} className="px-3 py-2 rounded bg-gray-200">Reset</button>
        </div>

        <div className="mt-3">
          <input type="range" min="0" max={Math.max(0, routeData.length - 1)} value={currentIndex} onChange={(e) => { setCurrentIndex(Number(e.target.value)); setIsPlaying(false) }} className="w-full" />
        </div>
        <div className="mt-2 text-xs text-gray-500">Use slider to scrub the route. Play animates automatically.</div>
      </div>
    </div>
  )
}
