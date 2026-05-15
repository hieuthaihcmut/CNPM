import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import './App.css'
import {
  cameraFrames,
  financeSummaryCards,
  historyRecords,
  laneStationData,
  paymentReportRows,
  renewalReportRows,
  sensorRecords,
  sensorSummaries,
} from './data/mockData'
import { exportHistoryToExcel, exportHistoryToPDF, exportPaymentReportToExcel, exportPaymentReportToPDF, exportRenewalReportToExcel, exportRenewalReportToPDF } from './utils/exportUtils'
import type {
  CameraFrame,
  FinanceSummaryCard,
  HistoryRecord,
  LaneStationData,
  PageKey,
  PaymentReportRow,
  RenewalReportRow,
  SensorRecord,
  SensorSummary,
} from './types'

const pages: { key: PageKey; label: string }[] = [
  { key: 'lane', label: 'Giám sát làn' },
  { key: 'history', label: 'Lịch sử ra vào' },
  { key: 'report', label: 'Báo cáo & Thống kê' },
  { key: 'sensor', label: 'Giám sát cảm biến' },
]

interface LaneScenarioSuccessPayload {
  direction: 'Vao' | 'Ra'
  plate: string
  occurredAt: number
  gateLane: string
  wasOverridden: boolean
}

function App() {
  const [activePage, setActivePage] = useState<PageKey>('lane')
  const [searchValue, setSearchValue] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('Tất cả đối tượng')
  const [stationState, setStationState] = useState(laneStationData)
  const [historyRows, setHistoryRows] = useState(historyRecords)
  const [syncEvents, setSyncEvents] = useState<LaneScenarioSuccessPayload[]>([])
  const [financeCards, setFinanceCards] = useState(financeSummaryCards)
  const [paymentRows, setPaymentRows] = useState(paymentReportRows)
  const [renewalRows] = useState(renewalReportRows)

  const filteredHistory = useMemo(() => {
    const keyword = searchValue.trim().toLowerCase()

    return historyRows.filter((item) => {
      const matchesKeyword =
        keyword.length === 0 ||
        [item.plate, item.cardId, item.subject, item.gateLane].join(' ').toLowerCase().includes(keyword)

      const matchesSubject = subjectFilter === 'Tất cả đối tượng' || item.subject === subjectFilter
      return matchesKeyword && matchesSubject
    })
  }, [historyRows, searchValue, subjectFilter])

  const latestInboundSync = syncEvents.find((event) => event.direction === 'Vao')
  const latestOutboundSync = syncEvents.find((event) => event.direction === 'Ra')

  const syncedFrames = useMemo(
    () =>
      cameraFrames.map((frame) => {
        if (frame.direction === 'Vao' && latestInboundSync) {
          return {
            ...frame,
            plate: stationState.inboundPlate,
            capturedAt: formatDateTime(latestInboundSync.occurredAt),
            notes: 'Lượt xe vào đã đồng bộ vào lịch sử và báo cáo.',
          }
        }

        if (frame.direction === 'Ra') {
          return {
            ...frame,
            plate: stationState.outboundPlateAlpr,
            capturedAt: latestOutboundSync ? formatDateTime(latestOutboundSync.occurredAt) : frame.capturedAt,
            notes: latestOutboundSync
              ? latestOutboundSync.wasOverridden
                ? 'Biển số lúc ra đã ghi đè và đồng bộ thành công vào hệ thống.'
                : 'Biển số lúc ra đối chiếu hợp lệ và đã đồng bộ vào hệ thống.'
              : frame.notes,
          }
        }

        return frame
      }),
    [latestInboundSync, latestOutboundSync, stationState.inboundPlate, stationState.outboundPlateAlpr],
  )

  const handleOutboundPlateChange = (plate: string) => {
    setStationState((current) => ({
      ...current,
      outboundPlateAlpr: plate,
    }))
  }

  const handleScenarioSuccess = (payload: LaneScenarioSuccessPayload) => {
    setSyncEvents((current) => [payload, ...current])

    setStationState((current) => ({
      ...current,
      inboundPlate: payload.direction === 'Vao' ? payload.plate : current.inboundPlate,
      outboundPlateAlpr: payload.direction === 'Ra' ? payload.plate : current.outboundPlateAlpr,
      timestamp: formatDateTime(payload.occurredAt),
      checkInTime: payload.direction === 'Vao' ? formatTime(payload.occurredAt) : current.checkInTime,
    }))

    setHistoryRows((current) => [
      {
        id: `sync-${payload.direction}-${payload.occurredAt}`,
        time: formatTime(payload.occurredAt),
        cardId: stationState.cardId,
        plate: payload.plate,
        vehicleType: stationState.vehicleType,
        subject: 'Sinh viên',
        gateLane: payload.gateLane,
        status: payload.direction === 'Vao' ? 'VAO' : 'RA',
      },
      ...current,
    ])

    if (payload.direction === 'Ra') {
      const feeText = formatCurrencyDisplay(parseCurrencyValue(stationState.fee))
      const paymentMethod = payload.wasOverridden ? 'Ghi đè ALPR' : 'MSSV/QR nội bộ'

      setPaymentRows((current) => [
        {
          id: `pay-sync-${payload.occurredAt}`,
          time: formatPaymentTime(payload.occurredAt),
          tempCardId: stationState.cardId,
          plate: payload.plate,
          amount: feeText,
          method: paymentMethod,
          operator: payload.wasOverridden ? stationState.guard : 'Tự động',
        },
        ...current,
      ])

      setFinanceCards((current) =>
        current.map((card) => {
          if (card.id === 'total' || card.id === 'visitor') {
            const nextValue = parseCurrencyCard(card.value) + parseCurrencyValue(stationState.fee)
            return { ...card, value: formatCardCurrency(nextValue) }
          }

          return card
        }),
      )
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar__brand">HCMUT PARKING</div>
        <nav className="sidebar__nav">
          {pages.map((page) => (
            <button
              key={page.key}
              type="button"
              className={page.key === activePage ? 'sidebar__link sidebar__link--active' : 'sidebar__link'}
              onClick={() => setActivePage(page.key)}
            >
              {page.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="workspace">
        {activePage === 'history' && (
          <HistoryPage
            rows={filteredHistory}
            searchValue={searchValue}
            onSearchChange={setSearchValue}
            subjectFilter={subjectFilter}
            onSubjectFilterChange={setSubjectFilter}
            onExportExcel={exportHistoryToExcel}
            onExportPDF={exportHistoryToPDF}
            availableFrames={cameraFrames}
          />
        )}
        {activePage === 'lane' && (
          <LanePage
            station={stationState}
            frames={syncedFrames}
            onOutboundPlateChange={handleOutboundPlateChange}
            onScenarioSuccess={handleScenarioSuccess}
          />
        )}
        {activePage === 'report' && (
          <ReportPage
            summaryCards={financeCards}
            paymentRows={paymentRows}
            renewalRows={renewalRows}
            onExportPaymentExcel={exportPaymentReportToExcel}
            onExportPaymentPDF={exportPaymentReportToPDF}
            onExportRenewalExcel={exportRenewalReportToExcel}
            onExportRenewalPDF={exportRenewalReportToPDF}
          />
        )}
        {activePage === 'sensor' && <SensorPage summaries={sensorSummaries} rows={sensorRecords} />}
      </main>
    </div>
  )
}

interface HistoryPageProps {
  rows: HistoryRecord[]
  searchValue: string
  onSearchChange: (value: string) => void
  subjectFilter: string
  onSubjectFilterChange: (value: string) => void
  onExportExcel: (records: HistoryRecord[]) => void
  onExportPDF: (records: HistoryRecord[]) => void
  availableFrames: CameraFrame[]
}

function HistoryPage({
  rows,
  searchValue,
  onSearchChange,
  subjectFilter,
  onSubjectFilterChange,
  onExportExcel,
  onExportPDF,
  availableFrames,
}: HistoryPageProps) {
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null)
  return (
    <>
      <TopBar
        title="Quản lý Lịch sử Ra/Vào Hệ thống"
        rightContent={
          <div className="header__account">
            <span className="header__user">Admin:</span>
            <span className="header__avatar">H</span>
            <span className="header__caret">v</span>
            <span className="header__zoom">72%</span>
            <span className="header__caret">v</span>
          </div>
        }
      />

      <section className="workspace__body">
        <div className="toolbar-card">
          <div className="filter-row">
            <FilterField label="TÌM KIẾM BIỂN SỐ">
              <input
                className="control control--input"
                value={searchValue}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Nhập biển số xe..."
              />
            </FilterField>

            <FilterField label="KHOẢNG THỜI GIAN">
              <div className="control control--static">12/04/2026 - 13/04/2026</div>
            </FilterField>

            <FilterField label="ĐỐI TƯỢNG">
              <select
                className="control control--select"
                value={subjectFilter}
                onChange={(event) => onSubjectFilterChange(event.target.value)}
              >
                <option>Tất cả đối tượng</option>
                <option>Sinh viên</option>
                <option>Giảng viên</option>
                <option>Khách vãng lai</option>
              </select>
            </FilterField>

            <div className="toolbar-actions">
              <button type="button" className="action action--blue">
                LỌC DỮ LIỆU
              </button>
              <button
                type="button"
                className="action action--green"
                onClick={() => onExportExcel(rows)}
              >
                XUẤT EXCEL
              </button>
              <button
                type="button"
                className="action action--slate"
                onClick={() => onExportPDF(rows)}
              >
                XUẤT PDF
              </button>
            </div>
          </div>
        </div>

        <div className="table-card table-card--history">
          <div className="history-table">
            <div className="history-table__head">
              <span>THỜI GIAN</span>
              <span>MÃ THẺ/UID</span>
              <span>BIỂN SỐ</span>
              <span>LOẠI XE</span>
              <span>ĐỐI TƯỢNG</span>
              <span>CỔNG/LÀN</span>
              <span>TRẠNG THÁI</span>
              <span>THAO TÁC</span>
            </div>

            {rows.map((row) => (
              <div key={row.id} className="history-table__row">
                <span>{row.time}</span>
                <span>{row.cardId}</span>
                <strong>{row.plate}</strong>
                <span>{row.vehicleType}</span>
                <span>{row.subject}</span>
                <span>{row.gateLane}</span>
                <span>
                  <span className={row.status === 'RA' ? 'status-pill status-pill--ra' : 'status-pill status-pill--vao'}>
                    {row.status}
                  </span>
                </span>
                <button
                  type="button"
                  className="link-button"
                  onClick={() => setSelectedHistoryId(row.id)}
                >
                  Xem ảnh ALPR
                </button>
              </div>
            ))}
          </div>

          <div className="table-footer">
            <span>{`Hiển thị ${rows.length} trong tổng số ${rows.length} lượt`}</span>
            <div className="pagination">
              <button type="button" className="page-button page-button--active">
                1
              </button>
              <button type="button" className="page-button">
                2
              </button>
              <button type="button" className="page-button">
                3
              </button>
              <button type="button" className="page-button page-button--ghost">
                ...
              </button>
            </div>
          </div>
        </div>
      </section>

      {selectedHistoryId && (
        <ImageViewerModal
          historyId={selectedHistoryId}
          frames={availableFrames}
          onClose={() => setSelectedHistoryId(null)}
        />
      )}
    </>
  )
}

interface ImageViewerModalProps {
  historyId: string
  frames: CameraFrame[]
  onClose: () => void
}

function ImageViewerModal({ historyId: _historyId, frames, onClose }: ImageViewerModalProps) {
  const [currentFrameIndex, setCurrentFrameIndex] = useState(0)

  // Get frames for this history record - show all available frames
  // In a real app, this would filter based on the plate/time
  const displayFrames = frames

  const currentFrame = displayFrames[currentFrameIndex]

  const goToPreviousFrame = () => {
    setCurrentFrameIndex((prev) => (prev > 0 ? prev - 1 : displayFrames.length - 1))
  }

  const goToNextFrame = () => {
    setCurrentFrameIndex((prev) => (prev < displayFrames.length - 1 ? prev + 1 : 0))
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-content--image-viewer" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Xem ảnh ALPR</h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <div className="image-viewer">
          <div className="image-container">
            {currentFrame.assetPath ? (
              <img
                src={currentFrame.assetPath}
                alt={currentFrame.title}
                className="image-viewer__image"
              />
            ) : (
              <div className="image-viewer__placeholder">Không có ảnh</div>
            )}
          </div>

          <div className="image-details">
            <div className="detail-row">
              <span className="detail-label">Tiêu đề:</span>
              <span className="detail-value">{currentFrame.title}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Thời gian:</span>
              <span className="detail-value">{currentFrame.capturedAt}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Cổng/Làn:</span>
              <span className="detail-value">{currentFrame.lane}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Biển số:</span>
              <span className="detail-value">{currentFrame.plate}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Hướng:</span>
              <span className="detail-value">
                {currentFrame.direction === 'Vao' ? 'Vào' : 'Ra'}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Góc nhìn:</span>
              <span className="detail-value">{currentFrame.viewpoint}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Người lái:</span>
              <span className="detail-value">{currentFrame.rider}</span>
            </div>
            <div className="detail-row detail-row--full">
              <span className="detail-label">Ghi chú:</span>
              <span className="detail-value">{currentFrame.notes}</span>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <div className="frame-counter">
            {currentFrameIndex + 1} / {displayFrames.length}
          </div>
          <div className="navigation-buttons">
            <button
              type="button"
              className="action action--slate"
              onClick={goToPreviousFrame}
              disabled={displayFrames.length <= 1}
            >
              ← Trước
            </button>
            <button
              type="button"
              className="action action--slate"
              onClick={goToNextFrame}
              disabled={displayFrames.length <= 1}
            >
              Sau →
            </button>
          </div>
          <button
            type="button"
            className="action action--blue"
            onClick={onClose}
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}

interface LanePageProps {
  station: LaneStationData
  frames: CameraFrame[]
  onOutboundPlateChange: (plate: string) => void
  onScenarioSuccess: (payload: LaneScenarioSuccessPayload) => void
}

function LanePage({ station, frames, onOutboundPlateChange, onScenarioSuccess }: LanePageProps) {
  const [stage, setStage] = useState<'idle' | 'loading' | 'recognizing' | 'matched' | 'opened'>('idle')
  const [activeDirection, setActiveDirection] = useState<'Vao' | 'Ra' | null>(null)
  const [isCameraIdle, setIsCameraIdle] = useState(false)
  const [inboundReplayToken, setInboundReplayToken] = useState(0)
  const [outboundReplayToken, setOutboundReplayToken] = useState(0)
  const [overrideDraft, setOverrideDraft] = useState(station.outboundPlateAlpr)
  const [isOverrideEditing, setIsOverrideEditing] = useState(false)
  const [overrideMessage, setOverrideMessage] = useState<string | null>(null)
  const [currentRunId, setCurrentRunId] = useState(0)
  const timersRef = useRef<number[]>([])
  const runIdRef = useRef(0)
  const committedRunIdRef = useRef(0)
  const idleTimerRef = useRef<number | null>(null)

  const scheduleCameraIdle = () => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current)
    }

    idleTimerRef.current = window.setTimeout(() => {
      setStage('idle')
      setActiveDirection(null)
      setIsCameraIdle(true)
    }, 5000)
  }

  useEffect(() => {
    if (!isOverrideEditing) {
      setOverrideDraft(station.outboundPlateAlpr)
    }
  }, [isOverrideEditing, station.outboundPlateAlpr])

  const startScenario = (direction: 'Vao' | 'Ra') => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer))
    timersRef.current = []
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current)
    }
    setActiveDirection(direction)
    setStage('idle')
    setIsCameraIdle(false)
    setOverrideMessage(null)
    runIdRef.current += 1
    setCurrentRunId(runIdRef.current)

    if (direction === 'Vao') {
      setInboundReplayToken((current) => current + 1)
    } else {
      setOutboundReplayToken((current) => current + 1)
    }

    timersRef.current.push(window.setTimeout(() => setStage('loading'), 50))
    timersRef.current.push(window.setTimeout(() => setStage('recognizing'), 200))
    timersRef.current.push(window.setTimeout(() => setStage('matched'), 350))
    timersRef.current.push(window.setTimeout(() => setStage('opened'), 500))
    scheduleCameraIdle()
  }

  useEffect(() => {
    scheduleCameraIdle()

    return () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer))
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current)
      }
    }
  }, [])

  const isInboundFlow = activeDirection === 'Vao'
  const isOutboundFlow = activeDirection === 'Ra'
  const isPlateMatched = normalizePlate(station.outboundPlateAlpr) === normalizePlate(station.outboundPlateDb)

  const openOverrideEditor = () => {
    setOverrideDraft(station.outboundPlateAlpr)
    setIsOverrideEditing(true)
    setOverrideMessage(null)
  }

  const cancelOverrideEditor = () => {
    setOverrideDraft(station.outboundPlateAlpr)
    setIsOverrideEditing(false)
    setOverrideMessage(null)
  }

  const saveOverridePlate = () => {
    const nextPlate = overrideDraft.trim().toUpperCase()
    if (!nextPlate) {
      setOverrideMessage('Vui lòng nhập biển số trước khi lưu.')
      return
    }

    onOutboundPlateChange(nextPlate)
    setIsOverrideEditing(false)
    setOverrideMessage(isPlateMatchedText(nextPlate, station.outboundPlateDb))
  }

  useEffect(() => {
    if (!activeDirection || stage !== 'opened' || currentRunId === 0) {
      return
    }

    if (activeDirection === 'Ra' && !isPlateMatched) {
      return
    }

    if (committedRunIdRef.current === currentRunId) {
      return
    }

    committedRunIdRef.current = currentRunId
    const plate = activeDirection === 'Ra' ? station.outboundPlateAlpr : station.inboundPlate

    onScenarioSuccess({
      direction: activeDirection,
      plate,
      occurredAt: Date.now(),
      gateLane: activeDirection === 'Ra' ? 'Lý Thường Kiệt - Ra' : 'Lý Thường Kiệt - Vào',
      wasOverridden:
        activeDirection === 'Ra' && normalizePlate(plate) !== normalizePlate(laneStationData.outboundPlateAlpr),
    })

    if (activeDirection === 'Ra') {
      setOverrideMessage(
        normalizePlate(plate) === normalizePlate(station.outboundPlateDb)
          ? 'Đã đồng bộ lượt xe ra vào lịch sử và báo cáo.'
          : 'Lượt xe ra chưa đồng bộ vì biển số chưa khớp DB.',
      )
    } else {
      setOverrideMessage('Đã đồng bộ lượt xe vào vào lịch sử và báo cáo.')
    }
    scheduleCameraIdle()
  }, [activeDirection, currentRunId, isPlateMatched, onScenarioSuccess, stage, station.inboundPlate, station.outboundPlateAlpr, station.outboundPlateDb])

  const inboundStatus =
    !isInboundFlow
      ? 'CHỜ HỆ THỐNG'
      : stage === 'idle'
        ? 'CHỜ HỆ THỐNG'
        : stage === 'loading'
          ? 'ĐANG TẢI ẢNH...'
          : stage === 'recognizing'
            ? 'ĐANG NHẬN DẠNG...'
            : 'NHẬN DẠNG THÀNH CÔNG'

  const outboundStatus =
    !isOutboundFlow
      ? 'CHỜ ĐỐI CHIẾU'
      : !isPlateMatched && (stage === 'matched' || stage === 'opened')
        ? 'SAI BIỂN SỐ - CHỜ GHI ĐÈ'
        : stage === 'opened'
          ? 'HỢP LỆ - BARIE ĐÃ MỞ'
          : stage === 'matched'
            ? 'HỢP LỆ - MỜI XE RA'
            : stage === 'recognizing'
              ? 'ĐANG ĐỐI CHIẾU...'
              : stage === 'loading'
                ? 'ĐANG TẢI ẢNH...'
                : 'CHỜ ĐỐI CHIẾU'

  const barrierStatus =
    !isPlateMatched && isOutboundFlow && (stage === 'matched' || stage === 'opened')
      ? 'Chưa mở barrier ra - cần ghi đè biển số'
      :
      stage === 'opened'
        ? `Barrier ${isOutboundFlow ? 'ra' : 'vào'} đang mở`
        : stage === 'matched'
          ? `Cho phép mở barrier ${isOutboundFlow ? 'ra' : 'vào'}`
          : activeDirection
            ? `Barrier ${isOutboundFlow ? 'ra' : 'vào'} đang đóng`
            : 'Chọn xe vào hoặc xe ra'

  return (
    <>
      <TopBar
        title={station.title}
        rightContent={<div className="header__meta">{`Bảo vệ: ${station.guard} | ${station.timestamp}`}</div>}
      />

      <section className="workspace__body workspace__body--lane">
        <div className="lane-layout">
          <section className="lane-side">
            <div className="lane-side__title lane-side__title--blue">LÀN RA/VÀO</div>
            <div className="lane-side__content">
              <div className={stage === 'matched' || stage === 'opened' ? 'lane-status lane-status--success' : 'lane-status lane-status--green'}>
                {inboundStatus}
              </div>

              <div className="plate-block">
                <span className="plate-block__label">BIỂN SỐ NHẬN DIỆN (ALPR)</span>
                <div className="plate-block__value">{station.inboundPlate}</div>
              </div>

              <div className="info-card">
                <InfoRow label="Loại xe:" value={station.vehicleType} />
                <InfoRow label="Mã thẻ:" value={stage === 'idle' ? station.inboundCardStatus : station.cardId} />
                <InfoRow label="Đối tượng:" value={stage === 'matched' || stage === 'opened' ? 'Sinh viên' : station.inboundSubject} />
              </div>

              <div className="process-box">
                <span className="process-box__label">Tiến trình xử lý</span>
                <strong>{barrierStatus}</strong>
                <div className="process-box__actions">
                  <button
                    type="button"
                    className="process-box__button process-box__button--inbound"
                    onClick={() => startScenario('Vao')}
                  >
                    Phát lại xe vào
                  </button>
                  <button
                    type="button"
                    className="process-box__button process-box__button--outbound"
                    onClick={() => startScenario('Ra')}
                  >
                    Phát lại xe ra
                  </button>
                </div>
              </div>
            </div>

            <button type="button" className="manual-barrier">
              MỞ BARIE VÀO THỦ CÔNG
            </button>
          </section>

          <section className="camera-grid">
            {frames.map((frame) => {
              const isFrameActive = frame.direction === activeDirection
              const isFrameVisible = !isCameraIdle && frame.direction === activeDirection
              const replayToken = frame.direction === 'Vao' ? inboundReplayToken : outboundReplayToken

              return (
                <article key={frame.id} className="camera-card">
                  <div className="camera-card__title">{frame.title.toUpperCase()}</div>
                  <div className={isFrameVisible ? 'camera-card__frame' : 'camera-card__frame camera-card__frame--idle'}>
                    {isFrameVisible ? (
                      <img className="camera-card__image" src={`${frame.assetPath}?v=${replayToken}`} alt={frame.title} />
                    ) : (
                      <div className="camera-card__idle-screen" />
                    )}
                    {isFrameVisible && isFrameActive && (stage === 'loading' || stage === 'recognizing' || stage === 'matched' || stage === 'opened') && (
                      <div className="camera-card__overlay">
                        {stage === 'loading' && (
                          <div className="camera-card__state">
                            <span className="spinner" />
                            <strong>Đang tải ảnh</strong>
                            <small>{frame.capturedAt}</small>
                          </div>
                        )}
                        {stage === 'recognizing' && (
                          <>
                            <div className="scan-line" />
                            <div className="camera-card__state">
                              <strong>Đang nhận dạng</strong>
                              <small>{frame.direction === 'Ra' ? station.outboundPlateAlpr : frame.plate}</small>
                            </div>
                          </>
                        )}
                        {(stage === 'matched' || stage === 'opened') && (
                          <div className="camera-card__state camera-card__state--success">
                            <strong>Nhận dạng thành công</strong>
                            <small>{frame.notes}</small>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </section>

          <section className="lane-side">
            <div className="lane-side__title lane-side__title--red">LÀN RA (OUTBOUND)</div>
            <div className="lane-side__content">
              <div
                className={
                  !isPlateMatched && isOutboundFlow && (stage === 'matched' || stage === 'opened')
                    ? 'lane-status lane-status--warning'
                    : stage === 'opened'
                      ? 'lane-status lane-status--success'
                      : 'lane-status lane-status--olive'
                }
              >
                {outboundStatus}
              </div>

              <div className="plate-block">
                <span className="plate-block__label">BIỂN SỐ LÚC VÀO (DB)</span>
                <div className="plate-block__value">{station.outboundPlateDb}</div>
              </div>

              <div className="plate-block">
                <span className="plate-block__label">BIỂN SỐ LÚC RA (ALPR)</span>
                <div className="plate-block__value">{station.outboundPlateAlpr}</div>
              </div>

              {isOverrideEditing ? (
                <div className="override-editor">
                  <input
                    className="override-editor__input"
                    value={overrideDraft}
                    onChange={(event) => setOverrideDraft(event.target.value.toUpperCase())}
                    placeholder="Nhập biển số mới"
                  />
                  <div className="override-editor__actions">
                    <button type="button" className="override-button" onClick={saveOverridePlate}>
                      LƯU BIỂN SỐ
                    </button>
                    <button type="button" className="override-button override-button--secondary" onClick={cancelOverrideEditor}>
                      HỦY
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="override-button" onClick={openOverrideEditor}>
                  GHI ĐÈ BIỂN SỐ
                </button>
              )}

              {overrideMessage && <div className="override-editor__message">{overrideMessage}</div>}

              <div className="fee-block">
                <span className="plate-block__label">PHÍ GỬI XE</span>
                <div className="fee-block__value">{station.fee}</div>
              </div>

              <div className="info-card">
                <InfoRow label="Chủ xe:" value={station.owner} />
                <InfoRow label="Mã thẻ:" value={station.cardId} />
                <InfoRow label="Giờ vào:" value={station.checkInTime} />
                <InfoRow label="Trạng thái:" value={station.authStatus} valueClassName="info-row__value--success" />
              </div>

              <div className="barrier-box">
                <span className="barrier-box__label">Trạng thái barrier</span>
                <strong className={stage === 'opened' ? 'barrier-box__value barrier-box__value--open' : 'barrier-box__value'}>
                  {barrierStatus}
                </strong>
              </div>
            </div>

            <button type="button" className="manual-barrier">
              MỞ BARIE RA THỦ CÔNG
            </button>
          </section>
        </div>
      </section>
    </>
  )
}

interface ReportPageProps {
  summaryCards: FinanceSummaryCard[]
  paymentRows: PaymentReportRow[]
  renewalRows: RenewalReportRow[]
  onExportPaymentExcel: (rows: PaymentReportRow[]) => void
  onExportPaymentPDF: (rows: PaymentReportRow[]) => void
  onExportRenewalExcel: (rows: RenewalReportRow[]) => void
  onExportRenewalPDF: (rows: RenewalReportRow[]) => void
}

function ReportPage({
  summaryCards,
  paymentRows,
  renewalRows,
  onExportPaymentExcel,
  onExportPaymentPDF,
  onExportRenewalExcel,
  onExportRenewalPDF,
}: ReportPageProps) {
  return (
    <>
      <TopBar
        title="Báo cáo Tài chính & Gia hạn"
        rightContent={<div className="header__meta">Quản trị viên | 12/04/2026</div>}
      />
      <section className="workspace__body">
        <section className="report-toolbar">
          <div className="report-toolbar__field">
            <span className="report-toolbar__label">CHỌN THỜI GIAN BÁO CÁO</span>
            <div className="control control--static report-toolbar__value">Tháng 04 - 2026</div>
          </div>
          <div className="report-toolbar__actions">
            <button
              type="button"
              className="action action--green"
              onClick={() => {
                onExportPaymentExcel(paymentRows)
                onExportRenewalExcel(renewalRows)
              }}
            >
              XUẤT FILE
            </button>
            <button
              type="button"
              className="action action--slate"
              onClick={() => {
                onExportPaymentPDF(paymentRows)
                onExportRenewalPDF(renewalRows)
              }}
            >
              IN BÁO CÁO
            </button>
          </div>
        </section>

        <div className="finance-stat-grid">
          {summaryCards.map((stat) => (
            <article key={stat.id} className="finance-stat-card">
              <span>{stat.label}</span>
              <strong className={`finance-stat-card__value finance-stat-card__value--${stat.tone}`}>{stat.value}</strong>
            </article>
          ))}
        </div>

        <div className="finance-report-stack">
          <section className="report-panel finance-report-panel">
            <div className="report-panel__title">1. Lịch sử thanh toán tại trạm (Khách vãng lai)</div>
            <div className="finance-table">
              <div className="finance-table__head">
                <span>Thời gian</span>
                <span>Mã thẻ tạm</span>
                <span>Biển số xe</span>
                <span>Số tiền</span>
                <span>Hình thức</span>
                <span>Nhân viên trực</span>
              </div>
              {paymentRows.map((row) => (
                <div key={row.id} className="finance-table__row">
                  <span>{row.time}</span>
                  <span>{row.tempCardId}</span>
                  <span>{row.plate}</span>
                  <strong>{row.amount}</strong>
                  <span>{row.method}</span>
                  <span>{row.operator}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="report-panel finance-report-panel">
            <div className="report-panel__title">2. Lịch sử gia hạn chu kỳ (Sinh viên / Cán bộ)</div>
            <div className="finance-table finance-table--renewal">
              <div className="finance-table__head">
                <span>Ngày thực hiện</span>
                <span>MSSV / MSNV</span>
                <span>Họ và tên</span>
                <span>Hạn dùng mới</span>
                <span>Số tiền</span>
                <span>Kênh xử lý</span>
              </div>
              {renewalRows.map((row) => (
                <div key={row.id} className="finance-table__row">
                  <span>{row.date}</span>
                  <span>{row.personId}</span>
                  <span>{row.name}</span>
                  <span>{row.newExpiry}</span>
                  <strong>{row.amount}</strong>
                  <span>{row.channel}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>
    </>
  )
}

interface SensorPageProps {
  summaries: SensorSummary[]
  rows: SensorRecord[]
}

function SensorPage({ summaries, rows }: SensorPageProps) {
  return (
    <>
      <TopBar
        title="Quản lý Hạ tầng IoT & Năng lượng"
        rightContent={<div className="header__meta">Đội ngũ Kỹ thuật | 12/04/2026</div>}
      />

      <section className="workspace__body">
        <div className="summary-grid">
          {summaries.map((item) => (
            <article key={item.id} className="summary-card">
              <span className="summary-card__label">{item.label}</span>
              <strong className={`summary-card__value summary-card__value--${item.tone}`}>{item.value}</strong>
            </article>
          ))}
        </div>

        <div className="table-card table-card--sensor">
          <div className="table-card__title">Danh sách chi tiết thiết bị IoT</div>

          <div className="sensor-table">
            <div className="sensor-table__head">
              <span>Mã Thiết Bị (ID)</span>
              <span>Vị trí lắp đặt</span>
              <span>Kết nối mạng</span>
              <span>Dung lượng Pin</span>
              <span>Lần cập nhật cuối</span>
              <span>Hành động</span>
            </div>

            {rows.map((row) => (
              <div key={row.id} className="sensor-table__row">
                <strong className={row.danger ? 'sensor-table__danger' : undefined}>{row.id}</strong>
                <span className={row.danger ? 'sensor-table__muted' : undefined}>{row.location}</span>
                <span>
                  <span className={row.network === 'ONLINE' ? 'network-badge network-badge--online' : 'network-badge network-badge--offline'}>
                    {row.network}
                  </span>
                </span>
                <span className="battery-cell">
                  <BatteryIcon level={row.battery} />
                  <span
                    className={
                      row.battery !== null && row.battery <= 15
                        ? 'battery-text battery-text--low'
                        : row.battery === null
                          ? 'sensor-table__muted'
                          : undefined
                    }
                  >
                    {row.batteryLabel}
                  </span>
                </span>
                <span className={row.danger ? 'sensor-table__danger' : undefined}>{row.updatedAt}</span>
                <span>
                  <button type="button" className={row.danger ? 'reset-button reset-button--dark' : 'reset-button'}>
                    Khởi động lại
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

interface TopBarProps {
  title: string
  rightContent: ReactNode
}

function TopBar({ title, rightContent }: TopBarProps) {
  return (
    <header className="topbar">
      <h1>{title}</h1>
      {rightContent}
    </header>
  )
}

interface FilterFieldProps {
  label: string
  children: ReactNode
}

function FilterField({ label, children }: FilterFieldProps) {
  return (
    <label className="filter-field">
      <span className="filter-field__label">{label}</span>
      {children}
    </label>
  )
}

interface InfoRowProps {
  label: string
  value: string
  valueClassName?: string
}

function InfoRow({ label, value, valueClassName }: InfoRowProps) {
  return (
    <div className="info-row">
      <span className="info-row__label">{label}</span>
      <span className={valueClassName ? `info-row__value ${valueClassName}` : 'info-row__value'}>{value}</span>
    </div>
  )
}

function normalizePlate(value: string) {
  return value.replace(/[^a-z0-9]/gi, '').toUpperCase()
}

function isPlateMatchedText(nextPlate: string, expectedPlate: string) {
  return normalizePlate(nextPlate) === normalizePlate(expectedPlate)
    ? 'Đã ghi đè biển số và đối chiếu thành công.'
    : 'Đã ghi đè biển số, nhưng vẫn chưa trùng biển số trong DB.'
}

function formatTime(timestamp: number) {
  const formatter = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })

  return formatter.format(timestamp)
}

function formatDateTime(timestamp: number) {
  const formatter = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })

  return formatter.format(timestamp).replace(',', ' -')
}

function formatPaymentTime(timestamp: number) {
  const formatter = new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })

  return formatter.format(timestamp).replace(',', '')
}

function parseCurrencyValue(value: string) {
  const digits = value.replace(/[^\d]/g, '')
  return digits ? Number(digits) : 0
}

function parseCurrencyCard(value: string) {
  return parseCurrencyValue(value)
}

function formatCardCurrency(value: number) {
  return `${value.toLocaleString('vi-VN')} VND`
}

function formatCurrencyDisplay(value: number) {
  return `${value.toLocaleString('vi-VN')}d`
}

interface BatteryIconProps {
  level: number | null
}

function BatteryIcon({ level }: BatteryIconProps) {
  if (level === null) {
    return <span className="battery-icon battery-icon--unknown" aria-hidden="true" />
  }

  return (
    <span className={level <= 15 ? 'battery-icon battery-icon--low' : 'battery-icon battery-icon--ok'} aria-hidden="true">
      <span className="battery-icon__fill" style={{ width: `${Math.max(level, 10)}%` }} />
    </span>
  )
}

export default App
