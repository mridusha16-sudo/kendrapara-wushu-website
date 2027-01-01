import { useMemo } from 'react'
import PlatformAdminDashboard from './dashboards/PlatformAdminDashboard.jsx'
import AssociationAdminDashboard from './dashboards/AssociationAdminDashboard.jsx'
import MediaVolunteerDashboard from './dashboards/MediaVolunteerDashboard.jsx'
import CoachDashboard from './dashboards/CoachDashboard.jsx'
import OfficeHelperDashboard from './dashboards/OfficeHelperDashboard.jsx'

export default function AdminDashboard({ account, permissions }) {
  const role = useMemo(() => {
    if (account?.isPlatformAdmin) return 'platform-admin'
    return account?.role || 'association-admin'
  }, [account])

  if (role === 'platform-admin') {
    return <PlatformAdminDashboard permissions={permissions} />
  }
  if (role === 'association-admin') {
    return <AssociationAdminDashboard permissions={permissions} />
  }
  if (role === 'Media Volunteer') {
    return <MediaVolunteerDashboard permissions={permissions} />
  }
  if (role === 'Coach') {
    return <CoachDashboard permissions={permissions} />
  }
  if (role === 'Office Helper') {
    return <OfficeHelperDashboard permissions={permissions} />
  }
  return <AssociationAdminDashboard permissions={permissions} />
}
