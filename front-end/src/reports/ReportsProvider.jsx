import { useContext, useEffect, useRef, useState } from 'react'
import { AuthContext } from '../auth/AuthContext'
import ReportsContext from './ReportsContext'
import validateReport from '../reporting/validateReport'
import getTokenUserId from '../auth/getTokenUserId'

function ReportsProvider({ children }) {
  const { token, expireSession, setReportDraft, setDraftOwnerId } =
    useContext(AuthContext)
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)

  const mountedRef = useRef(false)
  const submittingRef = useRef(false)
  const reportVersionRef = useRef(0)

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadReports() {
      const versionAtStart = reportVersionRef.current
      try {
        const response = await fetch('/api/reports', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error('Could not load sample reports.')
        }

        const data = await response.json()

        if (!Array.isArray(data)) {
          throw new Error('The sample report data is invalid.')
        }

        if (!controller.signal.aborted) {
          if (reportVersionRef.current === versionAtStart) {
            setReports(data)
          }
          setError('')
          setLoading(false)
        }
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError.message)
          setLoading(false)
        }
      }
    }

    loadReports()

    return () => controller.abort()
  }, [loadAttempt])

  function retryLoad() {
    setLoading(true)
    setError('')
    setLoadAttempt((previous) => previous + 1)
  }

  async function submitReport(values) {
    if (loading || error) {
      throw new Error('Reports are unavailable. Load the sample reports first.')
    }

    if (submittingRef.current) {
      throw new Error('A report submission is already in progress.')
    }

    const validationErrors = validateReport(values)
    if (Object.keys(validationErrors).length > 0) {
      const validationError = new Error('Check the highlighted fields.')
      validationError.fieldErrors = validationErrors
      throw validationError
    }

    if (
      values.location.locationType !== 'entrance' &&
      values.location.locationType !== 'floor'
    ) {
      throw new Error('Choose a valid entrance or floor.')
    }

    const buildingId = values.location.buildingId
    const locationId = values.location.locationId
    const locationType = values.location.locationType
    const category = values.category
    const description = values.description.trim()
    const observedAt = values.observedAt.toISOString()
    const photoFile = values.photo?.file ?? null

    submittingRef.current = true

    try {
      const fields = {
        buildingId,
        [locationType === 'entrance' ? 'entranceId' : 'floorId']: locationId,
        category,
        description,
        observedAt,
      }

      const options = {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }

      if (photoFile) {
        const body = new FormData()
        for (const [name, value] of Object.entries(fields)) {
          body.append(name, value)
        }
        body.append('photo', photoFile)
        options.body = body
      } else {
        options.headers['Content-Type'] = 'application/json'
        options.body = JSON.stringify(fields)
      }

      const response = await fetch('/api/reports', options)

      if (response.status === 401) {
        const userId = getTokenUserId(token)

        if (userId) {
          setDraftOwnerId(userId)
          setReportDraft(values)
        }

        expireSession()
        throw new Error('Your session has expired. Please log in again.')
      }
      if (response.status !== 201) {
        const data = await response.json().catch(() => null)
        const submitError = new Error(
          'Could not submit the report. Please try again.',
        )
        if (data?.errors) {
          submitError.fieldErrors = data.errors
        }
        throw submitError
      }

      const report = await response.json()

      if (!mountedRef.current) {
        throw new Error('The reporting session has ended.')
      }

      reportVersionRef.current += 1

      setReports((previous) => [
        report,
        ...previous.filter((item) => item.id !== report.id),
      ])

      setReportDraft(null)
      return report
    } finally {
      submittingRef.current = false
    }
  }

  return (
    <ReportsContext.Provider
      value={{
        reports,
        loading,
        error,
        retryLoad,
        refreshReports: retryLoad,
        submitReport,
      }}
    >
      {children}
    </ReportsContext.Provider>
  )
}

export default ReportsProvider
