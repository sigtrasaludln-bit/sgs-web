import type { PuntoMapa } from './mapaSenales'

/** 16 ciudades del mundo, con Lima al centro de la red. */
export const PUNTOS_MUNDO: PuntoMapa[] = [
  { id: 'lima', nombre: 'Lima', lat: -12.05, lng: -77.04, principal: true },
  { id: 'bogota', nombre: 'Bogotá', lat: 4.71, lng: -74.07 },
  { id: 'mexico', nombre: 'Ciudad de México', lat: 19.43, lng: -99.13 },
  { id: 'nueva-york', nombre: 'Nueva York', lat: 40.71, lng: -74.01 },
  { id: 'sao-paulo', nombre: 'São Paulo', lat: -23.55, lng: -46.63 },
  { id: 'buenos-aires', nombre: 'Buenos Aires', lat: -34.6, lng: -58.38 },
  { id: 'santiago', nombre: 'Santiago', lat: -33.45, lng: -70.67 },
  { id: 'madrid', nombre: 'Madrid', lat: 40.42, lng: -3.7 },
  { id: 'ginebra', nombre: 'Ginebra', lat: 46.2, lng: 6.14 },
  { id: 'londres', nombre: 'Londres', lat: 51.51, lng: -0.13 },
  { id: 'johannesburgo', nombre: 'Johannesburgo', lat: -26.2, lng: 28.05 },
  { id: 'nairobi', nombre: 'Nairobi', lat: -1.29, lng: 36.82 },
  { id: 'nueva-delhi', nombre: 'Nueva Delhi', lat: 28.61, lng: 77.21 },
  { id: 'manila', nombre: 'Manila', lat: 14.6, lng: 120.98 },
  { id: 'tokio', nombre: 'Tokio', lat: 35.68, lng: 139.69 },
  { id: 'sidney', nombre: 'Sídney', lat: -33.87, lng: 151.21 },
]
