import { AREAS } from './data'

// Approximate neighborhood centers used only to pick the nearest supported locality.
// A volunteer/provider never shares a precise home coordinate with patients.
export const areaCenters: Record<string, [number, number]> = {
  Kothrud: [18.5074, 73.8077], Baner: [18.5590, 73.7868], Hinjewadi: [18.5912, 73.7389],
  Shivajinagar: [18.5308, 73.8475], Hadapsar: [18.5089, 73.9260], 'Viman Nagar': [18.5679, 73.9143],
  Wakad: [18.5990, 73.7626], Camp: [18.5139, 73.8792],
}

export function nearestCareBridgeArea(lat: number, lng: number) {
  return AREAS.reduce((nearest, area) => {
    const [aLat, aLng] = areaCenters[area]
    const [nLat, nLng] = areaCenters[nearest]
    return Math.hypot(lat - aLat, lng - aLng) < Math.hypot(lat - nLat, lng - nLng) ? area : nearest
  }, AREAS[0])
}
