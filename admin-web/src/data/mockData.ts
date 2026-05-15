import type {
  CameraFrame,
  FinanceSummaryCard,
  HistoryRecord,
  LaneStationData,
  PaymentReportRow,
  RenewalReportRow,
  SensorRecord,
  SensorSummary,
} from '../types'

export const laneStationData: LaneStationData = {
  title: 'Cổng Lý Thường Kiệt - Trạm Kép (Vào/Ra)',
  guard: 'Trần Văn A',
  timestamp: '12/04/2026 - 14:45:22',
  inboundPlate: '20B1-073.64',
  outboundPlateDb: '20B1-073.64',
  outboundPlateAlpr: '20B1-073.64',
  vehicleType: 'Xe máy',
  inboundCardStatus: 'Đang chờ...',
  inboundSubject: 'Chưa xác định',
  fee: '0 VND',
  owner: 'N. H. Phương',
  cardId: '20739369',
  checkInTime: '08:12:06',
  authStatus: 'SSO Hợp lệ',
}

export const cameraFrames: CameraFrame[] = [
  {
    id: 'cam-in-plate',
    title: '1. Camera biển số vào',
    assetPath: '/image/frame-1-inbound-plate.png',
    viewpoint: 'Cận cảnh biển số',
    capturedAt: '12/04/2026 - 14:42:10',
    lane: 'Lý Thường Kiệt - Vào',
    direction: 'Vao',
    plate: '20-B1 073.64',
    rider: '1 người điều khiển',
    notes: 'ALPR đọc được đầy đủ biển số từ frame vào.',
  },
  {
    id: 'cam-in-wide',
    title: '2. Toàn cảnh vào',
    assetPath: '/image/frame-2-inbound-wide.png',
    viewpoint: 'Toàn cảnh trạm vào',
    capturedAt: '12/04/2026 - 14:42:12',
    lane: 'Lý Thường Kiệt - Vào',
    direction: 'Vao',
    plate: '20B1-073.64',
    rider: 'Người lái xe máy màu xám',
    notes: 'Xe dừng tại booth quẹt thẻ và đang được giám sát.',
  },
  {
    id: 'cam-out-plate',
    title: '3. Camera biển số ra',
    assetPath: '/image/frame-3-outbound-plate.png',
    viewpoint: 'Cận cảnh biển số',
    capturedAt: '12/04/2026 - 14:45:18',
    lane: 'Lý Thường Kiệt - Ra',
    direction: 'Ra',
    plate: '20-B1 073.64',
    rider: '1 người điều khiển',
    notes: 'Biển số lúc ra trùng khớp với bản ghi trong DB.',
  },
  {
    id: 'cam-out-wide',
    title: '4. Toàn cảnh ra',
    assetPath: '/image/frame-4-outbound-wide.png',
    viewpoint: 'Toàn cảnh trạm ra',
    capturedAt: '12/04/2026 - 14:45:22',
    lane: 'Lý Thường Kiệt - Ra',
    direction: 'Ra',
    plate: '20B1-073.64',
    rider: 'Người lái đội nón bảo hiểm đen',
    notes: 'Xe rời trạm sau khi đối chiếu hợp lệ.',
  },
]

export const historyRecords: HistoryRecord[] = [
  {
    id: 'row-1',
    time: '14:45:22',
    cardId: '20739369',
    plate: '20B1-073.64',
    vehicleType: 'Xe máy',
    subject: 'Sinh viên',
    gateLane: 'Lý Thường Kiệt - Ra',
    status: 'RA',
  },
  {
    id: 'row-2',
    time: '14:42:10',
    cardId: '20739369',
    plate: '20B1-073.64',
    vehicleType: 'Xe máy',
    subject: 'Sinh viên',
    gateLane: 'Lý Thường Kiệt - Vào',
    status: 'VAO',
  },
  {
    id: 'row-3',
    time: '08:12:06',
    cardId: '20739369',
    plate: '20B1-073.64',
    vehicleType: 'Xe máy',
    subject: 'Sinh viên',
    gateLane: 'Lý Thường Kiệt - Đăng ký',
    status: 'VAO',
  },
]

export const financeSummaryCards: FinanceSummaryCard[] = [
  { id: 'total', label: 'TỔNG DOANH THU', value: '45.230.000 VND', tone: 'red' },
  { id: 'visitor', label: 'TỪ KHÁCH VÃNG LAI (TRẠM TỰ ĐỘNG)', value: '6.785.000 VND', tone: 'blue' },
  { id: 'renewal', label: 'TỪ GIA HẠN CHU KỲ (BKPAY)', value: '38.445.000 VND', tone: 'green' },
]

export const paymentReportRows: PaymentReportRow[] = [
  {
    id: 'pay-1',
    time: '14:45 12/04/2026',
    tempCardId: 'TEMP-0912',
    plate: '60B-456.78',
    amount: '5.000d',
    method: 'Tiền mặt',
    operator: 'Trần Văn A',
  },
  {
    id: 'pay-2',
    time: '14:32 12/04/2026',
    tempCardId: 'TEMP-0884',
    plate: '51A-002.14',
    amount: '30.000d',
    method: 'Mã QR (App)',
    operator: 'Tự động',
  },
]

export const renewalReportRows: RenewalReportRow[] = [
  {
    id: 'renew-1',
    date: '12/04/2026',
    personId: '20739369',
    name: 'Nguyễn Hồng Phương',
    newExpiry: '12/05/2026',
    amount: '30.000d',
    channel: 'BKPAY (Online)',
  },
  {
    id: 'renew-2',
    date: '11/04/2026',
    personId: '2012455',
    name: 'Lê Minh Quân',
    newExpiry: '11/05/2026',
    amount: '30.000d',
    channel: 'Trực tiếp (Cổng)',
  },
]

export const sensorSummaries: SensorSummary[] = [
  { id: 'total', label: 'TỔNG SỐ CẢM BIẾN', value: '3', tone: 'blue' },
  { id: 'online', label: 'ĐANG HOẠT ĐỘNG (ONLINE)', value: '2', tone: 'green' },
  { id: 'low-battery', label: 'CẢNH BÁO PIN YẾU', value: '1', tone: 'orange' },
  { id: 'offline', label: 'MẤT KẾT NỐI (OFFLINE)', value: '1', tone: 'red' },
]

export const sensorRecords: SensorRecord[] = [
  {
    id: 'SS-DA-A1-001',
    location: 'Dĩ An - Khu A - Vị trí 01',
    network: 'ONLINE',
    battery: 98,
    batteryLabel: '98%',
    updatedAt: '12/04/2026 - 15:00',
  },
  {
    id: 'SS-DA-A1-042',
    location: 'Dĩ An - Khu A - Vị trí 42',
    network: 'ONLINE',
    battery: 15,
    batteryLabel: '15%',
    updatedAt: '12/04/2026 - 14:58',
  },
  {
    id: 'SS-LTK-B2-015',
    location: 'Lý Thường Kiệt - Khu B',
    network: 'OFFLINE',
    battery: null,
    batteryLabel: 'Không rõ',
    updatedAt: '11/04/2026 - 22:15',
    danger: true,
  },
]
