import { searchTrips } from "../services/bookings.service.js";

export async function getTrips(req, res, next) {
  try {
    const trips = await searchTrips(req.query);
    return res.status(200).json({ trips });
  } catch (err) {
    return next(err);
  }
}
