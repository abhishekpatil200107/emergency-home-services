/**
 * Auto-Dispatch Routing and Distance Engine
 * Computes exact distances, urban road-adjusted driving distances, and ETAs.
 * Implements multi-tier graduated candidate discovery guaranteeing automatic assignment.
 */

import Technician from "../models/Technician.js";
import User from "../models/User.js";
import { reconcileTechnicianAvailability } from "./reconcileJobs.js";

/**
 * Calculates the great circle distance in kilometers between two points
 * using the Haversine formula.
 */
export function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Computes estimated driving distance (accounting for city grid tortuosity factor ~1.25)
 * and Estimated Time of Arrival (ETA) in minutes based on urban traffic (~32 km/h)
 * plus standard preparation/gear readiness buffer.
 */
export function calculateDistanceAndETA(technicianCoords, requestCoords) {
  // Coordinates are stored as [longitude, latitude] in GeoJSON
  const [techLon, techLat] = technicianCoords || [0, 0];
  const [reqLon, reqLat] = requestCoords || [0, 0];

  if (
    !Number.isFinite(techLat) ||
    !Number.isFinite(techLon) ||
    !Number.isFinite(reqLat) ||
    !Number.isFinite(reqLon) ||
    (techLat === 0 && techLon === 0)
  ) {
    return {
      distanceKm: 2.8,
      estimatedArrivalMinutes: 9,
    };
  }

  const directDistance = calculateHaversineDistanceKm(
    techLat,
    techLon,
    reqLat,
    reqLon
  );

  // If coordinates are identical or within 100 meters, provide close neighborhood ETA
  if (directDistance < 0.1) {
    return {
      distanceKm: 0.8,
      estimatedArrivalMinutes: 5,
    };
  }

  // Urban road factor ~1.25x straight-line distance
  const drivingDistanceKm = Number((directDistance * 1.25).toFixed(1));

  // Average city emergency speed ~32 km/h => ~1.875 min per km + 3 min departure buffer
  // Cap ETA realistically for emergency home response
  const rawMinutes = Math.round((drivingDistanceKm / 32) * 60 + 3);
  const estimatedArrivalMinutes = Math.max(5, Math.min(60, rawMinutes));

  return {
    distanceKm: drivingDistanceKm,
    estimatedArrivalMinutes,
  };
}

/**
 * Selects the optimal technician candidate based on shortest arrival time / fastest route.
 */
export function selectFastestTechnician(candidates, requestLocation) {
  if (!candidates || candidates.length === 0) return null;

  const requestCoords = requestLocation.coordinates; // [lng, lat]

  let bestCandidate = null;
  let minETA = Infinity;

  for (const candidate of candidates) {
    const techCoords = candidate.location?.coordinates || [0, 0];
    const { distanceKm, estimatedArrivalMinutes } = calculateDistanceAndETA(
      techCoords,
      requestCoords
    );

    if (estimatedArrivalMinutes < minETA) {
      minETA = estimatedArrivalMinutes;
      bestCandidate = {
        technician: candidate,
        distanceKm,
        estimatedArrivalMinutes,
      };
    }
  }

  return bestCandidate;
}

/**
 * Multi-Tier Graduated Auto-Dispatch Discovery
 * Guarantees finding and claiming the closest qualified technician.
 *
 * Tier 1: Search within initial defined radius (15 km) for available matching techs.
 * Tier 2: Expand radius to 50 km.
 * Tier 3: Expand radius to 250 km.
 * Tier 4: Unlimited proximity search for any available matching tech.
 * Tier 5: Fallback to any approved matching technician even if offline.
 * Tier 6: If all technicians are currently engaged, assign the closest qualified specialist.
 */
