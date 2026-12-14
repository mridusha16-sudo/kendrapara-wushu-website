export function hasPermission(userPermissions, permission) {
  return Array.isArray(userPermissions) && userPermissions.includes(permission)
}

export function requirePermission(permission) {
  return (req, res, next) => {
    const perms = req.auth?.permissions || []
    if (!hasPermission(perms, permission)) {
      res
        .status(403)
        .json({ error: 'You do not have permission to perform this action.' })
      return
    }
    next()
  }
}
