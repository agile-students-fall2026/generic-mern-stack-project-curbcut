import { useLocation, useNavigate } from 'react-router-dom'
import SupportedBuildings from '../buildings/SupportedBuildings'

// Shows Hoang's Supported buildings screen at /buildings
function SupportedBuildingsPage() {
  const navigate = useNavigate()
  const location = useLocation()

  // The link to one building's page
  function getBuildingLink(buildingId) {
    return '/buildings/' + buildingId
  }

  // Go back to the page before. If this page was opened straight from a
  // link, or a building's Back sent the visitor here, there is no CurbCut
  // page before it, so go to Home instead. Home replaces this page, so
  // going back never loops between pages
  function goBack() {
    const openedFromLink =
      location.key === 'default' ||
      (location.state && location.state.openedFromLink)

    if (openedFromLink) {
      navigate('/', { replace: true })
    } else {
      navigate(-1)
    }
  }

  return (
    <SupportedBuildings getBuildingHref={getBuildingLink} onBack={goBack} />
  )
}

export default SupportedBuildingsPage
