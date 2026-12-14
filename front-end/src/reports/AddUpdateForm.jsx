import { useContext, useEffect, useRef, useState } from 'react'
import { AuthContext } from '../auth/AuthContext'
import PhotoSelector from '../reporting/PhotoSelector'
import validateUpdate from './validateUpdate'
import '../reporting/ReportForm.css'
import getTokenUserId from '../auth/getTokenUserId'

function AddUpdateForm({
  report,
  locationName,
  initialChoice,
  onCancel,
  onSuccess,
}) {
  const { token, expireSession, updateDraft, setUpdateDraft, setDraftOwnerId } =
    useContext(AuthContext)

  const draft = updateDraft?.reportId === report.id ? updateDraft : null

  const [choice, setChoice] = useState(draft?.choice ?? initialChoice)
  const [note, setNote] = useState(draft?.note ?? '')
  const [photo, setPhoto] = useState(draft?.photo ?? null)
  const [errors, setErrors] = useState({})
  const [submissionError, setSubmissionError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submissionLock = useRef(false)
  const mountedRef = useRef(false)
  const headingRef = useRef(null)
  const errorRef = useRef(null)

  useEffect(() => {
    mountedRef.current = true
    headingRef.current.focus()

    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (Object.keys(errors).length > 0 || submissionError) {
      errorRef.current.focus()
    }
  }, [errors, submissionError])

  async function handleSubmit(event) {
    event.preventDefault()

    if (submissionLock.current) {
      return
    }

    const values = { choice, note, photo }
    const nextErrors = validateUpdate(values)
    setErrors(nextErrors)
    setSubmissionError('')

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    submissionLock.current = true
    setIsSubmitting(true)

    try {
      const body = new FormData()
      body.append('choice', choice)
      body.append('note', note.trim())
      if (photo?.file) {
        body.append('photo', photo.file)
      }

      const response = await fetch(
        `/api/reports/${encodeURIComponent(report.id)}/updates`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body,
        },
      )

      if (response.status === 401) {
        const userId = getTokenUserId(token)

        if (userId) {
          setDraftOwnerId(userId)
          setUpdateDraft({
            reportId: report.id,
            ...values,
          })
        }

        expireSession()
        return
      }

      const data = await response.json()

      if (!response.ok) {
        if (data.errors) {
          if (mountedRef.current) {
            setErrors(data.errors)
          }
          return
        }
        throw new Error(data.error || 'Could not post your update. Try again.')
      }

      if (mountedRef.current) {
        onSuccess(data)
      }
    } catch (error) {
      if (mountedRef.current) {
        setSubmissionError(error.message)
      }
    } finally {
      submissionLock.current = false

      if (mountedRef.current) {
        setIsSubmitting(false)
      }
    }
  }

  return (
    <section className="reporting" aria-labelledby="update-heading">
      <h2 id="update-heading" ref={headingRef} tabIndex={-1}>
        Add an update
      </h2>
      <p>
        {report.title || report.category} — {locationName}
      </p>
      <form
        noValidate
        onSubmit={handleSubmit}
        onChange={() => setSubmissionError('')}
      >
        {(Object.keys(errors).length > 0 || submissionError) && (
          <div
            className="reporting__error-summary"
            role="alert"
            ref={errorRef}
            tabIndex={-1}
          >
            {submissionError || 'Check the fields below.'}
          </div>
        )}
        <fieldset className="reporting__fieldset" disabled={isSubmitting}>
          <fieldset className="reporting__fieldset">
            <legend className="reporting__label">What did you observe?</legend>
            <div className="reporting__categories reporting__field">
              {['Still there', "It's cleared", 'It has changed'].map(
                (option) => (
                  <label className="reporting__button" key={option}>
                    <input
                      type="radio"
                      name="update-choice"
                      value={option}
                      checked={choice === option}
                      onChange={(event) => setChoice(event.target.value)}
                      aria-invalid={Boolean(errors.choice)}
                      aria-describedby={
                        errors.choice ? 'update-choice-error' : undefined
                      }
                      required
                    />{' '}
                    {option}
                  </label>
                ),
              )}
            </div>
            {errors.choice && (
              <p id="update-choice-error" className="reporting__error">
                {errors.choice}
              </p>
            )}
          </fieldset>
          <div className="reporting__field">
            <label className="reporting__label" htmlFor="update-note">
              Written observation (required)
            </label>
            <textarea
              id="update-note"
              className="reporting__input reporting__description"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              aria-invalid={Boolean(errors.note)}
              aria-describedby={errors.note ? 'update-note-error' : undefined}
              required
            />
            {errors.note && (
              <p id="update-note-error" className="reporting__error">
                {errors.note}
              </p>
            )}
          </div>
          <PhotoSelector
            photo={photo}
            onChange={(value) => {
              setPhoto(value)
              setSubmissionError('')
            }}
            required={choice === "It's cleared"}
            validationError={errors.photo}
          />
          <div className="reporting__actions">
            <button
              className="reporting__button reporting__button--primary"
              type="submit"
            >
              Post update
            </button>
            <button
              className="reporting__button"
              type="button"
              onClick={onCancel}
            >
              Cancel
            </button>
          </div>
        </fieldset>
        {isSubmitting && <p role="status">Posting your update…</p>}
      </form>
    </section>
  )
}

export default AddUpdateForm
