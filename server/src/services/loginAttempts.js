// Account-level attempt counter shared by password and authenticator checks.
// An attempt is reserved before the secret is checked, so parallel requests
// cannot exceed the limit.
import { randomUUID } from 'node:crypto'
import { UserModel } from '../models/userRoleModel.js'
import { LOGIN_FAILURE_LIMIT, LOGIN_LOCK_MS } from '../utils/authPolicy.js'

// Returns the updated counter, or null when the account is already locked.
export async function reserveAttempt(user, now = Date.now()) {
  const instant = new Date(now)
  const attemptId = randomUUID()
  const cutoff = new Date(now - LOGIN_LOCK_MS)
  const updated = await UserModel.findOneAndUpdate(
    {
      _id: user._id,
      $or: [
        { lockedUntil: null },
        { lockedUntil: { $exists: false } },
        { lockedUntil: { $lte: instant } },
      ],
    },
    [
      {
        $set: {
          loginAttemptReservations: {
            $cond: [
              {
                $and: [
                  { $ne: [{ $ifNull: ['$lockedUntil', null] }, null] },
                  { $lte: ['$lockedUntil', instant] },
                ],
              },
              [],
              {
                $filter: {
                  input: {
                    $ifNull: [
                      '$loginAttemptReservations',
                      {
                        $map: {
                          input: {
                            $range: [
                              0,
                              {
                                $min: [
                                  LOGIN_FAILURE_LIMIT - 1,
                                  {
                                    $max: [
                                      0,
                                      { $ifNull: ['$failedLoginAttempts', 0] },
                                    ],
                                  },
                                ],
                              },
                            ],
                          },
                          as: 'index',
                          in: {
                            id: {
                              $concat: ['legacy-', { $toString: '$$index' }],
                            },
                            at: instant,
                          },
                        },
                      },
                    ],
                  },
                  as: 'attempt',
                  cond: { $gt: ['$$attempt.at', cutoff] },
                },
              },
            ],
          },
        },
      },
      {
        $set: {
          loginAttemptReservations: {
            $concatArrays: [
              '$loginAttemptReservations',
              [{ id: attemptId, at: instant }],
            ],
          },
        },
      },
      {
        $set: {
          failedLoginAttempts: { $size: '$loginAttemptReservations' },
          lockedUntil: {
            $cond: [
              {
                $gte: [
                  { $size: '$loginAttemptReservations' },
                  LOGIN_FAILURE_LIMIT,
                ],
              },
              new Date(now + LOGIN_LOCK_MS),
              null,
            ],
          },
        },
      },
    ],
    { new: true, updatePipeline: true },
  )
  return updated
    ? {
        failedLoginAttempts: updated.failedLoginAttempts,
        lockedUntil: updated.lockedUntil,
        id: attemptId,
      }
    : null
}

// Undo one reservation whose check passed but did not complete authentication.
export async function releaseAttempt(user, attempt) {
  await UserModel.updateOne(
    { _id: user._id, 'loginAttemptReservations.id': attempt.id },
    [
      {
        $set: {
          loginAttemptReservations: {
            $filter: {
              input: '$loginAttemptReservations',
              as: 'entry',
              cond: { $ne: ['$$entry.id', attempt.id] },
            },
          },
        },
      },
      {
        $set: {
          failedLoginAttempts: { $size: '$loginAttemptReservations' },
          lockedUntil: {
            $cond: [
              {
                $gte: [
                  { $size: '$loginAttemptReservations' },
                  LOGIN_FAILURE_LIMIT,
                ],
              },
              '$lockedUntil',
              null,
            ],
          },
        },
      },
    ],
    { updatePipeline: true },
  )
}

// Only for a completed authentication or an authorised operator reset.
export async function clearAttempts(user) {
  await UserModel.updateOne(
    { _id: user._id },
    { failedLoginAttempts: 0, lockedUntil: null, loginAttemptReservations: [] },
  )
}

export const LOCKED_MESSAGE = 'Account temporarily locked. Try again later.'

export function sendFailure(res, state, status, error) {
  if (!state || state.failedLoginAttempts >= LOGIN_FAILURE_LIMIT) {
    res.status(423).json({ error: LOCKED_MESSAGE })
    return
  }
  res.status(status).json({ error })
}