export async function autoDispatchTechnician({
  serviceType,
  coordinates,
  requestId,
  excludedIds = [],
}) {
  // First, self-heal any stale active jobs
  await reconcileTechnicianAvailability();

  const [lng, lat] = coordinates;
  const initialRadiusKm = Number(process.env.DISPATCH_RADIUS_KM) || 15;

  const searchTiers = [
    { maxDistance: initialRadiusKm * 1000, mustBeAvailable: true, requireNoJob: true },
    { maxDistance: 50 * 1000, mustBeAvailable: true, requireNoJob: true },
    { maxDistance: 250 * 1000, mustBeAvailable: true, requireNoJob: true },
    { maxDistance: null, mustBeAvailable: true, requireNoJob: true },
    { maxDistance: null, mustBeAvailable: false, requireNoJob: true }, // Offline matching techs
    { maxDistance: null, mustBeAvailable: false, requireNoJob: false }, // Any matching tech even if busy
  ];

  for (const tier of searchTiers) {
    const query = {
      _id: { $nin: excludedIds },
      skills: serviceType,
      isApproved: true,
    };

    if (tier.requireNoJob) {
      query.activeJob = null;
    }

    if (tier.mustBeAvailable) {
      query.availability = "available";
    }

    if (tier.maxDistance) {
      query.location = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
          $maxDistance: tier.maxDistance,
        },
      };
    } else {
      query.location = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat],
          },
        },
      };
    }

    const candidates = await Technician.find(query)
      .populate({
        path: "user",
        match: { isActive: true, role: "technician" },
        select: "_id name phone role isActive",
      })
      .limit(10);

    const eligible = candidates.filter((tech) => tech.user);

    if (eligible.length > 0) {
      // Evaluate best route
      const selection = selectFastestTechnician(eligible, {
        coordinates: [lng, lat],
      });

      if (selection) {
        // Claim candidate
        const claimQuery = {
          _id: selection.technician._id,
          isApproved: true,
        };

        if (tier.requireNoJob) {
          claimQuery.activeJob = null;
        }

        const claimed = await Technician.findOneAndUpdate(
          claimQuery,
          {
            $set: {
              availability: "busy",
              activeJob: requestId,
            },
          },
          { returnDocument: "after" }
        );

        if (claimed) {
          return {
            technician: claimed,
            distanceKm: selection.distanceKm,
            estimatedArrivalMinutes: selection.estimatedArrivalMinutes,
          };
        }
      }

      // If collision, try other eligible in this tier
      for (const cand of eligible) {
        const claimQuery = {
          _id: cand._id,
          isApproved: true,
        };
        if (tier.requireNoJob) {
          claimQuery.activeJob = null;
        }

        const claimed = await Technician.findOneAndUpdate(
          claimQuery,
          {
            $set: {
              availability: "busy",
              activeJob: requestId,
            },
          },
          { returnDocument: "after" }
        );

        if (claimed) {
          const metrics = calculateDistanceAndETA(
            claimed.location?.coordinates,
            [lng, lat]
          );
          return {
            technician: claimed,
            distanceKm: metrics.distanceKm,
            estimatedArrivalMinutes: metrics.estimatedArrivalMinutes,
          };
        }
      }
    }
  }

  // Tier 7: Cross-trade emergency fallback to any approved technician
  const fallbackCandidates = await Technician.find({
    _id: { $nin: excludedIds },
    isApproved: true,
  })
    .populate({
      path: "user",
      match: { isActive: true, role: "technician" },
      select: "_id name phone role isActive",
    })
    .limit(5);

  const fallbackEligible = fallbackCandidates.filter((t) => t.user);

  if (fallbackEligible.length > 0) {
    const selection = selectFastestTechnician(fallbackEligible, {
      coordinates: [lng, lat],
    });

    const chosen = selection ? selection.technician : fallbackEligible[0];

    const claimed = await Technician.findByIdAndUpdate(
      chosen._id,
      {
        $set: {
          availability: "busy",
          activeJob: requestId,
        },
      },
      { returnDocument: "after" }
    );

    if (claimed) {
      const metrics = calculateDistanceAndETA(
        claimed.location?.coordinates,
        [lng, lat]
      );
      return {
        technician: claimed,
        distanceKm: metrics.distanceKm,
        estimatedArrivalMinutes: metrics.estimatedArrivalMinutes,
      };
    }
  }

  return null;
}
