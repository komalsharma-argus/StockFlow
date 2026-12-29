import * as dashboard from './dashboard.service.js'

export async function adminSummary(req, res, next) {
  try {
    res.json(await dashboard.getAdminSummary())
  } catch (err) {
    next(err)
  }
}

export async function adminSignIns(req, res, next) {
  try {
    const days = Number(req.query.days ?? 14)
    res.json(await dashboard.getSignIns(days))
  } catch (err) {
    next(err)
  }
}
