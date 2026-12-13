import { useLocation, useNavigate, useParams } from 'react-router-dom'
import BuildingDetails from '../buildings/BuildingDetails'
import useReports from '../reports/useReports'

// Shows Hoang's Building details screen at /buildings/<building id>
function BuildingDetailsPage() {
  const navigate = useNavigate()
  const location = useLocation()

  // Read the building id from the page address,
  // for example "kimmel-center" from /buildings/kimmel-center
  const { buildingId } = useParams()

  // Abdullah's shared list of reports (#65)
  const { reports } = useReports()

  // The link to one entrance of this building
  function getEntranceLink(entranceBuildingId, entranceId) {
    return '/buildings/' + entranceBuildingId + '/entrances/' + entranceId
  }

  // The link to one report
  function getReportLink(reportId) {
    return '/reports/' + reportId
  }

  // Go back to the page before. If this page was opened straight from a
  // link, there is no CurbCut page before it, so go to the building list.
  // The list replaces this page and remembers it was opened from a link,
  // so Back on the list goes to Home instead of coming back here
  function goBack() {
    if (location.key === 'default') {
      navigate('/buildings', { replace: true, state: { openedFromLink: true } })
    } else {
      navigate(-1)
    }
  }

  return (
    <BuildingDetails
      key={buildingId}
      buildingId={buildingId}
      reports={reports}
      getEntranceHref={getEntranceLink}
      getReportHref={getReportLink}
      browseReportsHref={`/browse?buildingId=${encodeURIComponent(buildingId)}`}
      reportBarrierHref={'/report?buildingId=' + buildingId}
      onBack={goBack}
    />
  )
}

export default BuildingDetailsPage
