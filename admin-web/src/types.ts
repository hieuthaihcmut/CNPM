export type PageKey = 'lane' | 'history' | 'report' | 'sensor'

export interface HistoryRecord {
  id: string
  time: string
  cardId: string
  plate: string
  vehicleType: string
  subject: string
  gateLane: string
  status: 'RA' | 'VAO'
}

export interface SensorSummary {
  id: string
  label: string
  value: string
  tone: 'blue' | 'green' | 'orange' | 'red'
}

export interface SensorRecord {
  id: string
  location: string
  network: 'ONLINE' | 'OFFLINE'
  battery: number | null
  batteryLabel: string
  updatedAt: string
  danger?: boolean
}

export interface LaneStationData {
  title: string
  guard: string
  timestamp: string
  inboundPlate: string
  outboundPlateDb: string
  outboundPlateAlpr: string
  vehicleType: string
  inboundCardStatus: string
  inboundSubject: string
  fee: string
  owner: string
  cardId: string
  checkInTime: string
  authStatus: string
}

export interface CameraFrame {
  id: string
  title: string
  assetPath: string
  viewpoint: string
  capturedAt: string
  lane: string
  direction: 'Vao' | 'Ra'
  plate: string
  rider: string
  notes: string
}

export interface FinanceSummaryCard {
  id: string
  label: string
  value: string
  tone: 'red' | 'blue' | 'green'
}

export interface PaymentReportRow {
  id: string
  time: string
  tempCardId: string
  plate: string
  amount: string
  method: string
  operator: string
}

export interface RenewalReportRow {
  id: string
  date: string
  personId: string
  name: string
  newExpiry: string
  amount: string
  channel: string
}
