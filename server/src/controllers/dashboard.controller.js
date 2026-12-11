import { getDashboardSummary } from "../services/dashboard.service.js";

export async function summary(req, res, next) {
  try {
    const data = await getDashboardSummary({ days: req.query.days });
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
}
